'use client';
import Link from 'next/link';
import { useState } from 'react';
import { AtSign, Building2, ChartNoAxesCombined, ChevronRight, Globe2, MessageSquare, PackageSearch, Plus, Tag, UsersRound } from 'lucide-react';
import { fmt,money,num,t } from '@/lib/i18n';
import { Entry,researchKinds,mediaLink,outreachStates } from '@/lib/types';
import { creatorStats } from '@/lib/creators';
import { parseTrend } from '@/lib/research';
import { kindTitles } from '@/lib/forms';
import { kolTabs,researchTabs,useApp } from './context';
import { DataTable } from './table';
import { KolAgent } from './kol-agent';
import { ResearchOverview, ResearchSpark } from './research-overview';
import { PlatformMark, platformLabel } from './research-platform';
import { Button, Empty, PageHead, Picture, Status, TabLinks } from './ui';

const baseKol='/kol-scouting';
const baseResearch='/market-research';
export function Creators({tab='discover',market='KR'}:{tab?:string;market?:'KR'|'international'}){
 if(tab!=='outreach')return <KolAgent tab={tab} market={market}/>;
 return <LegacyCreators tab={tab} market={market}/>;
}
function LegacyCreators({tab='discover',market='KR'}:{tab?:string;market?:'KR'|'international'}){
 const {lang,records,dialog,canEdit}=useApp();
 const [checked,setChecked]=useState<string[]>([]);
 const shortlist=tab==='shortlist'; const baseKol=market==='KR'?'/kol-scouting':'/creator-scout'; const marketMatch=(e?:Entry)=>!!e&&(market==='KR'?e.fields.market==='KR':e.fields.scoutProgram==='wing'||['US','CA','NL'].includes(e.fields.market));
 const creators=tab==='outreach'?[]:records.filter(x=>x.kind==='creator'&&(!shortlist||x.fields.shortlist==='yes'));
 const hasSubs=creators.some(e=>!!e.fields.subscribers); const hasViews=creators.some(e=>creatorStats(records,e).median!==undefined); const hasDates=creators.some(e=>!!creatorStats(records,e).published);
 const selected=checked.filter(id=>creators.some(e=>e.id===id));
 const show=(e:Entry)=>dialog({type:'detail',id:e.id});
 const toggle=(id:string)=>setChecked(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);
 const optionList=(items:string[])=>items.map(value=>({value,label:t(lang,value)}));
 const values=(key:string)=>[...new Set(creators.map(e=>e.fields[key]).filter(Boolean))].sort();
 const nameOf=(id:string)=>records.find(x=>x.id===id)?.fields.name||'—';
 const filter=(key:string,en:string,ko:string)=>({key,label:t(lang,en,ko),options:optionList(values(key))});
 return <>
  <PageHead title={market==='KR'?'Korea KOL':'Creator Scout'}/>
  <TabLinks items={kolTabs.map(([key,label])=>({href:baseKol+(key==='discover'?'':'/'+key),label:t(lang,label),active:key===tab}))}/>
  {tab==='outreach'?<DataTable items={records.filter(x=>x.kind==='outreach'&&marketMatch(records.find(e=>e.id===x.parent&&e.kind==='creator')))} onOpen={show} emptyIcon={AtSign} emptyTitle={t(lang,'No outreach yet','등록된 섭외가 없습니다')} emptyText={t(lang,'Open a creator and add an outreach record to track conversations and deliverables.','크리에이터 상세에서 섭외 기록을 등록해 협의 내용과 납품 일정을 관리하세요.')}
   columns={[{label:t(lang,'Creator'),render:e=>e.fields.name},{label:t(lang,'Platform'),render:e=>records.find(r=>r.id===e.parent)?.fields.platform||'—'},{label:t(lang,'Status'),render:e=><Status lang={lang} value={e.fields.status}/>},{label:t(lang,'Next step','다음 단계'),render:e=>e.fields.status==='To Contact'?t(lang,'Send proposal','협업 제안 보내기'):e.fields.status==='Contacted'?t(lang,'Follow up','후속 연락'):e.fields.due?fmt(lang,e.fields.due):'—'},{label:t(lang,'Outreach message','섭외 메시지'),render:e=><span title={e.fields.message}>{(e.fields.message||'').slice(0,65)}{(e.fields.message||'').length>65?'…':''}</span>}]}
   filters={[{key:'status',label:t(lang,'All statuses'),options:optionList(outreachStates)}]}/>:
   <DataTable key={tab} items={creators} onOpen={show} checked={selected} toggle={toggle} emptyIcon={UsersRound}
    emptyTitle={shortlist?t(lang,'Your shortlist is empty','저장된 후보가 없습니다'):t(lang,'No creators saved','저장한 크리에이터가 없습니다')}
    emptyText={shortlist?t(lang,'Save promising creators from Discover to compare them here.','탐색에서 유망한 크리에이터를 후보로 저장해 비교하세요.'):t(lang,'Add a creator and their channel to start tracking partnership opportunities.','크리에이터와 채널 정보를 등록해 협업 기회를 검토하세요.')}
    columns={[{label:t(lang,'Creator'),render:e=><span className="identity">{mediaLink(e.fields.image)&&<Picture className="cell-picture" src={mediaLink(e.fields.image)} alt=""/>}<span><strong>{e.fields.name}</strong><small>{e.fields.platform}</small></span></span>},
     {label:t(lang,'Category'),render:e=>e.fields.category||'—'},...(hasSubs?[{label:t(lang,'Subscribers'),render:(e:Entry)=>num(lang,e.fields.subscribers),numeric:true}]:[]),
     ...(hasViews?[{label:t(lang,'90-day median','90일 중앙 조회수'),render:(e:Entry)=>{const s=creatorStats(records,e);return <span>{num(lang,s.median)}{s.sample>0&&<small style={{display:'block'}}>{t(lang,'Sample','표본')} {s.sample}</small>}</span>},numeric:true},
     {label:t(lang,'90-day average','90일 평균 조회수'),render:(e:Entry)=>num(lang,creatorStats(records,e).average),numeric:true}]:[]),
     ...(hasDates?[{label:t(lang,'Last published'),render:(e:Entry)=>fmt(lang,creatorStats(records,e).published)}]:[]),{label:t(lang,'Relevant content','관련 콘텐츠'),render:e=><span className='evidence-cell' title={e.fields.fit}>{e.fields.fit?.replace(/^(Relevant video|Related video found): /,'')||'—'}</span>},
     {label:t(lang,'Status'),render:e=><Status lang={lang} value={e.fields.shortlist==='yes'?'In shortlist':e.fields.status}/>} ]}
    filters={[{key:'platform',label:t(lang,'All platforms'),options:optionList(values('platform'))},filter('category','All categories','모든 카테고리'),{key:'audience',label:t(lang,'Subscriber range','구독자 범위'),options:[{value:'0',label:'0–9,999'},{value:'10000',label:'10,000–99,999'},{value:'100000',label:'100,000+'}],matches:(e,v)=>!!e.fields.subscribers && (v==='0'?+e.fields.subscribers<10000:v==='10000'?+e.fields.subscribers>=10000&&+e.fields.subscribers<100000:+e.fields.subscribers>=100000)},{key:'views',label:t(lang,'Recent views','최근 조회수'),options:[{value:'0',label:'0–9,999'},{value:'10000',label:'10,000–99,999'},{value:'100000',label:'100,000+'}],matches:(e,v)=>{const n=creatorStats(records,e).median;return n!==undefined && (v==='0'?n<10000:v==='10000'?n>=10000&&n<100000:n>=100000);}},filter('contentType','All content types','모든 콘텐츠 유형'),filter('adExperience','Sponsored experience','광고 콘텐츠 경험')]}>
     {!!selected.length&&<Button disabled={selected.length<2} onClick={()=>dialog({type:'compare',ids:selected})}>{t(lang,'Compare selected')} ({selected.length})</Button>}
   </DataTable>}
  {shortlist&&!creators.length&&<div className="below-table"><Link className="text-link" href={baseKol}>{t(lang,'Discover')} <ChevronRight size={15}/></Link></div>}
 </>;
}

const researchHints=[
 ['No keywords saved','저장한 키워드가 없습니다','Record search terms, intent and available data from Korean search platforms.','한국 검색 플랫폼의 검색어, 검색 의도와 실제 데이터를 기록하세요.',ChartNoAxesCombined],
 ['No community posts saved','저장한 게시글이 없습니다','Save public posts with customer reactions and marketing implications.','공개 게시글과 소비자 반응, 마케팅 시사점을 기록하세요.',MessageSquare],
 ['No deals saved','저장한 핫딜이 없습니다','Track promotions and publicly available reactions from Korean deal communities.','국내 핫딜 커뮤니티의 프로모션과 공개 반응을 기록하세요.',Tag],
 ['No competitors saved','저장한 경쟁 제품이 없습니다','Compare hardware and software alternatives for Korean customers.','한국 소비자가 선택할 수 있는 하드웨어와 소프트웨어를 비교하세요.',PackageSearch],
 ['No agencies saved','저장한 대행사가 없습니다','Record relevant agencies, case studies and quotes for campaign planning.','캠페인에 적합한 대행사와 사례, 견적을 기록하세요.',Building2],
] as const;
export function Research({tab}:{tab?:string}){
 if(!tab)return <ResearchOverview/>;
 return <ResearchDirectory tab={tab}/>;
}
function ResearchDirectory({tab}:{tab:string}){
 const {lang,records,dialog,canEdit}=useApp();
 const index=researchTabs.findIndex(([key])=>key===tab), position=Math.max(index,0);
 const kind=researchKinds[position], [en,ko,note,koNote,Icon]=researchHints[position];
 const items=records.filter(x=>x.kind===kind);
 const addLabel=[['Add keyword','키워드 추가'],['Add community post','게시글 추가'],['Add deal','핫딜 추가'],['Add competitor','경쟁 제품 추가'],['Add agency','대행사 추가']][position];
 const context=[
  {key:'intent',en:'Search intent',ko:'소비자 의도'},
  {key:'platform',en:'Platform',ko:'플랫폼'},
  {key:'retailer',en:'Retailer',ko:'판매처'},
  {key:'category',en:'Category',ko:'분류'},
  {key:'type',en:'Agency type',ko:'대행사 유형'},
 ][position];
 const metric=[
  {key:'volume',en:'Weekly relative index (0–100)',ko:'주간 상대 지수 (0–100)'},
  {key:'views',en:'Views',ko:'조회수'},
  {key:'price',en:'Sale price',ko:'판매 가격'},
  {key:'price',en:'Price',ko:'가격'},
  {key:'quote',en:'Received quote',ko:'받은 견적'},
 ][position];
 const options=[...new Set(items.map(e=>e.fields[context.key]).filter(Boolean))].map(value=>({value,label:t(lang,value)}));
 return <>
 <div className="mr-detail"><PageHead title={t(lang,researchTabs[position][1])} action={canEdit&&<Button icon={Plus} variant="primary" onClick={()=>dialog({type:'form',kind})}>{t(lang,addLabel[0],addLabel[1])}</Button>}/>
 <TabLinks items={[{href:baseResearch,label:t(lang,'Overview','개요'),active:false},...researchTabs.map(([key,label])=>({href:baseResearch+'/'+key,label:t(lang,label),active:tab===key}))]}/>
 {kind==='deal'&&<div className="mr-platforms"><a className="mr-board-link" href="https://www.fmkorea.com/?mid=hotdeal" target="_blank" rel="noreferrer"><PlatformMark name="FM Korea"/>{t(lang,'FM Korea hot deals','에펨코리아 핫딜')}<ChevronRight size={13}/></a></div>}
 <DataTable key={kind} items={items} columns={[
  {label:t(lang,kindTitles[kind]),render:e=><span className="identity">{(kind==='competitor'||kind==='agency')&&mediaLink(e.fields.image)?<Picture className="cell-picture" src={mediaLink(e.fields.image)} alt=""/>:null}<span><strong>{e.fields.name}</strong>{e.fields.shortlist==='yes'&&<small>{t(lang,'In shortlist')}</small>}</span></span>},
  {label:t(lang,context.en,context.ko),render:e=>kind==='community'?<span className='mr-platform-source'><PlatformMark name={e.fields.platform||''}/>{platformLabel(e.fields.platform||'—',lang)}</span>:lang==='en'&&kind==='keyword'?({'브랜드':'Brand','구매':'Purchase','문제 해결':'Problem solving','비교':'Comparison'}[e.fields[context.key]]||e.fields[context.key]||'—'):t(lang,e.fields[context.key]||'—')},
  ...(items.some(e=>!!e.fields[metric.key]||(kind==='keyword'&&!!e.fields.trend))?[{label:t(lang,metric.en,metric.ko),numeric:true,render:(e:Entry)=>kind==='keyword'&&!e.fields.volume&&e.fields.trend?<span className="mr-detail-metric" title={t(lang,'Within-batch relative interest, not absolute volume','동일 그룹 내 상대 관심도, 절대 검색량 아님')}><ResearchSpark e={e} lang={lang}/><strong>{parseTrend(e.fields.trend).at(-1)?.value.toFixed(1)||'—'}</strong></span>:kind==='deal'?<span>{money(lang,e.fields[metric.key],e.fields.currency)}{e.fields.availability&&<small style={{display:'block'}}>{t(lang,e.fields.availability)}</small>}</span>:position<2?num(lang,e.fields[metric.key]):money(lang,e.fields[metric.key],e.fields.currency)}]:[]),
  ...(kind==='community'?[{label:t(lang,'Collected evidence','수집 내용'),render:(e:Entry)=><span className="mr-detail-evidence">{e.fields.complaints||e.fields.response||'—'}</span>}]:[]),...(kind==='deal'?[{label:t(lang,'Offer status','행사 상태'),render:(e:Entry)=>e.fields.availability==='Active'&&Date.parse((e.fields.promotionEnd||'').replace(' KST','+09:00').replace(' ','T'))>Date.now()?t(lang,'Listed offer','행사 표시가'):e.fields.availability==='Expired'?t(lang,'Expired','종료'):t(lang,'Unconfirmed','미확인')}]:[]),...(kind==='competitor'||kind==='agency'?[{label:t(lang,'Key details','주요 정보'),render:(e:Entry)=><span className='evidence-cell' title={e.fields.features||e.fields.expertise}>{e.fields.features||e.fields.expertise||'—'}</span>}]:[]),...(kind==='competitor'?[{label:t(lang,'Plan / English support','요금제 / 영어 지원'),render:(e:Entry)=><span className='evidence-cell' title={e.fields.subscription}>{e.fields.subscription||(e.fields.support==='Yes'?t(lang,'English supported','영어 지원'):t(lang,'Not checked'))}</span>}]:[]),{label:t(lang,'Source'),render:e=>mediaLink(e.fields.url)?<a className="mr-detail-source" href={mediaLink(e.fields.url)} target="_blank" rel="noreferrer" onClick={ev=>ev.stopPropagation()}>{e.fields.platform||e.fields.retailer||new URL(e.fields.url).hostname}<ChevronRight size={13}/></a>:e.fields.sources||e.fields.source||'—'},
  
  {label:t(lang,'Status'),render:e=><Status lang={lang} value={e.fields.status}/>},
 ]} filters={[{key:'status',label:t(lang,'All statuses'),options:['Not checked','Verified','Partial','Unavailable'].map(value=>({value,label:t(lang,value)}))},...(options.length?[{key:context.key,label:t(lang,'All types','모든 유형'),options}]:[])]} emptyIcon={Icon} emptyTitle={t(lang,en,ko)} emptyText={t(lang,note,koNote)} onOpen={e=>dialog({type:'detail',id:e.id})}/></div>
 </>;
}
export function CompareCreators({ids}:{ids:string[]}){
 const {records,lang}=useApp();
 const creators=ids.map(id=>records.find(e=>e.id===id&&e.kind==='creator')).filter((e):e is Entry=>!!e);
 if(!creators.length)return <Empty icon={Globe2} title={t(lang,'No results')}/>;
 return <div className="table-scroll"><table className="creator-compare"><thead><tr><th>{t(lang,'Creator')}</th>{creators.map(e=><th key={e.id}><span className="identity">{mediaLink(e.fields.image)&&<Picture className="cell-picture" src={mediaLink(e.fields.image)} alt=""/>}{e.fields.name}</span></th>)}</tr></thead><tbody>
 {([['subscribers','Subscribers',undefined],['median','90-day median','90일 중앙 조회수'],['average','90-day average','90일 평균 조회수'],['sample','Sample count','표본 수'],['publicPrice','Public rate','공개 단가'],['estimate','Estimated rate','추정 단가'],['quote','Received quote','받은 견적'],['cost','Confirmed cost','확정 비용'],['fit','Brand fit','브랜드 적합성'],['fitScore','Fit score','적합도 점수'],['notes','Notes',undefined]] as const).map(([k,en,ko])=><tr key={k}><th>{t(lang,en,ko)}</th>{creators.map(e=>{const s=creatorStats(records,e);const value=k==='median'||k==='average'||k==='sample'?num(lang,s[k]):k==='subscribers'||k==='fitScore'?num(lang,e.fields[k]):['publicPrice','estimate','quote','cost'].includes(k)?money(lang,e.fields[k],e.fields.currency):e.fields[k]||'—';return <td key={e.id}>{value}</td>;})}</tr>)}
 </tbody></table></div>;
}
