'use client';
import {useState} from 'react';
import {ArrowUpRight,Search,ChevronLeft,ChevronRight} from 'lucide-react';
import {useApp} from './context';
import type {FilterValue} from './affect/filter-menu';
import {PlatformMark,platformName,platformLabel} from './research-platform';
import {mediaLink,type Entry} from '@/lib/types';
import {displayValue} from '@/lib/i18n';
import {globalVerifiedMentions,globalMentions} from '@/lib/brand-mentions';
import s from './mentions-page.module.css';

const palette=['#e5484d','#f28b35','#3769e8','#25252b','#e6b537','#8b62c3','#8b919b'];
const pName=(e:Entry)=>e.kind==='video'?'YouTube':platformName(e.fields.platform||e.fields.source||'Other');
const MentionMark=({name}:{name:string})=>name==='YouTube'?<svg viewBox='0 0 20 14' width='15' height='15' aria-hidden='true'><rect width='20' height='14' rx='4' fill='#e52d27'/><path d='M8 3.8 13.5 7 8 10.2Z' fill='white'/></svg>:<PlatformMark name={name}/>;
const isVerified=(e:Entry)=>e.fields.status==='Verified';
const date=(e:Entry)=>Number.isFinite(Date.parse(e.fields.published))?e.fields.published.slice(0,10):'';
const terms:[string,string,RegExp][]=[['Discovery & eligibility','탐색 및 자격',/eligib|discover|claim|qualif/i],['Trust & disclosure','신뢰 및 안내',/trust|transparen|disclos|refund|prompt injection/i],['Pricing & credits','가격 및 크레딧',/price|cost|paid|credit|subscription|pay/i],['Subscription','구독',/trial|renew|cancel|subscription/i],['Partner benefits','파트너 혜택',/partner|credit|discount|perk/i]];
const topicMatches=(e:Entry,re:RegExp)=>re.test([e.fields.name,e.fields.response,e.fields.complaints].join(' '));
export function MentionsPage(){
 const {records,lang,dialog}=useApp();const ko=lang==='ko',tr=(en:string,kr:string)=>ko?kr:en;
 const [scope,setScope]=useState<'direct'|'related'>('related'),[filters,setFilters]=useState<FilterValue>({}),[query,setQuery]=useState(''),[page,setPage]=useState(0);
 const direct=globalVerifiedMentions(records);
 const related=globalMentions(records);
 const base=scope==='direct'?direct:related;
 const platforms=Object.entries(base.reduce<Record<string,number>>((a,e)=>(a[pName(e)]=(a[pName(e)]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]);
 const topics=terms.map(([en,kr,re])=>({en,kr,re,n:base.filter(e=>isVerified(e)&&topicMatches(e,re)).length})).filter(t=>t.n).sort((a,b)=>b.n-a.n);

 const change=(v:FilterValue)=>{setFilters(v);setPage(0)};
 const selectPlatform=(p:string)=>change({...filters,platform:filters.platform?.includes(p)?filters.platform.filter(x=>x!==p):[...(filters.platform||[]),p]});
 const filtered=base.filter(e=>(!filters.platform?.length||filters.platform.includes(pName(e)))&&(!filters.topic?.length||isVerified(e)&&topics.some(t=>filters.topic.includes(t.en)&&topicMatches(e,t.re)))&&(!filters.status?.length||filters.status.includes(isVerified(e)?'verified':'partial'))&&[e.fields.name,displayValue(lang,e.fields.name),e.fields.response,displayValue(lang,e.fields.response),e.fields.complaints,pName(e)].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>date(b).localeCompare(date(a))||Number(isVerified(b))-Number(isVerified(a)));
 const size=12,last=Math.max(0,Math.ceil(filtered.length/size)-1),current=Math.min(page,last),visible=filtered.slice(current*size,(current+1)*size);
 return <div className={s.root}>
 <div className={s.summary}>
 <div className={s.metric}><span>{tr('Collected market signals','수집 시장 신호')}</span><strong>{base.length.toLocaleString()}</strong><div className={s.segment} aria-label={tr('Platform distribution','플랫폼별 비중')}>{platforms.map(([p,n],i)=><button key={p} aria-label={p+' '+n} title={p+' '+n} onClick={()=>selectPlatform(p)} style={{flex:n,background:palette[i%palette.length],opacity:filters.platform?.length&&!filters.platform.includes(p)?.35:1}}/>)}</div></div>
 <div className={s.metric}><span>{tr('Platforms','플랫폼')}</span><strong>{platforms.length}</strong><small>{platforms[0]?platformLabel(platforms[0][0],lang):'—'} {platforms[0]&&Math.round(platforms[0][1]/base.length*100)+'%'}</small></div>
 <div className={s.metric}><span>{tr('Video mentions','영상 언급')}</span><strong>{base.filter(e=>e.kind==='video').length}</strong><small>{base.filter(e=>e.kind==='community').length} {tr('posts','개 게시물')}</small></div>
 <div className={s.metric}><span>{tr('Latest publication','최신 게시일')}</span><strong className={s.latest}>{base.map(date).sort().at(-1)||'—'}</strong></div>
 </div>
 <div className={s.layout}>
 <aside className={s.side}>
 <section className={s.panel}><h3>{tr('By platform','플랫폼별')}</h3><div className={s.ranks}>{platforms.map(([p,n],i)=><button key={p} className={s.rank} aria-pressed={!!filters.platform?.includes(p)} onClick={()=>selectPlatform(p)}><span className={s.platform}><MentionMark name={p}/>{platformLabel(p,lang)}</span><span className={s.track}><i style={{width:(100*n/(platforms[0]?.[1]||1))+'%',background:palette[i%palette.length]}}/></span><b>{n}</b></button>)}</div></section>

 </aside>
 <section className={s.library}>
 <div className={s.toolbar}><div className={s.tabs} aria-label={tr('Mention scope','언급 범위')}><button aria-pressed={scope==='direct'} onClick={()=>{setScope('direct');change({})}}>{tr('Direct brand mentions','직접 브랜드 언급')} <b>{direct.length}</b></button><button aria-pressed={scope==='related'} onClick={()=>{setScope('related');change({})}}>{tr('All market signals','전체 시장 신호')} <b>{related.length}</b></button></div><label className={s.search}><Search size={16}/><input aria-label={tr('Search mentions','언급 검색')} placeholder={tr('Search mentions…','언급 검색…')} value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label></div>
 <div className={s.topicBar}><span className={s.topicLabel}>{tr('Topic','주제')}</span>{topics.map(t=><button key={t.en} aria-pressed={!!filters.topic?.includes(t.en)} onClick={()=>change({...filters,topic:filters.topic?.includes(t.en)?filters.topic.filter(x=>x!==t.en):[...(filters.topic||[]),t.en]})}>{tr(t.en,t.kr)} <small>{t.n}</small></button>)}{scope==='related'&&['verified'].map(x=><button key={x} aria-pressed={!!filters.status?.includes(x)} onClick={()=>change({...filters,status:filters.status?.includes(x)?filters.status.filter(v=>v!==x):[...(filters.status||[]),x]})}>{x==='verified'?tr('Verified','확인됨'):tr('Partial','부분 확인')}</button>)}{Object.values(filters).some(v=>v.length>0)&&<button className={s.clear} onClick={()=>change({})}>{tr('Clear filters','필터 초기화')}</button>}</div>
 <div className={s.tableHead}><span>{tr('Source','출처')}</span><span>{tr('Mention','언급 내용')}</span><span>{tr('Published','게시일')}</span><span>{tr('Open','원문')}</span></div>
 <div className={s.rows}>{visible.map(e=><article key={e.id} className={s.record}><div className={s.source}><MentionMark name={pName(e)}/><span>{platformLabel(pName(e),lang)}</span><small>{e.fields.sourceType==='Direct'?tr('Direct','직접 언급'):tr('Adjacent','잠재 수요')}</small>{!isVerified(e)&&<small>{tr('Partial','부분 확인')}</small>}</div><div className={s.copy}><button className={s.title} onClick={()=>dialog({type:'detail',id:e.id})}>{displayValue(lang,e.fields.name)}</button>{(e.fields.response||e.fields.complaints)&&<p>{displayValue(lang,e.fields.response||e.fields.complaints)}</p>}</div><time title={date(e)?tr('Publication date','게시일'):tr('Publication date unavailable; collected on ','게시일 미확인, 수집일 ')+(e.fields.collectedAt||'').slice(0,10)}>{date(e)||'—'}</time><a className={s.open} href={mediaLink(e.fields.url)} target="_blank" rel="noreferrer" aria-label={tr('Open original source','원문 열기')+': '+e.fields.name}><ArrowUpRight size={17}/></a></article>)}{!visible.length&&<div className={s.empty}>{tr('No matching mentions','일치하는 언급 없음')}<button onClick={()=>{change({});setQuery('')}}>{tr('Clear filters','필터 초기화')}</button></div>}</div>
 <footer className={s.footer}><span>{filtered.length?current*size+1:0}–{Math.min((current+1)*size,filtered.length)} / {filtered.length}</span><div><button aria-label={tr('Previous page','이전 페이지')} disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft size={16}/></button><span>{current+1} / {last+1}</span><button aria-label={tr('Next page','다음 페이지')} disabled={current>=last} onClick={()=>setPage(current+1)}><ChevronRight size={16}/></button></div></footer>
 </section></div></div>
}
