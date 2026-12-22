'use client';
import { useRef, useState } from 'react';
import { ArrowUpRight, Check, ClipboardCheck, FileText, Link2, MessageSquare, Paperclip, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { kindTitles, optionsKo, schema } from '@/lib/forms';
import { fmt, money, num, t } from '@/lib/i18n';
import { Entry, mediaLink } from '@/lib/types';
import { creatorStats } from '@/lib/creators';
import { useApp } from './context';
import { Button, Empty, External, Face, IconButton, Picture, Section, Status, ToggleCheck } from './ui';

export function Attachments({parent}:{parent:string}){
 const {lang,records,canEdit,dialog,mutate,toast}=useApp();
 const fileInput=useRef<HTMLInputElement>(null);
 const [uploading,setUploading]=useState(false);
 const items=records.filter(x=>x.kind==='asset'&&x.parent===parent);
 return <Section title={t(lang,'Attachments')} icon={Paperclip} action={canEdit&&<>
  <input className="sr-only" aria-label={t(lang,'Upload file')} tabIndex={-1} ref={fileInput} type="file" onChange={async e=>{
   const file=e.target.files?.[0]; e.target.value=''; if(!file)return;
   setUploading(true);const form=new FormData();form.append('parent',parent);form.append('file',file);
   try{await mutate(form);}catch(error){toast(t(lang,(error as Error).message));}finally{setUploading(false);}
  }}/>
  <Button icon={Paperclip} disabled={uploading} onClick={()=>fileInput.current?.click()}>{t(lang,uploading?'Saving':'Upload file')}</Button></>}>
  {items.length?<ul className="plain-list">{items.map(x=><li className="item-row" key={x.id}><FileText size={16}/><a className="row-copy" href={'/api/files/'+x.id} download>{x.fields.name}</a>{canEdit&&<IconButton icon={Trash2} label={t(lang,'Remove')} onClick={()=>dialog({type:'delete',entry:x})}/>}</li>)}</ul>:<Empty icon={Paperclip} title={t(lang,'No attachments')} compact/>}
 </Section>;
}
export function Comments({parent}:{parent:string}){
 const {lang,data,records,dialog}=useApp();
 const items=records.filter(e=>e.kind==='comment'&&e.parent===parent);
 return <Section title={t(lang,'Comments')} icon={MessageSquare} action={data.actor.role!=='Viewer'&&<Button icon={Plus} onClick={()=>dialog({type:'form',kind:'comment',parent,title:t(lang,'Add comment')})}>{t(lang,'Add comment')}</Button>}>
  {items.length?<ul className="plain-list">{items.map(e=><li className="comment-row" key={e.id}><Face name={e.fields.actor} size={24}/><div><strong>{e.fields.actor}</strong> <time>{fmt(lang,e.created)}</time><p className="pre">{e.fields.name}</p></div></li>)}</ul>:<Empty icon={MessageSquare} title={t(lang,'No comments yet')} compact/>}
 </Section>;
}
const costs=['price','regular','estimate','quote','cost','publicPrice','testBudget','confirmed','estimated','spent','sales'];
const translatable=['Hardware','Software','Yes','No','Not checked'];
export function RecordDetail({entry:e}:{entry:Entry}){
 const {lang,records,dialog,canEdit,canReview,save,copy,toast}=useApp();
 const f=e.fields;
 const assigned=records.find(x=>x.id===f.owner);
 const pendingReview=['localization','campaign','budget'].includes(e.kind)&&['Pending','In Review'].includes(f.status);
 const reviewKind=['localization','campaign','budget'].includes(e.kind);
 const versions=records.filter(x=>x.kind==='event'&&x.fields.ref===e.id&&x.fields.original);
 const formSchema=schema[e.kind]||[];
 const run=(values:Record<string,string>)=>save(e.kind,{...f,...values},e.parent,e.id).catch(err=>toast(t(lang,err.message)));
 const skip=['name','status','image','thumbnail','owner','campaign','shortlist','originalAsset','revisedAsset','original','revision','checklist'];
 const stats=e.kind==='creator'?creatorStats(records,e):null;
 const checks=f.checklist?.split('\n').map(x=>x.trim()).filter(Boolean)||[];
 const checked=new Set((f.checked||'').split(',').filter(Boolean));
 const decisions=records.filter(x=>x.kind==='decision'&&x.parent===e.id);
 const title=t(lang,kindTitles[e.kind]);
 return <div className="stack detail-stack">
  <header className="detail-subhead"><div className="inline-actions">{e.kind==='creator'&&<Face name={f.name} src={f.image} size={40}/>}<span className="muted">{title}</span><Status lang={lang} value={f.status}/></div><div className="inline-actions">
   {canEdit&&e.kind==='creator'&&<Button icon={Star} onClick={()=>run({shortlist:f.shortlist==='yes'?'':'yes'})}>{t(lang,f.shortlist==='yes'?'Remove from shortlist':'Shortlist creator')}</Button>}
   {canEdit&&<IconButton icon={Pencil} label={t(lang,'Edit')} onClick={()=>dialog({type:'form',kind:e.kind,entry:e})}/>}
   {canEdit&&<IconButton icon={Trash2} label={t(lang,'Delete')} onClick={()=>dialog({type:'delete',entry:e})}/>}
  </div></header>
  {assigned&&<span className="inline-actions muted"><Face name={assigned.fields.name} size={24}/>{t(lang,'Assignee')} {assigned.fields.name}</span>}
  {e.kind==='localization'&&<>
   <div className="compare-grid">{[['original','originalAsset','Global original'],['revision','revisedAsset','US/EU adaptation']].map(([k,img,label])=><Section title={t(lang,label)} key={k}><div className="compare-copy">{mediaLink(f[img])&&<><Picture key={f[img]} src={mediaLink(f[img])} alt={t(lang,label)}/><External url={f[img]}/></>}<p className="pre">{f[k]}</p></div></Section>)}</div>
  </>}
  {reviewKind&&<>
   {canReview&&pendingReview&&<div className="inline-actions"><Button icon={Check} variant="primary" onClick={()=>dialog({type:'form',kind:'decision',parent:e.id,preset:{status:'Approved'},title:t(lang,'Approve')})}>{t(lang,'Approve')}</Button><Button onClick={()=>dialog({type:'form',kind:'decision',parent:e.id,preset:{status:'Changes Requested'},title:t(lang,'Request changes')})}>{t(lang,'Request changes')}</Button><Button icon={X} variant="danger" onClick={()=>dialog({type:'form',kind:'decision',parent:e.id,preset:{status:'Rejected'},title:t(lang,'Reject')})}>{t(lang,'Reject')}</Button></div>}
   <Section title={t(lang,'Decision history')} icon={ClipboardCheck}>
   {decisions.length?<ol className="plain-list">{decisions.map(d=><li key={d.id} className="comment-row"><div><Status lang={lang} value={d.fields.status}/><p className="pre">{d.fields.reason}</p><span className="muted">{d.fields.actor} · {fmt(lang,d.created,true)}</span>{d.fields.original&&<div className="compare-grid decision-copy"><p><strong>{t(lang,'Global original')}</strong><br/>{d.fields.original}</p><p><strong>{t(lang,'US/EU adaptation')}</strong><br/>{d.fields.revision}</p></div>}</div></li>)}</ol>:<Empty icon={ClipboardCheck} title={t(lang,'No decision history')} compact/>}</Section>
  </>}
  {!!versions.length&&<Section title={t(lang,'Copy history','문구 변경 이력')}><ol className="plain-list">{versions.map(v=><li className="comment-row" key={v.id}><div><span className="muted">{v.fields.actor} · {fmt(lang,v.created,true)}</span><div className="compare-grid decision-copy"><p><strong>{t(lang,'Global original')}</strong><br/>{v.fields.original}</p><p><strong>{t(lang,'US/EU adaptation')}</strong><br/>{v.fields.revision}</p></div></div></li>)}</ol></Section>}
  {e.kind==='task'&&<>
   {canEdit&&f.status!=='Done'&&<div><Button icon={Check} variant="primary" onClick={()=>run({status:'Done'})}>{t(lang,'Mark done','완료 표시')}</Button></div>}
   {!!checks.length&&<Section title={t(lang,'Checklist')}><ul className="checklist">{checks.map((value,i)=><li key={i}><label className="check-row">{canEdit?<ToggleCheck checked={checked.has(String(i))} label={value} onChange={ok=>{const next=new Set(checked);if(ok)next.add(String(i));else next.delete(String(i));void run({checked:[...next].join(',')});}}/>:<span aria-label={t(lang,checked.has(String(i))?'Done':'To Do')}>{checked.has(String(i))?'✓':'○'}</span>}{value}</label></li>)}</ul></Section>}
  </>}
  {e.kind!=='creator'&&mediaLink(f.image||f.thumbnail)&&<Picture key={f.image||f.thumbnail} className="record-media" src={mediaLink(f.image||f.thumbnail)} alt={f.name}/>}
  {stats&&<div className="budget-totals">{[[t(lang,'Subscribers'),num(lang,f.subscribers)],[t(lang,'90-day median','90일 중앙 조회수'),num(lang,stats.median)],[t(lang,'90-day average','90일 평균 조회수'),num(lang,stats.average)],[t(lang,'Sample count','표본 수'),num(lang,stats.sample)]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>}
  <Section title={t(lang,'Details')}>
   <dl className="field-summary">{formSchema.filter(([k])=>!skip.includes(k)).filter(([k])=>f[k]!==''&&f[k]!==undefined).map(([key,en,ko,type])=><div key={key}><dt>{t(lang,en,ko)}</dt><dd>{type==='url'?<External url={f[key]}/>:type==='date'?fmt(lang,f[key],true):costs.includes(key)?money(lang,f[key],f.currency):type==='number'?num(lang,f[key]):type==='agency'||type==='task'?<button className="row-button" onClick={()=>dialog({type:'detail',id:f[key]})}>{records.find(e=>e.id===f[key])?.fields.name||'—'}</button>:type==='choice'||translatable.includes(f[key])?t(lang,f[key],optionsKo[f[key]]):f[key]}</dd></div>)}
   {e.kind==='deal'&&f.regular&&+f.regular>0&&f.price&&<div><dt>{t(lang,'Discount','할인율')}</dt><dd>{Math.round((1-(+f.price/+f.regular))*1000)/10}%</dd></div>}
   {e.kind==='deal'&&!f.purchases&&<div><dt>{t(lang,'Measured purchases','실제 구매 전환 수')}</dt><dd>{t(lang,'Not measured')}</dd></div>}
   </dl>
  </Section>
  {stats&&<Section title={t(lang,'Recent videos')} action={canEdit&&<Button icon={Plus} onClick={()=>dialog({type:'form',kind:'video',parent:e.id})}>{t(lang,'Add video')}</Button>}>
   {stats.videos.length?<ul className="plain-list">{stats.videos.map(v=><li className="item-row" key={v.id}><Picture className="video-thumb" src={mediaLink(v.fields.thumbnail)} alt={v.fields.name}/><button className="row-copy row-button" onClick={()=>dialog({type:'detail',id:v.id})}><strong>{v.fields.name}</strong><span>{fmt(lang,v.fields.published)} · {t(lang,'Views')} {num(lang,v.fields.views)}{v.fields.contentType==='Long-form sample'?' · '+t(lang,'Recent sample','최근 표본'):v.fields.contentType==='Unclassified'?' · '+t(lang,'Historical / unclassified','과거 / 미분류'):''}</span></button><External url={v.fields.url}/></li>)}</ul>:<Empty icon={FileText} title={t(lang,'No videos saved','저장한 영상이 없습니다')} compact/>}
  </Section>}
  {e.kind==='creator'&&<Section title={t(lang,'Outreach')} action={canEdit&&<Button icon={Plus} onClick={()=>dialog({type:'form',kind:'outreach',parent:e.id})}>{t(lang,'Add outreach')}</Button>}>{records.some(x=>x.kind==='outreach'&&x.parent===e.id)?<ul className="plain-list">{records.filter(x=>x.kind==='outreach'&&x.parent===e.id).map(x=><li className="item-row" key={x.id}><button className="row-copy row-button" onClick={()=>dialog({type:'detail',id:x.id})}>{x.fields.name}</button><Status lang={lang} value={x.fields.status}/></li>)}</ul>:<Empty icon={MessageSquare} title={t(lang,'No outreach yet','등록된 섭외가 없습니다')} compact/>}</Section>}
  {e.kind==='budget'&&<div><Button icon={Link2} onClick={()=>dialog({type:'utm',entry:e})}>{t(lang,'UTM link builder')}</Button>{f.utm&&<External url={f.utm}>{t(lang,'Generated UTM link','생성된 UTM 링크')}</External>}</div>}
  {e.kind==='outreach'&&f.message&&<div><Button icon={ArrowUpRight} onClick={()=>copy(f.message)}>{t(lang,'Copy message')}</Button></div>}
  {['task','localization','budget'].includes(e.kind)&&<Attachments parent={e.id}/>}
  {['task','localization','creator','agency','keyword','community','deal','competitor'].includes(e.kind)&&<Comments parent={e.id}/>}
 </div>;
}
