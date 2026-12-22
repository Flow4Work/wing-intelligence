'use client';
import {useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ExternalLink,Search,Star,ArrowUp,ArrowDown,ChevronsUpDown} from 'lucide-react';
import {Entry,mediaLink} from '@/lib/types';
import {num} from '@/lib/i18n';
import {evaluate,channelKey,linkedCreatorVideos} from '@/lib/kol-evaluation';
import {useApp} from './context';
import {Button,Choice,Face,PageHead,Pager,TabLinks} from './ui';
import {countryName,perksProgram} from '@/lib/creator-scoring';
import './kol-score-why.css';

type Evaluation=ReturnType<typeof evaluate>;
// Evaluation is anchored to each record's collection date; this fallback is read once per page load so a render stays pure.
const evaluatedAt=Date.now();
const approxOf=(a:Evaluation)=>'approx' in a&&a.approx===true;
function Platform({name}:{name:string}){
 if(name==='YouTube')return <svg className="kol-platform" viewBox="0 0 24 24" role="img" aria-label="YouTube"><rect x="1" y="4" width="22" height="16" rx="5" fill="#f00"/><path d="m10 8 6 4-6 4z" fill="white"/></svg>;
 if(name==='Naver Blog'||name==='Naver Clip')return <img className="kol-platform" src="/naver.ico" alt={name}/>;
 if(name==='X')return <span className="kol-platform-text" title="X">𝕏</span>;
 if(name==='Threads')return <img className="kol-platform" src="/threads.ico" alt={name}/>;
 if(name==='LinkedIn')return <svg className="kol-platform" viewBox="0 0 24 24" role="img" aria-label="LinkedIn"><rect width="24" height="24" rx="2" fill="#0a66c2"/><text x="4" y="18" fill="white" fontSize="17" fontWeight="bold">in</text></svg>;
 if(name==='TikTok')return <svg className="kol-platform" viewBox="0 0 24 24" role="img" aria-label="TikTok"><rect width="24" height="24" rx="5" fill="#161616"/><path d="M13 5v10a3.5 3.5 0 1 1-3.5-3.5M13 5c0 3 2 5 5 5" stroke="white" strokeWidth="2.7" fill="none" strokeLinecap="round"/></svg>;
 if(name==='Instagram')return <svg className="kol-platform" viewBox="0 0 24 24" role="img" aria-label="Instagram"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#d43a88" strokeWidth="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="#d43a88" strokeWidth="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="#d43a88"/></svg>;
 if(name==='Substack')return <svg className="kol-platform" viewBox="0 0 24 24" role="img" aria-label="Substack"><rect width="24" height="24" rx="5" fill="#ff6719"/><path d="M5 6.5h14M5 10.5h14M5 14.5h14M6 17.5v3l6-3 6 3v-3" stroke="white" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>;
 if(name==='Podcast')return <svg className="kol-platform" viewBox="0 0 24 24" role="img" aria-label="Podcast"><rect width="24" height="24" rx="5" fill="#8239e6"/><path d="M12 5a3 3 0 0 0-3 3v3a3 3 0 0 0 6 0V8a3 3 0 0 0-3-3zM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v2.5" stroke="white" strokeWidth="1.8" fill="none" strokeLinecap="round"/></svg>;
 return <span className="kol-platform-text" title={name}>{name}</span>;
}
const scoreClass=(score:number|null)=>score===null?'kol-hold':score>=90?'kol-score-90':score>=80?'kol-score-80':score>=70?'kol-score-70':'';
const order=(a:Evaluation,b:Evaluation)=> (b.score??-1)-(a.score??-1)||b.coverage-a.coverage||b.earned-a.earned;
export function KolAgent({tab='discover',market='KR'}:{tab?:string;market?:'KR'|'international'}){
 const {lang,records,dialog,canEdit,mutate,toast}=useApp(),ko=lang==='ko',tr=(en:string,k:string)=>ko?k:en;
 const [query,setQuery]=useState(''),[platform,setPlatform]=useState('all'),[category,setCategory]=useState('all'),[sort,setSort]=useState<'score'|'avg'|'subs'>('score'),[ascending,setAscending]=useState(false),[page,setPage]=useState(0),[selected,setSelected]=useState<string[]>([]),[pending,setPending]=useState<Record<string,boolean>>({});
 const [country,setCountry]=useState('all'); const international=market==='international'; const base=international?'/creator-scout':'/kol-scouting';
 const tableViewport=useRef<HTMLDivElement>(null);
 const [pageSize,setPageSize]=useState(10);
 const all=useMemo(()=>{const byParent=new Map<string,Entry[]>(),seen=new Set<string>();for(const v of records)if(v.kind==='video'){const list=byParent.get(v.parent)||[];list.push(v);byParent.set(v.parent,list)}return records.filter(e=>e.kind==='creator'&&(market==='KR'?e.fields.market==='KR':e.fields.scoutProgram===perksProgram)).filter(e=>{const key=channelKey(e);if(seen.has(key))return false;seen.add(key);return true}).map(e=>({e,a:evaluate(e,byParent.get(e.id)||[],evaluatedAt,linkedCreatorVideos(e,records))}));},[records,market]);
 const saved=(e:Entry)=>pending[e.id]??(e.fields.shortlist==='yes');
 const eligible=all.filter(({e,a})=>(tab!=='shortlist'||saved(e))&&e.fields.excluded!=='yes'&&(!international||tab==='shortlist'||e.fields.scoutActive==='yes')&&(international?true:a.qualified||saved(e)));
 const rows=eligible.filter(({e,a})=>(country==='all'||country===e.fields.market)&&(platform==='all'||platform===e.fields.platform)&&(category==='all'||category===(international?(a.qualified?a.categoryEn:e.fields.category):a.category))&&[e.fields.name,e.fields.category,e.fields.fit,a.category,a.categoryEn,a.titles].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((x,y)=>{const a=international&&sort==='avg'?(x.a.avg):x.a[sort],b=international&&sort==='avg'?(y.a.avg):y.a[sort];if(a==null)return b==null?(international&&sort==='score'?Number(x.e.fields.scoutTier||9)-Number(y.e.fields.scoutTier||9)||order(x.a,y.a):order(x.a,y.a)):1;if(b==null)return -1;return (ascending?a-b:b-a)||order(x.a,y.a)||x.e.id.localeCompare(y.e.id)});
 const p=Math.min(page,Math.max(0,Math.ceil(rows.length/pageSize)-1));
 useLayoutEffect(()=>{
  const el=tableViewport.current;if(!el)return;
  const fit=()=>{
   const head=el.querySelector('thead'),body=el.querySelector('tbody');
   if(!head||!body)return;
   const heights=Array.from(body.querySelectorAll('tr'),r=>r.getBoundingClientRect().height).filter(h=>h>0);
   const rowHeight=heights.length?Math.max(...heights):53;
   const available=el.clientHeight-head.getBoundingClientRect().height;
   const next=Math.max(1,Math.floor((available-2)/rowHeight));
   setPageSize(old=>old===next?old:next);
  };
  const observer=new ResizeObserver(fit);observer.observe(el);
  const table=el.querySelector('table');if(table)observer.observe(table);
  fit();return()=>observer.disconnect();
 },[tab,rows.length,pageSize,p]);
 const change=async(e:Entry,action:'save'|'exclude'|'remove')=>{if(Object.hasOwn(pending,e.id))return;setPending(prev=>({...prev,[e.id]:action==='save'}));try{await mutate({action:'kolSelection',kind:'creator',id:e.id,selection:action})}catch(err){toast((err as Error).message)}finally{setPending(prev=>{const next={...prev};delete next[e.id];return next})}};
 const filter=(setter:(v:string)=>void)=>(v:string)=>{setter(v);setPage(0)};
 const opts=(allLabel:string,values:string[])=>[{value:'all',label:allLabel},...values.map(v=>({value:v,label:v}))];
 const visible=rows.slice(p*pageSize,(p+1)*pageSize);
 const sortHeader=(key:'score'|'avg'|'subs',label:string,cls:string)=>{const active=sort===key;const Icon=active?(ascending?ArrowUp:ArrowDown):ChevronsUpDown;return <th className={'numeric '+cls} aria-sort={active?(ascending?'ascending':'descending'):'none'}><button type="button" className="kol-sort-button" onClick={()=>{setAscending(active?!ascending:false);setSort(key);setPage(0)}}>{label}<Icon size={13} className={active?'active':''}/></button></th>};
 return <div className="kol-agent"><PageHead title={international?'Creator Scout':'Korea KOL'}/>
 <TabLinks items={['discover','shortlist','outreach'].map((k,i)=>({href:base+(k==='discover'?'':'/'+k),label:[tr('Discover','탐색'),tr('Shortlist','후보 목록'),tr('Outreach','섭외')][i],active:k===tab}))}/>
 <div className="kol-toolbar"><label className="search-input"><Search size={16}/><input aria-label={tr('Search','검색')} placeholder={tr('Creator or content','채널명 또는 콘텐츠 검색')} value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label>
 {international&&<Choice label={tr("Country","국가")} value={country} onChange={filter(setCountry)} options={[{value:"all",label:tr("All countries","전체 국가")},...[...new Set(all.map(({e})=>e.fields.market).filter(Boolean))].sort().map(code=>({value:code,label:countryName(code,ko)||code}))]}/>}
 <Choice label={tr('Platform','플랫폼')} value={platform} onChange={filter(setPlatform)} options={opts(tr('All platforms','전체 플랫폼'),[...new Set(eligible.map(x=>x.e.fields.platform).filter(Boolean))])}/>
 <Choice label={tr('Category','분야')} value={category} onChange={filter(setCategory)} options={[{value:'all',label:tr('All categories','전체 분야')},...Array.from(new Map(all.filter(({e,a})=>international?e.fields.scoutActive==='yes'||saved(e):a.qualified||saved(e)).map(({e,a})=>international?[a.qualified?a.categoryEn:e.fields.category,ko?(a.qualified?a.category:e.fields.category):(a.qualified?a.categoryEn:e.fields.category)]:[a.category,ko?a.category:a.categoryEn]))).map(([value,label])=>({value,label}))]}/>
</div>
 {canEdit&&selected.length>0&&<div className="kol-extra"><span>{selected.length} {tr('selected','명 선택')}</span><Button icon={Star} onClick={async()=>{for(const id of selected){const e=records.find(x=>x.id===id);if(e)await change(e,'save')}setSelected([])}}>{tr('Save selected','선택 후보 등록')}</Button><Button onClick={()=>setSelected([])}>{tr('Clear','선택 해제')}</Button></div>}
 <div className="table-frame" style={{flex:"1 1 0",minHeight:0}}><div ref={tableViewport} className="table-scroll" style={{flex:"1 1 0",minHeight:0,overflowY:"hidden",overflowX:"auto",scrollbarGutter:"auto"}}><table className="kol-table kol-v2-table"><thead><tr>{canEdit&&<th className="kol-check"><input type="checkbox" aria-label={tr('Select page','현재 페이지 선택')} checked={visible.length>0&&visible.every(x=>selected.includes(x.e.id))} onChange={ev=>setSelected(prev=>ev.target.checked?[...new Set([...prev,...visible.map(x=>x.e.id)])]:prev.filter(id=>!visible.some(x=>x.e.id===id)))}/></th>}<th className="kol-col-creator">{tr('Creator','크리에이터')}</th>{international&&<th className="kol-col-country">{tr('Country','국가')}</th>}<th className="kol-col-category">{tr('Category','주요 분야')}</th>{sortHeader('subs',tr('Followers','팔로워'),'kol-col-subs')}{sortHeader('avg',tr('Average views','평균 조회수'),'kol-col-avg')}{sortHeader('score',tr('New outreach score','신규 섭외 점수'),'kol-col-score')}{tab==='shortlist'&&<th className="kol-col-last">{tr('Outreach','섭외')}</th>}<th aria-label={tr('Actions','실행')}/></tr></thead><tbody>{visible.map(({e,a})=>{const f=e.fields;return <tr key={e.id} className="action-row" onClick={()=>dialog({type:'detail',id:e.id})}>{canEdit&&<td className="kol-check-cell" onClick={ev=>ev.stopPropagation()}><input type="checkbox" aria-label={f.name} checked={selected.includes(e.id)} onChange={ev=>setSelected(prev=>ev.target.checked?[...prev,e.id]:prev.filter(id=>id!==e.id))}/></td>}<td><button className="cell-button" onClick={ev=>{ev.stopPropagation();dialog({type:'detail',id:e.id})}}><span className="identity"><Face name={f.name} src={f.image}/><span><strong>{f.name}</strong><small><Platform name={f.platform}/></small></span></span></button></td>{international&&<td>{countryName(f.market,ko)||"—"}</td>}<td className="kol-category-cell" title={international?(a.qualified?(ko?a.category:a.categoryEn):f.category):ko?a.category:a.categoryEn}><span className="kol-category">{international?(a.qualified?(ko?a.category:a.categoryEn):f.category):ko?a.category:a.categoryEn}</span></td><td className="numeric">{num(lang,a.subs??undefined)}</td><td className="numeric">{a.avg!==null?(approxOf(a)?<span>~{num(lang,a.avg)}</span>:num(lang,a.avg)):num(lang,undefined)}</td><td className="numeric"><span className={'kol-score '+(scoreClass(a.score))}>{a.score??'—'}</span></td>{tab==='shortlist'&&<td><CandidatePreparation entry={e} assessment={a}/></td>}<td onClick={ev=>ev.stopPropagation()}><div className="kol-row-actions">{canEdit&&<button type="button" className="kol-star" aria-pressed={saved(e)} disabled={Object.hasOwn(pending,e.id)} title={saved(e)?tr('Remove candidate','후보 제거'):tr('Save candidate','후보 등록')} aria-label={saved(e)?tr('Remove candidate','후보 제거'):tr('Save candidate','후보 등록')} onClick={()=>void change(e,saved(e)?'remove':'save')}><Star size={17} fill={saved(e)?'#d4a017':'none'}/></button>}</div></td></tr>})}</tbody></table></div>{!rows.length&&<div className="kol-no-results">{tr('No matching creators','조건에 맞는 크리에이터가 없습니다.')}</div>}<Pager lang={lang} start={rows.length?p*pageSize+1:0} end={Math.min(rows.length,(p+1)*pageSize)} total={rows.length} onPrev={()=>setPage(Math.max(0,p-1))} onNext={()=>setPage(p+1)}/></div></div>;
}
function CandidatePreparation({entry:e,assessment:a}:{entry:Entry;assessment:Evaluation}){
 const {lang,dialog,records}=useApp(),ko=lang==='ko',f=e.fields;
 const evidence=a.related[0]?.fields;
 const title=(evidence?.name||'').trim();
 const message=f.market==='KR'?'안녕하세요, '+f.name+'님. Wing의 한국 크리에이터 협업을 제안드립니다. '+(title.length>=8?title+' 콘텐츠를 보고 연락드립니다. ':'')+'Wing에서 제공하는 AI 툴 크레딧·할인 혜택을 소개하는 협업에 관심 있으신가요? 진행 가능 여부와 협업 조건을 알려주시면 감사하겠습니다.':'Hi '+f.name+', we would love to explore a creator collaboration with Wing. Would you be interested in walking through Wing credits and deals for your audience? Please let us know your availability and collaboration terms.';
 const contact=(f.email||f.contact||'').trim();
 const outreach=records.find(v=>v.kind==='outreach'&&v.parent===e.id);
 return <div className="kol-prep" onClick={ev=>ev.stopPropagation()}><div className="kol-prep-actions">{contact&&<span title={contact}>{contact}</span>}<button type="button" onClick={()=>dialog(outreach?{type:'detail',id:outreach.id}:{type:'form',kind:'outreach',parent:e.id,preset:{name:f.name,status:'To Contact',contact,message}})}>{outreach?(ko?'섭외 보기':'View outreach'):(ko?'섭외 등록':'Add to outreach')}</button></div></div>;
}
export function KolDetail({entry:e}:{entry:Entry}){
 const {lang,records,canEdit,mutate,toast}=useApp(),ko=lang==='ko',tr=(en:string,k:string)=>ko?k:en,f=e.fields,a=evaluate(e,records.filter(v=>v.kind==='video'&&v.parent===e.id),evaluatedAt,linkedCreatorVideos(e,records));
 const [optimistic,setOptimistic]=useState<boolean|null>(null),[busy,setBusy]=useState(false);
 const saved=optimistic??f.shortlist==='yes',url=mediaLink(f.url);
 const change=async()=>{if(busy)return;setBusy(true);setOptimistic(!saved);try{await mutate({action:'kolSelection',kind:'creator',id:e.id,selection:saved?'remove':'save'})}catch(err){setOptimistic(null);toast((err as Error).message)}finally{setBusy(false)}};
 const related=a.related.filter(v=>mediaLink(v.fields.url)).slice(0,2);
 return <article className="kol-profile-card">
  <div className="kol-profile-identity"><Face name={f.name} src={f.image} size={40}/><div className="kol-profile-name"><h3 title={f.originalName||f.name}>{f.name}</h3><div><Platform name={f.platform}/><span>{f.platform}</span><span className="kol-profile-dot" aria-hidden="true"/><span>{a.qualified?(ko?a.category:a.categoryEn):f.category}</span></div></div></div>
  <dl className="kol-profile-stats"><div><dt>{tr('Followers','팔로워')}</dt><dd>{num(lang,a.subs??undefined)}</dd></div><div><dt>{tr('Avg. views','평균 조회수')}</dt><dd title={approxOf(a)?tr('Views on the latest Shorts; upload dates are not public.','최근 Shorts 조회수; 업로드 날짜는 비공개.'):undefined}>{a.avg!==null?(approxOf(a)?<span>~{num(lang,a.avg)}</span>:num(lang,a.avg)):num(lang,undefined)}</dd></div><div><dt>{tr('New outreach score','신규 섭외 점수')}</dt><dd className={scoreClass(a.score)}>{a.score===null?"—":a.score}</dd></div></dl>
  
  <div className="kol-profile-fit"><h4>{tr('Relevant experience','관련 경험')}</h4><p>{ko?a.reason:a.reasonEn}</p></div>
  {related.length>0&&<section className="kol-profile-evidence"><h4>{tr('Relevant content','관련 콘텐츠')}</h4><div className="kol-profile-posts">{related.map(v=><a key={v.id} href={mediaLink(v.fields.url)} target="_blank" rel="noreferrer" className="kol-profile-post"><span className="kol-profile-post-icon"><Platform name={f.platform}/></span><span className="kol-profile-post-copy"><strong title={v.fields.name}>{v.fields.titleEn||v.fields.name}</strong><small>{[v.fields.published?.slice(0,10),v.fields.views?num(lang,v.fields.views)+' '+tr('views','조회'):null].filter(Boolean).join(' / ')}</small></span><ExternalLink size={15}/></a>)}</div></section>}
  <div className="kol-profile-buttons">{url&&<a className="button secondary" href={url} target="_blank" rel="noreferrer">{tr('View channel','채널 방문')}<ExternalLink size={15}/></a>}{canEdit&&<button type="button" className={'button primary '+(saved?'kol-profile-saved':'')} aria-pressed={saved} disabled={busy} onClick={()=>void change()}><Star size={17} fill={saved?'#d4a017':'none'}/>{saved?tr('Saved','후보 등록됨'):tr('Save candidate','후보 등록')}</button>}</div>
 </article>;
}

