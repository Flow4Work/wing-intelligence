import 'server-only';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { Actor, Entry, Fields, Kind, Role, Workspace, getProgress, kinds, roles, shareSections, mediaLink, taskStates, campaignStates, outreachStates } from './types';

type DbRow = {id:string;kind:Kind;parent:string;fields:string;created:string;updated:string;deleted:number};
type FileRow = {name:string; mime:string; content:Uint8Array};
const globals = globalThis as typeof globalThis & {intelDatabase?:DatabaseSync};
export class WorkspaceError extends Error {
 constructor(public code:string,public status=400){super(code);}
}
function db() {
 if (globals.intelDatabase) return globals.intelDatabase;
 const path = resolve(process.env.INTEL_DB || 'data/workspace.sqlite');
 mkdirSync(dirname(path),{recursive:true});
 /* Serverless filesystems are ephemeral: seed the writable copy from the bundled snapshot once. */
 if(!existsSync(path)) {
  const seed=resolve(process.env.INTEL_SEED || 'seed/workspace.sqlite');
  if(existsSync(seed)) copyFileSync(seed,path);
 }
 const connection = new DatabaseSync(path);
 connection.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY, kind TEXT NOT NULL,parent TEXT NOT NULL,fields TEXT NOT NULL,created TEXT NOT NULL,updated TEXT NOT NULL,deleted INTEGER NOT NULL DEFAULT 0);
 CREATE INDEX IF NOT EXISTS entries_kind_parent ON entries(kind,parent);
 CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY,member TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS workspace (key TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT NOT NULL,content BLOB NOT NULL);`);
 if (process.env.VERCEL) {
  connection.exec(`BEGIN IMMEDIATE;
   DELETE FROM sessions WHERE NOT EXISTS (
    SELECT 1 FROM workspace WHERE key='deployment-session-reset'
   );
   INSERT OR IGNORE INTO workspace (key,value) VALUES ('deployment-session-reset','1');
   COMMIT;`);
 }
 globals.intelDatabase=connection;
 return connection;
}
const now = () => new Date().toISOString();
const date = (s:string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const digest = (secret:string) => createHash('sha256').update(secret).digest('hex');
const key = () => randomBytes(32).toString('base64url');
const decode = (row:DbRow):Entry => ({...row,fields:JSON.parse(row.fields),deleted:Boolean(row.deleted)});
function all():Entry[] { return (db().prepare('SELECT * FROM entries WHERE deleted=0 ORDER BY created DESC,rowid DESC').all() as DbRow[]).map(decode); }
function find(id:string):Entry|undefined {
 const row=db().prepare('SELECT * FROM entries WHERE id=? AND deleted=0').get(id) as DbRow|undefined;
 return row && decode(row);
}
function write(kind:Kind,parent:string,fields:Fields,id=randomUUID() as string) {
 const time=now();
 db().prepare(`INSERT INTO entries (id,kind,parent,fields,created,updated) VALUES (?,?,?,?,?,?)
 ON CONFLICT(id) DO UPDATE SET fields=excluded.fields,updated=excluded.updated`).run(id,kind,parent,JSON.stringify(fields),time,time);
 return id;
}
function transaction<T>(fn:()=>T):T {
 const conn=db(); conn.exec('BEGIN IMMEDIATE');
 try { const result=fn(); conn.exec('COMMIT'); return result; } catch(error) {conn.exec('ROLLBACK'); throw error;}
}
function deactivate(id:string) { db().prepare('UPDATE entries SET deleted=1, updated=? WHERE id=?').run(now(),id); }
function event(actor:Actor,action:string,subject:Entry|{id:string;kind:Kind;parent:string;fields:Fields},detail='') {
 const campaign = subject.kind==='campaign' ? subject.id : campaignOf(subject.parent);
 write('event',campaign,{actor:actor.name, action, target:subject.fields.name || detail, kind:subject.kind, ref:subject.id});
}
function campaignOf(id:string):string {
 const entry=find(id);
 if(!entry) return '';
 return entry.kind==='campaign' ? entry.id : entry.parent && entry.parent!==id ? campaignOf(entry.parent) : '';
}
export function isLocalHost(hostname:string) {
 return process.env.NODE_ENV==='development' && !process.env.VERCEL && process.env.INTEL_LOCAL_OWNER==='1' && ['localhost','127.0.0.1','[::1]'].includes(hostname);
}
export function isLocal(request:Request) {
 return isLocalHost(new URL(request.url).hostname);
}
/* Public portfolio deployment: visitors get a read-only Viewer session instead of an access-code prompt. */
export function isPublicDemo() {
 return process.env.INTEL_PUBLIC_DEMO==='1';
}
export function checkOrigin(request:Request) {
 const origin=request.headers.get('origin');
 if (origin && new URL(origin).host !== request.headers.get('host') && origin!==new URL(request.url).origin) throw new WorkspaceError('forbidden',403);
 if (request.headers.get('sec-fetch-site')==='cross-site') throw new WorkspaceError('forbidden',403);
}
export function getActor(secret?:string):Actor|undefined {
 if(!secret || !/^[a-zA-Z0-9_-]{43}$/.test(secret)) return;
 const session=db().prepare('SELECT member FROM sessions WHERE hash=? AND expires>?').get(digest(secret),Date.now()) as {member:string}|undefined;
 const member=session && find(session.member);
 if(member?.kind==='member' && roles.includes(member.fields.role)) return { id:member.id,name:member.fields.name,role:member.fields.role as Role };
}
function defaultMember(role:'Owner'|'Viewer') {
 const members=db().prepare("SELECT * FROM entries WHERE kind='member' AND deleted=0 ORDER BY created DESC,rowid DESC").all() as DbRow[];
 return members.map(decode).find(member=>member.fields.role===role);
}
export function getDefaultActor(role:'Owner'|'Viewer'):Actor|undefined {
 const member=defaultMember(role);
 if(member)return {id:member.id,name:member.fields.name,role};
}
export function access({token='',name='',local=false,viewer=false}:{token?:string;name?:string;local?:boolean;viewer?:boolean}) {
 return transaction(()=>{
  let member=defaultMember('Owner');
  const admin=process.env.INTEL_OWNER_KEY;
  const validAdmin=!!admin && timingSafeEqual(Buffer.from(digest(admin)),Buffer.from(digest(token)));
  if(viewer) {
   member=defaultMember('Viewer') || find(write('member','',{name:'Portfolio viewer',role:'Viewer'}));
  } else if(local || validAdmin) {
   if(!member) {
    const id=write('member','',{name:name.trim().slice(0,100)||'Workspace owner',role:'Owner'});
    member=find(id);
   }
  } else {
   const invite=all().find(e=>e.kind==='invite' && e.fields.hash===digest(token) && e.fields.expires>now() && !e.fields.used);
   if(!invite || !name.trim()) throw new WorkspaceError('invalidAccess',401);
   const id=write('member','',{name:name.trim().slice(0,100),role:invite.fields.role});
   member=find(id);
   write('invite','',{...invite.fields,used:id},invite.id);
  }
  if(!member) throw new WorkspaceError('invalidAccess',401);
  const secret=key();
  db().prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
  db().prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest(secret),member.id,Date.now()+30*86400_000);
  return secret;
 });
}
export function logout(secret?:string) { if(secret) db().prepare('DELETE FROM sessions WHERE hash=?').run(digest(secret)); }
export function getWorkspace(actor:Actor):Workspace {
 const setting=db().prepare("SELECT value FROM workspace WHERE key='name'").get() as {value:string}|undefined;
 const records = all().filter(entry => entry.kind !== 'invite' || actor.role === 'Owner').map(entry => {
  if (actor.role === 'Viewer' && isPublicDemo()) {
   const fields = Object.fromEntries(Object.entries(entry.fields)
    .filter(([name]) => !/^(?:hash|contact(?:Email|Phone)?|(?:business|personal)?email(?:Address)?|phone(?:Number)?|whatsapp)$/i.test(name))
    .map(([name, value]) => [name, typeof value === 'string' ? value.replace(/(?:mailto:)?[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi, '') : value]));
   if (entry.kind === 'creator' && (entry.fields.contact || entry.fields.email)) fields.contactAvailable = 'Yes';
   if (entry.kind === 'creator' && /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(entry.fields.biography || '')) fields.bioContactAvailable = 'Yes';
   return { ...entry, fields };
  }
  if (entry.kind !== 'invite' && entry.kind !== 'share') return entry;
  const { hash, ...fields } = entry.fields;
  void hash;
  return { ...entry, fields };
 });
 return { actor,name:setting?.value||'Wing Intelligence',records };
}
export function latestAgentRuns() {
 const latest = db().prepare(`SELECT * FROM entries WHERE kind='agentRun' AND deleted=0
   AND json_extract(fields, '$.name') IN (?, ?)
   ORDER BY COALESCE(json_extract(fields, '$.lastCollected'), json_extract(fields, '$.collectedAt'), created) DESC
   LIMIT 1`);
 return [
  latest.get('Market research sync', 'Market research sync'),
  
 ].filter((row): row is DbRow => !!row).map(decode);
}
export function saveScoutingRun(fields:Fields) {
 write('agentRun', '', { ...fields, name: 'KOL Scouting run' });
}
const campaignChildren:Kind[]=['task','localization','budget','metric','milestone','share','link'];
const rootOnly:Kind[]=['campaign','creator','keyword','community','deal','competitor','agency'];
const allowedKinds:Kind[]=[...campaignChildren,...rootOnly,'asset','video','outreach','comment','decision','member','invite'];
function parentCheck(kind:Kind,parent:string) {
 const entry=find(parent);
 const allowed=campaignChildren.includes(kind) ? ['campaign'] : kind==='decision' ? ['localization','campaign','budget'] : kind==='video'||kind==='outreach' ? ['creator'] : kind==='asset' ? ['campaign','task','localization','budget'] : kind==='comment' ? ['campaign','task','localization','creator','agency','keyword','community','deal','competitor'] : [];
 if(allowed.length ? !entry || !allowed.includes(entry.kind) : !!parent) throw new WorkspaceError('invalidParent');
}
function cleanFields(raw:unknown):Fields {
 if(!raw || typeof raw!=='object' || Array.isArray(raw)) throw new WorkspaceError('invalidInput');
 const entries=Object.entries(raw);
 if(entries.length>100 || entries.some(([k,v])=>!/^[a-zA-Z][\w-]{0,45}$/.test(k)||typeof v!=='string'||v.length>24000)) throw new WorkspaceError('invalidInput');
 return Object.fromEntries(entries.map(([k,v])=>[k,(v as string).trim()]));
}
function canChange(actor:Actor,kind:Kind) {
 if(actor.role==='Owner') return true;
 if(kind==='decision') return actor.role==='Reviewer';
 if(kind==='comment') return actor.role==='Reviewer'||actor.role==='Editor';
 if(['member','invite','share'].includes(kind)) return false;
 return actor.role==='Editor';
}
export function mutation(actor:Actor,input:Record<string,unknown>) {
 return transaction(()=>{
  const {action}=input;
  const id=typeof input.id==='string' ? input.id : '';
  const parent=typeof input.parent==='string' ? input.parent : '';
  const kind=input.kind as Kind;
  if(action==='workspace') {
   if(actor.role!=='Owner') throw new WorkspaceError('forbidden',403);
   const name=cleanFields(input.fields).name?.slice(0,100);
   if(!name) throw new WorkspaceError('invalidInput');
   db().prepare("INSERT INTO workspace VALUES ('name',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(name);
   return {};
  }
  if(!kinds.includes(kind)||!allowedKinds.includes(kind)||!canChange(actor,kind)) throw new WorkspaceError('forbidden',403);
  const current=id?find(id):undefined;
  if(id&&(!current||current.kind!==kind)) throw new WorkspaceError('notFound',404);
  if(kind==='member'&&(!current||current.fields.role==='Owner')) throw new WorkspaceError('forbidden',403);
  if(action==='delete' && current) {
   if(['event','decision'].includes(kind)) throw new WorkspaceError('forbidden',403);
   event(actor,kind==='share'?'revoked':'removed',current);
   const remove=(item:Entry)=>{
    deactivate(item.id);
    for(const child of all().filter(x=>x.parent===item.id&&x.kind!=='event')) remove(child);
   };
   remove(current);
   for(const row of all()){
    if(row.kind==='link'&&row.fields.ref===id){deactivate(row.id);continue;}
    const changes:Fields={};
    if(kind==='campaign'&&row.fields.campaign===id){changes.campaign='';changes.task='';}
    if(kind==='task'&&row.fields.task===id) changes.task='';
    if(kind==='agency'&&row.fields.agency===id) changes.agency='';
    if(kind==='member'&&row.fields.owner===id) changes.owner='';
    if(Object.keys(changes).length)write(row.kind,row.parent,{...row.fields,...changes},row.id);
   }
   return {id};
  }
  if(action==='kolSelection') {
   if(kind!=='creator'||!current) throw new WorkspaceError('invalidInput');
   const selection=input.selection;
   if(selection!=='save'&&selection!=='remove'&&selection!=='exclude'&&selection!=='note') throw new WorkspaceError('invalidInput');
   if(input.note!==undefined&&(typeof input.note!=='string'||input.note.length>24000)) throw new WorkspaceError('invalidInput');
   const fields:Fields={...current.fields,selectionAction:selection,selectionAt:now()};
   if(selection==='save'){fields.shortlist='yes';fields.excluded='';}
   if(selection==='remove'){fields.shortlist='';}
   if(selection==='exclude'){fields.shortlist='';fields.excluded='yes';}
   if(typeof input.note==='string')fields.selectionNote=input.note.trim();
   write(kind,current.parent,fields,current.id);
   write('event','',{actor:actor.name,action:'kol-selection',target:fields.name,kind:'creator',ref:current.id,selection,reason:fields.selectionNote||''});
   return {id:current.id};
  }
  if(action!=='save') throw new WorkspaceError('invalidInput');
  parentCheck(kind,current?.parent||parent);
  const fields=cleanFields(input.fields);
  if(!fields.name&& !['decision','link','member'].includes(kind)) throw new WorkspaceError('nameRequired');
  if(kind==='asset' || (current&&['share','link','decision','invite','comment'].includes(kind))) throw new WorkspaceError('forbidden',403);
  if(kind==='link'){
   const linked=find(fields.ref);
   if(!linked || !['creator','keyword','community','deal','competitor','agency'].includes(linked.kind)) throw new WorkspaceError('invalidInput');
   const previous=all().find(x=>x.kind==='link'&&x.parent===parent&&x.fields.ref===fields.ref);
   if(previous) return {id:previous.id};
   fields.name=linked.fields.name;
  }
  if(kind==='campaign'&&!campaignStates.includes(fields.status)) throw new WorkspaceError('invalidInput');
  if(kind==='task'&&!taskStates.includes(fields.status)) throw new WorkspaceError('invalidInput');
  if(kind==='outreach'&&!outreachStates.includes(fields.status)) throw new WorkspaceError('invalidInput');
  if(fields.start&&fields.end&&fields.start>fields.end) throw new WorkspaceError('invalidDates');
  for(const field of ['date','due','start','end','published','lastPublished','contentDate']) if(fields[field]&&!date(fields[field])) throw new WorkspaceError('invalidDates');
  for(const field of ['url','image','landing','originalAsset','revisedAsset','thumbnail','contentUrl','adSource']) if(fields[field]&&!mediaLink(fields[field])) throw new WorkspaceError('invalidUrl');
  if(fields.owner && find(fields.owner)?.kind!=='member') throw new WorkspaceError('invalidInput');
  if(fields.campaign && find(fields.campaign)?.kind!=='campaign') throw new WorkspaceError('invalidInput');
  if(fields.fitScore && (!fields.fit || !Number.isFinite(Number(fields.fitScore)) || Number(fields.fitScore)<0 || Number(fields.fitScore)>100)) throw new WorkspaceError('invalidInput');
  for(const field of ['subscribers','views','volume','price','regular','estimated','confirmed','spent','sales','quote','estimate','purchases','clicks','traffic','publishedCount']) if(fields[field] && (!Number.isFinite(Number(fields[field])) || Number(fields[field])<0)) throw new WorkspaceError('invalidInput');
  if(fields.agency && find(fields.agency)?.kind!=='agency') throw new WorkspaceError('invalidInput');
  if(fields.task){
   const related=find(fields.task);
   if(related?.kind!=='task'||related.parent!==(kind==='outreach'?fields.campaign:current?.parent||parent)) throw new WorkspaceError('invalidInput');
  }
  if(kind==='member' && (!roles.includes(fields.role)||fields.role==='Owner')) throw new WorkspaceError('invalidInput');
  if(kind==='comment') fields.actor=actor.name;
  if(kind==='localization') {
   if(!fields.original || !fields.revision) throw new WorkspaceError('requiredCopy');
   fields.status='Pending';
   if(current && (fields.original!==current.fields.original||fields.revision!==current.fields.revision||fields.rationale!==current.fields.rationale)){
    write('event',current.parent,{actor:actor.name,action:'updated',target:current.fields.name,kind:'localization',ref:current.id,original:current.fields.original,revision:current.fields.revision,rationale:current.fields.rationale||''});
   }
  }
  if(kind==='decision') {
   const target=find(parent);
   if(!target||!['Pending','In Review'].includes(target.fields.status)) throw new WorkspaceError('alreadyReviewed',409);
   if(!['Approved','Changes Requested','Rejected'].includes(fields.status)||!fields.reason) throw new WorkspaceError('reasonRequired');
   fields.actor=actor.name;
   fields.name=target.fields.name;
   if(target.kind==='localization'){fields.original=target.fields.original;fields.revision=target.fields.revision;}
   const status=target.kind==='campaign'&&fields.status!=='Approved'?'Draft':fields.status;
   write(target.kind,target.parent,{...target.fields,status},target.id);
  }
  let token:string|undefined;
  if(kind==='share'||kind==='invite') {
   if(kind==='invite' && (!roles.includes(fields.role)||fields.role==='Owner')) throw new WorkspaceError('invalidInput');
   if(kind==='share'&&(!fields.sections || !fields.sections.split(',').every(s=>shareSections.some(x=>x===s)))) throw new WorkspaceError('invalidInput');
   const days=Number(fields.days);
   if(![1,7,14,30,90].includes(days)) throw new WorkspaceError('invalidInput');
   token=key();
   fields.hash=digest(token);
   fields.expires=new Date(Date.now()+days*86400_000).toISOString();
  }
  if(kind==='member'&&current) fields.name=fields.name||current.fields.name;
  if(kind==='outreach'&&!current&&all().some(x=>x.kind==='outreach'&&x.parent===parent&&!['Declined','Published'].includes(x.fields.status)))throw new WorkspaceError('Outreach already exists',409);
  const nextId=write(kind,current?.parent||parent,fields,current?.id);
  if(kind==='creator'&&fields.selectionAt&&fields.selectionAt!==current?.fields.selectionAt){write('event','',{actor:actor.name,action:'kol-selection',target:fields.name,kind:'creator',ref:nextId,selection:fields.selectionAction||'',reason:fields.selectionNote||''});}
  const change=kind==='decision'?fields.status:kind==='share'?'shared':kind==='comment'?'commented':kind==='link'?'linked':current?'updated':'created';
  event(actor,change,{id:nextId,kind,parent:current?.parent||parent,fields});
  return {id:nextId,token};
 });
}
export async function addFile(actor:Actor,parent:string,file:File) {
 if(!canChange(actor,'asset')) throw new WorkspaceError('forbidden',403);
 if(!file.size||file.size>5*1024*1024) throw new WorkspaceError('fileSize',413);
 const content=new Uint8Array(await file.arrayBuffer());
 return transaction(()=>{
  parentCheck('asset',parent);
  const fields={name:file.name.slice(0,220),mime:file.type||'application/octet-stream',size:String(file.size)};
  const id=write('asset',parent,fields);
  db().prepare('INSERT INTO files VALUES (?,?,?,?)').run(id,fields.name,fields.mime,content);
  event(actor,'created',{id,kind:'asset',parent,fields});
  return id;
 });
}
export function getFile(id:string) { return find(id)?.kind==='asset' ? db().prepare('SELECT name,mime,content FROM files WHERE id=?').get(id) as FileRow|undefined : undefined; }
export function getShared(token:string) {
 if(!/^[a-zA-Z0-9_-]{43}$/.test(token)) return;
 const records=all();
 const link=records.find(e=>e.kind==='share'&&e.fields.hash===digest(token)&&e.fields.expires>now());
 const campaign=link && find(link.parent);
 if(!campaign || !link) return;
 const sections=new Set(link.fields.sections.split(','));
 const child=(kind:Kind)=>records.filter(e=>e.kind===kind&&e.parent===campaign.id);
 const pick=(e:Entry,keys:string[])=>Object.fromEntries(keys.map(k=>[k,e.fields[k]||'']));
 const project=pick(campaign,['name','product','status','start','end']);
 const localization=child('localization');
 const decIds=new Set(localization.map(e=>e.id));
 const partners=child('link').map(e=>records.find(x=>x.id===e.fields.ref)).filter((x):x is Entry=>!!x&&['creator','agency'].includes(x.kind));
 return { project, sections:[...sections],
  objective:sections.has('objective')?campaign.fields.goal:'',
  progress:sections.has('progress')?getProgress(records,campaign.id):null,
  milestones:sections.has('milestones')?child('milestone').map(e=>pick(e,['name','due','status'])):[],
  tasks:sections.has('tasks')?child('task').map(e=>pick(e,['name','due','status'])):[],
  localization:sections.has('localization')?records.filter(e=>e.kind==='decision'&&decIds.has(e.parent)).map(e=>pick(e,['name','status','reason'])):[],
  partners:sections.has('partners')?partners.map(e=>pick(e,['name','url'])):[],
  budget:sections.has('budget')?child('budget').map(e=>pick(e,['name','estimated','confirmed','spent','currency'])):[],
  results:sections.has('results')?child('metric').map(e=>pick(e,['name','publishedCount','views','clicks','traffic','purchases','sales','spent','currency','date'])):[],
  issues:sections.has('issues')?campaign.fields.issues:'',
  nextSteps:sections.has('nextSteps')?campaign.fields.nextSteps:''
 };
}
export function respondError(error:unknown) {
 if(error instanceof WorkspaceError) return Response.json({error:error.code},{status:error.status});
 console.error(error);
 return Response.json({error:'serverError'},{status:500});
}
// Independent local-market review records: separate from campaign records.
type LeoRow={id:string;topic:string;proposal:string;created:string;choice:string;reason:string;decided:string;reviewer:string};
function leoDb(){const conn=db();conn.exec("CREATE TABLE IF NOT EXISTS leo_reviews (id TEXT PRIMARY KEY,topic TEXT NOT NULL,proposal TEXT NOT NULL,created TEXT NOT NULL,choice TEXT NOT NULL DEFAULT '',reason TEXT NOT NULL DEFAULT '',decided TEXT NOT NULL DEFAULT '',reviewer TEXT NOT NULL DEFAULT ''); CREATE UNIQUE INDEX IF NOT EXISTS leo_pending_topic ON leo_reviews(topic) WHERE choice=''");return conn;}
export function listLeoReviews(){return (leoDb().prepare('SELECT * FROM leo_reviews ORDER BY created DESC').all() as LeoRow[]).map(({proposal,...row})=>({...JSON.parse(proposal),...row} as import('./leo-review').Proposal & Omit<LeoRow,'proposal'>));}
export function insertLeoReview(topic:string,proposal:import('./leo-review').Proposal){const conn=leoDb();try{conn.prepare('INSERT INTO leo_reviews(id,topic,proposal,created) VALUES(?,?,?,?)').run(randomUUID(),topic,JSON.stringify(proposal),now());}catch{throw new WorkspaceError('leoPending',409);}}
export function chooseLeoReview(id:string,choice:string,reason:string,actor:Actor){const conn=leoDb();const result=conn.prepare("UPDATE leo_reviews SET choice=?,reason=?,decided=?,reviewer=? WHERE id=? AND choice=''").run(choice,reason,now(),actor.id,id);if(!result.changes)throw new WorkspaceError('alreadyReviewed',409);}
