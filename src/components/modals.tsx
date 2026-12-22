'use client';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Bell, Copy, FileText, Link2, Search, TriangleAlert } from 'lucide-react';
import { t } from '@/lib/i18n';
import { defaults, kindTitles, schema } from '@/lib/forms';
import { Fields, Kind, mediaLink } from '@/lib/types';
import { Modal, navItems, useApp } from './context';
import { Activity } from './home';
import { CompareCreators } from './directories';
import { RecordDetail } from './details';
import { KolDetail } from './kol-agent';
import { Button, Choice, Empty, FormFields, Overlay, ShareOptions } from './ui';

export function ModalView({modal}:{modal:Modal}){
 const {lang,records,dialog,copy,data}=useApp();
 const close=()=>dialog(null);
 if(modal.type==='form')return <FormModal key={modal.kind+(modal.entry?.id||modal.parent||'new')} modal={modal}/>;
 if(modal.type==='delete')return <DeleteModal entry={modal.entry}/>;
 if(modal.type==='detail'){
  const entry=records.find(e=>e.id===modal.id);
  return <Overlay title={entry?.kind==='creator'?(lang==='ko'?'크리에이터 프로필':'Creator profile'):entry?.fields.name||t(lang,'notFound')} close={close} lang={lang} drawer={entry?.kind!=='creator'} wide={entry?.kind==='localization'} compact={entry?.kind==='creator'}>
   {entry?(entry.kind==='creator'?<KolDetail key={entry.id} entry={entry}/>:<RecordDetail key={entry.id} entry={entry}/>):<Empty icon={FileText} title={t(lang,'notFound')}/>}
  </Overlay>;
 }
 if(modal.type==='link')return <LinkModal key={(modal.campaign||'')+(modal.target||'')} modal={modal}/>;
 if(modal.type==='utm')return <UtmModal entry={modal.entry}/>;
 if(modal.type==='search')return <SearchModal/>;
 if(modal.type==='compare')return <Overlay title={t(lang,'Compare creators')} close={close} lang={lang} wide><CompareCreators ids={modal.ids}/></Overlay>;
 if(modal.type==='notifications'){
  const events=records.filter(x=>x.kind==='event').slice(0,12);
  return <Overlay title={t(lang,'Notifications')} close={close} lang={lang} drawer><Activity items={events} lang={lang}/>{!events.length&&<div className="subtle-label"><Bell size={14}/>{data.name}</div>}</Overlay>;
 }
 if(modal.type==='share-ready'||modal.type==='invite-ready'){
  const sharing=modal.type==='share-ready';
  const url=new URL(modal.url);
  const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  return <Overlay title={t(lang,sharing?'Share link':'Invitation')} close={close} lang={lang}><div className="stack">
   <p className="muted">{sharing?(local?t(lang,'Local link. Open this report on this device.','로컬 링크입니다. 이 기기에서 보고서를 열 수 있습니다.'):t(lang,'Anyone with this link can open the selected report sections until it expires.','이 링크를 가진 사람은 만료 전까지 선택한 보고서 항목을 열 수 있습니다.')):t(lang,'This invitation can be redeemed once by the intended member.','초대받은 멤버가 한 번 사용할 수 있는 링크입니다.')}</p>
   <label className="field"><span>{t(lang,local?'Local link':'Public link')}</span><input readOnly value={modal.url} onFocus={e=>e.target.select()}/></label>
   <div className="inline-actions"><Button variant="primary" icon={Copy} onClick={()=>copy(modal.url)}>{t(lang,'Copy link')}</Button>{sharing&&<a className="button secondary" href={modal.url} target="_blank" rel="noreferrer">{t(lang,'Open')} <ArrowRight size={15}/></a>}</div>
  </div></Overlay>;
 }
 return null;
}
function FormModal({modal}:{modal:Extract<Modal,{type:'form'}>}){
 const {lang,records,dialog,save}=useApp();
 const {kind,entry,parent,preset}=modal;
 const [fields,setFields]=useState<Fields>({...defaults[kind],...entry?.fields,...preset});
 const [busy,setBusy]=useState(false),[err,setErr]=useState('');
 const [advanced,setAdvanced]=useState(false);
 const title=modal.title|| (entry?t(lang,'Edit','편집')+' · '+t(lang,kindTitles[kind]):({
  campaign:t(lang,'New campaign'),task:t(lang,'New task'),localization:t(lang,'New review'),creator:t(lang,'Add creator'),invite:t(lang,'Invite member'),share:t(lang,'Create share link'),outreach:t(lang,'Add outreach')
 } as Partial<Record<Kind,string>>)[kind]||t(lang,kindTitles[kind]));
 const set=(key:string,value:string)=>setFields(previous=>({...previous,...(key==='campaign'?{task:''}:{}),[key]:value}));
 const submit=async (event:FormEvent)=>{
  event.preventDefault();setBusy(true);setErr('');
  try{
   const value={...fields};
   if(kind==='task'&&entry&&entry.fields.checklist!==fields.checklist) value.checked='';
   const result=await save(kind,value,entry?.parent||parent||'',entry?.id);
   if(kind==='share'&&result.token){
    const url=new URL('/shared/'+result.token,location.origin);url.searchParams.set('lang',fields.language==='한국어'?'ko':'en');
    dialog({type:'share-ready',url:url.href});
   }else if(kind==='invite'&&result.token){
    const url=new URL('/join/'+result.token,location.origin);
    dialog({type:'invite-ready',url:url.href});
   }
   else if(kind==='decision'||kind==='comment'){if(parent&&records.find(e=>e.id===parent)?.kind!=='campaign')dialog({type:'detail',id:parent});else dialog(null);}
   else if(entry&&kind!=='campaign'&&kind!=='member'){dialog({type:'detail',id:entry.id});}
   else dialog(null);
  }catch(error){setErr(t(lang,(error as Error).message));}
  finally{setBusy(false);}
 };
 return <Overlay title={title} close={()=>dialog(null)} lang={lang} wide={kind==='localization'}>
  <form onSubmit={submit} className={kind==='localization'?'local-form':''}>
   {kind==='outreach'?<><FormFields fields={(schema[kind]||[]).filter(f=>['name','contact','message'].includes(f[0])||!!entry&&['status','reply','due','quote','contentDate'].includes(f[0]))} values={fields} records={records} lang={lang} set={set} parent={entry?.parent||parent}/><div style={{marginTop:12}}><button type="button" className="button secondary" onClick={()=>setAdvanced(v=>!v)} aria-expanded={advanced}>{advanced?(lang==='ko'?'추가 설정 닫기':'Hide options'):(lang==='ko'?'추가 설정':'More options')}</button></div>{advanced&&<FormFields fields={(schema[kind]||[]).filter(f=>!['name','contact','message'].includes(f[0])&&(!entry||!['status','reply','due','quote','contentDate'].includes(f[0])))} values={fields} records={records} lang={lang} set={set} parent={entry?.parent||parent}/>}</>:<FormFields fields={schema[kind]||[]} values={fields} records={records} lang={lang} set={set} parent={entry?.parent||parent}/>}
   {kind==='share'&&<ShareOptions lang={lang} value={fields.sections||''} onChange={v=>set('sections',v)}/>}
   {err&&<p className="error" role="alert">{err}</p>}
   <div className="form-actions"><Button onClick={()=>dialog(null)}>{t(lang,'Cancel')}</Button><Button type="submit" variant="primary" disabled={busy}>{kind==='outreach'&&!entry&&!busy?(lang==='ko'?'섭외 등록':'Add to outreach'):t(lang,busy?'Saving':'Save')}</Button></div>
  </form>
 </Overlay>;
}
function DeleteModal({entry}:{entry:NonNullable<Extract<Modal,{type:'delete'}>['entry']>}){
 const {lang,dialog,mutate}=useApp();
 const [busy,setBusy]=useState(false),[err,setErr]=useState('');
 const revoke=['share','invite'].includes(entry.kind);
 const label=t(lang,revoke?'Revoke':entry.kind==='link'?'Remove':'Delete');
 return <Overlay title={label+' · '+entry.fields.name} close={()=>dialog(null)} lang={lang}><div className="stack">
 <div className="inline-actions"><TriangleAlert size={19}/><p>{entry.kind==='campaign'?t(lang,'Delete this campaign and its associated work and share links?','이 캠페인과 연결된 업무, 공유 링크를 삭제할까요?'):revoke?t(lang,'Anyone using this link will lose access.','이 링크로 접근할 수 없게 됩니다.'):t(lang,'Remove this record from the workspace?','워크스페이스에서 이 자료를 삭제할까요?')}</p></div>
 {err&&<p className="error" role="alert">{err}</p>}
 <div className="form-actions"><Button onClick={()=>dialog(null)}>{t(lang,'Cancel')}</Button><Button variant="danger" disabled={busy} onClick={async()=>{setBusy(true);try{await mutate({action:'delete',kind:entry.kind,id:entry.id});dialog(null);}catch(e){setErr(t(lang,(e as Error).message));setBusy(false);}}}>{label}</Button></div>
 </div></Overlay>;
}
function LinkModal({modal}:{modal:Extract<Modal,{type:'link'}>}){
 const {lang,records,dialog,save}=useApp();
 const [campaign,setCampaign]=useState(modal.campaign||''),[target,setTarget]=useState(modal.target||'');
 const [err,setErr]=useState(''),[busy,setBusy]=useState(false);
 const options=(isCampaign:boolean)=>records.filter(e=>isCampaign?e.kind==='campaign'&&e.fields.status!=='Archived':['creator','keyword','community','deal','competitor','agency'].includes(e.kind)).filter(e=>isCampaign||!records.some(x=>x.kind==='link'&&x.parent===campaign&&x.fields.ref===e.id)).map(e=>({value:e.id,label:e.fields.name+(isCampaign?'':' · '+t(lang,kindTitles[e.kind]))}));
 return <Overlay title={t(lang,modal.target?'Link to campaign':'Link existing record')} close={()=>dialog(null)} lang={lang}>
  <form onSubmit={async e=>{e.preventDefault();setBusy(true);try{await save('link',{ref:target},campaign);if(modal.target)dialog({type:'detail',id:target});else dialog(null);}catch(e){setErr(t(lang,(e as Error).message));setBusy(false);}}}>
   <div className="stack">{!modal.campaign&&<div className="field"><label>{t(lang,'Campaign')}</label><Choice label={t(lang,'Campaign')} value={campaign} onChange={setCampaign} options={options(true)}/>{!options(true).length&&<p className="muted">{t(lang,'No campaigns yet')}</p>}</div>}
   {!modal.target&&<div className="field"><label>{t(lang,'Record')}</label><Choice label={t(lang,'Record')} value={target} onChange={setTarget} options={options(false)}/>{!options(false).length&&<p className="muted">{t(lang,'No records yet')}</p>}</div>}</div>
   {err&&<p className="error" role="alert">{err}</p>}<div className="form-actions"><Button onClick={()=>dialog(null)}>{t(lang,'Cancel')}</Button><Button variant="primary" type="submit" disabled={!campaign||!target||busy}>{t(lang,'Save')}</Button></div>
  </form>
 </Overlay>;
}
function UtmModal({entry}:{entry?:NonNullable<Extract<Modal,{type:'utm'}>['entry']>}){
 const {lang,records,dialog,copy,save,canEdit}=useApp();
 const [data,setData]=useState<Fields>({landing:entry?.fields.landing||'',source:'',medium:'',campaign:'',term:'',content:''});
 const [result,setResult]=useState(entry?.fields.utm||''),[error,setError]=useState('');
 return <Overlay title={t(lang,'UTM link builder')} close={()=>dialog(null)} lang={lang}><form onSubmit={e=>{
  e.preventDefault();const href=mediaLink(data.landing);if(!href){setError(t(lang,'invalidUrl')); return;}
  const url=new URL(href);for(const k of ['source','medium','campaign','term','content'])if(data[k].trim())url.searchParams.set('utm_'+k,data[k].trim());
  setResult(url.href);setError('');
 }}>
 <FormFields fields={[['landing','Landing page','랜딩페이지','url',[],true],['source','UTM source','UTM 소스','text',[],true],['medium','UTM medium','UTM 매체','text',[],true],['campaign','UTM campaign','UTM 캠페인','text',[],true],['term','UTM term','UTM 검색어'],['content','UTM content','UTM 콘텐츠']]} values={data} records={records} lang={lang} set={(k,v)=>{setData({...data,[k]:v});setResult('');}}/>
 {error&&<p className="error">{error}</p>}
 <div className="form-actions"><Button variant="primary" icon={Link2} type="submit">{t(lang,'Generate link')}</Button></div>
 </form>{result&&<div className="stack"><input readOnly value={result} aria-label={t(lang,'Generated UTM link','생성된 UTM 링크')} onFocus={e=>e.target.select()}/><div className="inline-actions"><Button icon={Copy} onClick={()=>copy(result)}>{t(lang,'Copy link')}</Button>{entry&&canEdit&&<Button onClick={async()=>{try{await save('budget',{...entry.fields,utm:result},entry.parent,entry.id);dialog({type:'detail',id:entry.id});}catch(e){setError(t(lang,(e as Error).message));}}}>{t(lang,'Save')}</Button>}</div></div>}</Overlay>;
}
function SearchModal(){
 const {lang,records,dialog}=useApp();
 const [query,setQuery]=useState('');
 const needle=query.toLocaleLowerCase().trim();
 const pages=navItems.filter(([,label])=>[label,t(lang,label)].some(s=>s.toLocaleLowerCase().includes(needle)));
 const matches=needle?records.filter(e=>['task','localization','creator','keyword','community','deal','competitor','agency','outreach'].includes(e.kind)&&Object.values(e.fields).join(' ').toLocaleLowerCase().includes(needle)).slice(0,14):[];
 return <Overlay title={t(lang,'Search anything')} close={()=>dialog(null)} lang={lang}><div className="command">
  <label className="search-input"><Search size={16}/><input autoFocus aria-label={t(lang,'Search')} placeholder={t(lang,'Type to search')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
  {pages.map(([href,label])=><a className="command-row" href={href} key={href}>{t(lang,label)} <ArrowRight size={16}/></a>)}
  {matches.map(e=><button className="command-row" key={e.id} onClick={()=>dialog({type:'detail',id:e.id})}><span>{e.fields.name}</span><small>{t(lang,kindTitles[e.kind])}</small></button>)}
  {!matches.length&&!pages.length&&<Empty icon={Search} title={t(lang,'No results')} compact/>}
 </div></Overlay>;
}
