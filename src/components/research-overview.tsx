'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Building2, ChartNoAxesCombined, Headphones, Info, MessageSquare, Mic, Monitor, PackageSearch, Tag, UsersRound } from 'lucide-react';
import { Tooltip } from 'radix-ui';
import type { ReactNode } from 'react';
import { Entry, Lang, mediaLink } from '@/lib/types';
import { money,t } from '@/lib/i18n';
import { parseTrend } from '@/lib/research';
import { useApp } from './context';
import { PageHead } from './ui';
import { PlatformMark, platformName, platformLabel } from './research-platform';

const base='/market-research';
const tr=(lang:Lang,en:string,ko:string)=>t(lang,en,ko);
const labels=[['keywords','Keywords','검색 키워드',ChartNoAxesCombined],['communities','Communities','커뮤니티 반응',MessageSquare],['hot-deals','Hot deals','핫딜 및 가격',Tag],['competitors','Competitors','경쟁 제품',PackageSearch],['agencies','PR & agencies','PR 및 대행사',Building2]] as const;
const isActive=(e:Entry)=>e.fields.availability==='Active'&&Date.parse((e.fields.promotionEnd||'').replace(' KST','+09:00').replace(' ','T'))>Date.now();
const verified=(e:Entry)=>e.fields.status==='Verified';
const source=(e:Entry)=>platformName(e.fields.platform||e.fields.retailer||e.fields.source||'—');
const rank=(a:Entry,b:Entry)=>Number(verified(b))-Number(verified(a))||b.updated.localeCompare(a.updated);
function Tip({label,children}:{label:string;children:ReactNode}){
 return <Tooltip.Root><Tooltip.Trigger asChild><button type="button" className="overview-info" aria-label={label}><Info size={15}/></button></Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="overview-tooltip" side="top" sideOffset={7} collisionPadding={12}>{children}<Tooltip.Arrow className="overview-tooltip-arrow"/></Tooltip.Content></Tooltip.Portal></Tooltip.Root>;
}
export function ResearchSpark({e,lang}:{e:Entry;lang:Lang}){
 const p=parseTrend(e.fields.trend),first=p[0],last=p.at(-1);
 if(!first||!last)return <span className="mr-missing">—</span>;
 const x=(d:string)=>4+(Date.parse(d)-Date.parse(first.date))/Math.max(604800000,Date.parse(last.date)-Date.parse(first.date))*112;
 const y=(v:number)=>34-v*.30;
 return <svg className="mr-spark" viewBox="0 0 120 38" role="img" aria-label={tr(lang,'Weekly relative search interest','주간 상대 검색 관심도')}><path d="M4 4H116 M4 19H116 M4 34H116" stroke="currentColor" opacity=".12" strokeWidth=".8"/>{p.map((v,i)=>i>0&&Date.parse(v.date)-Date.parse(p[i-1].date)===604800000?<line key={'l'+v.date} x1={x(p[i-1].date)} y1={y(p[i-1].value)} x2={x(v.date)} y2={y(v.value)} stroke="var(--accent)" strokeWidth="1.7" strokeLinecap="round"/>:null)}{p.map(v=><circle key={v.date} cx={x(v.date)} cy={y(v.value)} r="1.6" fill="var(--accent)"><title>{v.date}: {v.value.toFixed(1)}</title></circle>)}</svg>;
}
function Panel({index,count,children,extra}:{index:number;count:number;children:ReactNode;extra?:ReactNode}){
 const {lang}=useApp();const [path,en,ko,Icon]=labels[index];
 return <section className={'mr-panel mr-'+path}><header className="mr-head"><div className="mr-title"><span className="mr-icon"><Icon size={19}/></span><h2>{tr(lang,en,ko)}</h2><span className="mr-count">{count}</span>{extra}</div><Link className="mr-more" href={base+'/'+path}>{tr(lang,'View all','더보기')}<ArrowRight size={15}/></Link></header>{count?children:<div className="mr-empty">{tr(lang,'No records collected','수집된 데이터 없음')}</div>}</section>;
}
function SourceLink({e,lang}:{e:Entry;lang:Lang}){const url=mediaLink(e.fields.url);return url?<a className="mr-source-link" href={url} target="_blank" rel="noreferrer" aria-label={tr(lang,'Open original source','원문 열기')} title={tr(lang,'Open original source','원문 열기')}><ArrowUpRight size={16}/></a>:null;}
function ProductAsset({e}:{e:Entry}){
 const img=null as string|null; return img?<img className="mr-product-img" src={img} alt={e.fields.name}/>:<span className="mr-product-img mr-icon"><Tag size={23}/></span>;
}
export function ResearchOverview(){
 const {lang,records,dialog}=useApp();
 const open=(e:Entry)=>dialog({type:'detail',id:e.id});
 const keywords=records.filter(e=>e.kind==='keyword');
 const communities=records.filter(e=>e.kind==='community');
 const deals=records.filter(e=>e.kind==='deal').sort((a,b)=>Number(isActive(b))-Number(isActive(a))||rank(a,b));
 const competitors=records.filter(e=>e.kind==='competitor').sort(rank);
 const agencies=records.filter(e=>e.kind==='agency').sort(rank);
 const keyPreview=['pricing','alternatives','comparison','reviews'].map(n=>keywords.find(e=>e.fields.name===n&&parseTrend(e.fields.trend).length)).filter((e):e is Entry=>!!e);
 const picked=new Set(keyPreview.map(e=>e.id));keyPreview.push(...keywords.filter(e=>!picked.has(e.id)&&parseTrend(e.fields.trend).length).slice(0,Math.max(0,4-keyPreview.length)));
 const [platform,setPlatform]=useState('');
 const forumRank=(e:Entry)=>/DCInside|FM Korea|Clien|Threads/i.test(source(e))?1:0;
 const ordered=[...communities].sort((a,b)=>forumRank(b)-forumRank(a)||rank(a,b));
 const priority=['DCInside','FM Korea','Clien','Threads'].map(n=>ordered.find(e=>source(e)===n)).filter((e):e is Entry=>!!e);
 const posts=(platform?ordered.filter(e=>source(e)===platform):[...priority,...ordered.filter(e=>!priority.includes(e))]).slice(0,4);
 const byPlatform=Object.entries(communities.reduce<Record<string,number>>((acc,e)=>{const k=source(e);acc[k]=(acc[k]||0)+1;return acc;},{})).sort((a,b)=>b[1]-a[1]);
 const shownPlatforms=['DCInside','FM Korea','Naver Blog','Clien','Threads','News'].map(n=>[n,byPlatform.find(([p])=>p===n)?.[1]||0] as const);
 const software=competitors.filter(e=>e.fields.category==='Software').length,hardware=competitors.filter(e=>e.fields.category==='Hardware').length;
 const naverTip=tr(lang,'NAVER DataLab weekly relative index (0–100). Values are not search counts and cannot be compared across separately normalized query batches. Only completed weeks are shown.','네이버 데이터랩 주간 상대 지수(0–100). 실제 검색량이 아니며 서로 다른 조회 그룹 간 수치는 비교할 수 없습니다. 완료된 주차만 표시합니다.');
 return <Tooltip.Provider delayDuration={160}><div className="mr-dashboard">
 <PageHead title={tr(lang,'Market Research','시장 조사')}/>
 <div className="mr-grid">
 <Panel index={0} count={keywords.length} extra={<Tip label={tr(lang,'About the search index','검색 지수 설명')}>{naverTip}</Tip>}>
 <div className="mr-table-head mr-key-grid"><span>{tr(lang,'Keyword','키워드')}</span><span className="mr-naver"><img src="/brand/naver.ico" alt="NAVER"/>{tr(lang,'Weekly trend','주간 추이')}</span><span>{tr(lang,'Index','상대 지수')}</span></div>
 {keyPreview.map(e=><button key={e.id} className="mr-key-grid mr-key-row" onClick={()=>open(e)}><span className="mr-name">{e.fields.name}</span><ResearchSpark e={e} lang={lang}/><strong className="mr-value">{parseTrend(e.fields.trend).at(-1)?.value.toFixed(1)||'—'}</strong></button>)}
 {!keyPreview.length&&<div className="mr-empty">{tr(lang,'No completed-week trend available','완료된 주차의 추이 없음')}</div>}
 </Panel>
 <Panel index={1} count={communities.length} extra={<Tip label={tr(lang,'Source verification','출처 검증 기준')}>{tr(lang,'Counts are collected records, not unique customers. Partial means the original post or its claims have not been fully verified.','수집 기록 수이며 고유 소비자 수가 아닙니다. 부분 확인은 원문 또는 내용의 검증이 완료되지 않은 상태입니다.')}</Tip>}>
 <div className="mr-platforms mr-community-platforms">{shownPlatforms.map(([n,v])=><button type="button" key={n} aria-pressed={platform===n} onClick={()=>setPlatform(platform===n?'':n)} title={platformLabel(n,lang)}><PlatformMark name={n}/>{platformLabel(n,lang)}<strong>{v}</strong></button>)}</div>
 <div className="mr-posts">{!posts.length&&<div className="mr-empty">{tr(lang,'No collected posts','수집 게시글 없음')}</div>}{posts.map(e=><div className="mr-post" key={e.id}><button onClick={()=>open(e)} className="mr-post-title" title={e.fields.name}>{e.fields.sourceType?.includes('Adjacent IT')&&<span className="mr-context-label">{tr(lang,'Alternative','대체 사례')}</span>}{e.fields.name}</button><span className="mr-source mr-platform-source"><PlatformMark name={source(e)}/>{platformLabel(source(e),lang)}</span><SourceLink e={e} lang={lang}/></div>)}</div>
 </Panel>
 <Panel index={2} count={deals.length} extra={<Tip label={tr(lang,'Price verification','가격 확인 기준')}>{tr(lang,'Listed promotion prices, not verified checkout prices. Expired offers are historical.','판매 페이지에 표시된 행사 가격이며 결제 가격은 미검증입니다. 종료된 행사는 과거 가격입니다.')}</Tip>}>
 <div className="mr-deals">{deals.slice(0,3).map(e=><div className="mr-deal" key={e.id}><ProductAsset e={e}/><button className="mr-deal-name" onClick={()=>open(e)} title={e.fields.name}>{e.fields.name}</button><div className="mr-price"><strong>{e.fields.price?money(lang,e.fields.price,e.fields.currency):tr(lang,'Unverified','가격 미확인')}</strong>{e.fields.regular&&e.fields.regular!==e.fields.price&&<del>{money(lang,e.fields.regular,e.fields.currency)}</del>}</div><span className={'mr-state'+(isActive(e)?' is-active':'')}>{isActive(e)?tr(lang,'Listed offer','행사 표시가'):e.fields.availability==='Expired'?tr(lang,'Expired','종료'):tr(lang,'Unconfirmed','미확인')}</span><SourceLink e={e} lang={lang}/></div>)}</div>
 </Panel>
 <Panel index={3} count={competitors.length}>
 <div className="mr-platforms"><span><Monitor size={14}/>{tr(lang,'Software','소프트웨어')}<strong>{software}</strong></span><span><Mic size={14}/>{tr(lang,'Hardware','하드웨어')}<strong>{hardware}</strong></span></div>
 <div className="mr-compact-list">{competitors.slice(0,5).map(e=><div key={e.id} className="mr-compact-row"><span className="mr-mini-icon">{e.fields.category==='Hardware'?<Headphones size={16}/>:<Monitor size={16}/>}</span><button onClick={()=>open(e)} className="mr-name">{e.fields.name}</button><span className="mr-source">{e.fields.support==='Yes'?tr(lang,'English supported','영어 지원'):tr(lang,'Not checked','미확인')}</span><SourceLink e={e} lang={lang}/></div>)}</div>
 </Panel>
 <Panel index={4} count={agencies.length} extra={<Tip label={tr(lang,'Agency evidence','대행사 확인 기준')}>{tr(lang,'Agency service descriptions are self-reported. Quotes and campaign results are not verified unless provided.','대행사 자체 서비스 설명을 기준으로 하며 견적과 캠페인 성과는 확인된 경우에만 표시합니다.')}</Tip>}>
 <div className="mr-agencies">{agencies.slice(0,5).map(e=><div key={e.id} className="mr-agency"><span className="mr-mini-icon">{/influencer/i.test(e.fields.type||'')?<UsersRound size={18}/>:<Building2 size={18}/>}</span><button onClick={()=>open(e)} className="mr-name">{e.fields.name}</button><span className="mr-source">{t(lang,e.fields.type||'—')}</span><span className="mr-agency-skill" title={e.fields.expertise}>{e.fields.expertise||'—'}</span><SourceLink e={e} lang={lang}/></div>)}</div>
 </Panel>
 </div></div></Tooltip.Provider>;
}
