'use client';
import React,{useState,useMemo} from 'react';
import {Card} from './card';
import {Item,ItemContent,ItemTitle,ItemDescription,ItemActions,ItemMedia} from './item';
import {Rating} from './rating';
import {Star,Lightbulb,Workflow,CheckCircle2,AlertCircle,ChevronRight,ShieldCheck,ChevronDown,Layers} from 'lucide-react';
import snapshot from './reviews-data.json';
type B=[string,string];
type RecordData=Record<string,any>;
const names:Record<string,string>=((snapshot as any).names??{});
const ownId:string=(snapshot as any).ownId||Object.keys(names)[0]||'';
const brandLogos:Record<string,string>=snapshot.brandLogos;
const ratingsAll:RecordData[]=[...snapshot.ratings,...snapshot.competitorRatings];
const dataset:RecordData[]=[...snapshot.reviews,...snapshot.competitorReviews];
const str=(x:unknown,d='—')=>typeof x==='string'&&x.trim()?x:d;
const number=(x:unknown)=>typeof x==='number'&&Number.isFinite(x)?x:null;
const externalUrl=(x:unknown)=>typeof x==='string'&&/^https?:\/\//.test(x)?x:undefined;
const profiles:Record<string,any>=((snapshot as any).profiles??{});
const hypotheses:Record<string,B>={trial:['Trial terms and paid unlock may not be salient at the moment of consent.','결제 동의 시 체험 조건과 유료 잠금 해제가 충분히 명확하지 않을 가능성.'],refund:['Cancellation and support status may be hard to discover.','해지 경로와 고객 지원 진행 상태를 확인하기 어려울 가능성.'],eligibility:['Partner eligibility may be shown too late or inconsistently.','파트너 신청 자격이 늦게 또는 일관되지 않게 안내될 가능성.'],value:['Perceived value may differ from the actual redemption path.','기대 가치와 실제 혜택 신청 절차가 다를 가능성.'],support:['The support and partner escalation path may be unclear.','고객 지원 및 파트너 문의 경로가 불명확할 가능성.'],trust:['Unclear claims may reduce confidence before signup.','불명확한 안내가 가입 전 신뢰를 낮출 가능성.']};
const stage=(x:RecordData):B=>x.topic==='trial'?['Trial / paywall','체험 / 결제']:x.topic==='refund'||x.topic==='support'?['Retention / support','유지 / 지원']:['Catalogue / activation','카탈로그 / 활성화'];
const hypothesis=(x:RecordData):B=>x.rating===5?['Useful savings or guidance may drive repeat usage.','실질적 절감 및 신청 안내가 반복 사용을 유도할 가능성.']:hypotheses[x.topic]??hypotheses.value;
const fallbackActions:Record<string,[B,B,B]>={eligibility:[['Show eligibility before payment','결제 전 신청 자격 공개'],['Test partner criteria and application steps on the catalogue and paywall.','카탈로그 및 결제 화면에서 자격과 신청 절차를 검증하는 실험.'],['Eligible application rate; trial-to-paid; refund rate','자격 충족 신청률, 유료 전환율, 환불률']],refund:[['Make renewal and cancellation clear','갱신 및 해지 명확화'],['Test renewal reminders and self-service cancellation.','갱신 알림 및 직접 해지 절차 실험.'],['Refund rate; chargeback rate; retention','환불률, 분쟁률, 유지율']],support:[['Expose support status','지원 진행 상태 공개'],['Test tracking and escalation for redemption issues.','혜택 문제의 상태 추적 및 문의 전달 실험.'],['First response time; resolution rate','최초 응답 시간, 해결률']],value:[['Demonstrate realized savings','실제 절감 효과 제시'],['Test verified redemption examples and clear benefit terms.','확인된 혜택 활용 사례 및 명확한 조건 실험.'],['Activation; trial starts; repeat usage','활성화, 체험 시작률, 반복 사용률']]};
/* v4: low-star reviews are clustered into four opportunity lanes. Every number on a card is computed from the data. */
type Group={id:string;topics:string[];pain:B;title:B;opp:B;action:B};
const groups:Group[]=[
 {id:'billing',topics:['trial','refund'],pain:['Trial & refund confusion','체험·환불 혼란'],title:['Transparent billing','결제 투명성'],opp:['Nobody should be surprised by a charge. Make that the brand promise.','결제에 놀라는 사람이 없게. 그 약속을 브랜드로 만들기.'],action:['Show price, trial end date and cancel path before unlock.','잠금 해제 전에 가격·체험 종료일·해지 경로를 먼저 보여주기.']},
 {id:'value',topics:['value'],pain:['Value-for-money doubts','가격 대비 가치 의구심'],title:['Proven savings','절감 가치 입증'],opp:['Rivals cannot prove savings. Verified redemption stories can.','경쟁사는 절감을 증명하지 못합니다. 검증된 사용 사례로 증명하기.'],action:['Publish verified redemption examples with clear terms.','확인된 혜택 사용 사례와 명확한 조건을 함께 게시하기.']},
 {id:'trust',topics:['trust','support'],pain:['Trust & support gaps','신뢰·지원 공백'],title:['Trust & support','신뢰·고객 지원'],opp:['No rival has won on support. Fast, human replies win it.','지원에서 이긴 경쟁사는 없습니다. 빠른 사람 응대로 차지하기.'],action:['Expose support status and shorten first response time.','지원 진행 상태를 공개하고 첫 응답 시간을 줄이기.']},
 {id:'eligibility',topics:['eligibility'],pain:['Eligibility found too late','자격 조건 뒤늦은 안내'],title:['Eligibility up front','자격 사전 안내'],opp:['Qualify users before they pay, not after.','결제 뒤가 아니라 결제 전에 자격을 확인시키기.'],action:['Show eligibility criteria and application steps on each offer.','각 항목에 자격과 신청 절차를 표시하기.']}
];
function OverviewLogoMark({name,companyId,large=false}:{name:string;companyId:string;large?:boolean}){const [failed,setFailed]=useState(false);const src=brandLogos[companyId];return <span className={'company-brand-slot'+(!src||failed?' is-fallback':'')+(large?' company-brand-large':'')}>{src&&!failed?<img src={src} alt="" onError={()=>setFailed(true)}/>:<span className="brand-fallback-letter" aria-hidden="true">{name.charAt(0)}</span>}</span>}
type OverviewRowModel={id:string;review:RecordData;content:React.ReactNode;action:React.ReactNode};
const OverviewReviewRow=React.memo(function OverviewReviewRow({row,active,onPick}:{row:OverviewRowModel,active:boolean,onPick:(x:RecordData)=>void}){return <Item size="sm" className={'home-review-item review-index-row '+(active?'is-selected':'')} onClick={e=>{if(!(e.target as HTMLElement).closest('a,button'))onPick(row.review)}}><ItemContent className="home-review-content"><button className="home-review-select" type="button" aria-pressed={active} onClick={()=>onPick(row.review)}>{row.content}</button></ItemContent>{row.action}</Item>});
export function ReviewsPage({lang,listOnly=false}:{lang:'en'|'ko';listOnly?:boolean}){
const l=(en:string,ko:string)=>lang==='ko'?ko:en,b=(v:string[])=>v[lang==='ko'?1:0];
const [brandMenu,setBrandMenu]=useState(false);const [id,setId]=useState(listOnly?ownId:'all'),[filter,setFilter]=useState('all'),[detailReview,setDetailReview]=useState('latest');
const allReviews=useMemo(()=>dataset.filter(x=>id==='all'||x.companyId===id).sort((a,b)=>id==='all'?(a.rating-b.rating||b.date.localeCompare(a.date)):b.date.localeCompare(a.date)),[id]);
const ratings=ratingsAll.filter(x=>x.companyId===id),trustScore=ratings[0],reviews=allReviews,prof=profiles[id],company=undefined as RecordData|undefined;
const ratedReview=(x:RecordData)=>x.kind==='review'&&number(x.rating)!=null&&x.rating>=1&&x.rating<=5;
const ratedLow=(x:RecordData)=>ratedReview(x)&&x.rating<=2;
const companyOf=(x:RecordData)=>String(x.companyId),concern=(x:RecordData)=>ratedReview(x)&&x.rating<4;
const logo=(v:string,large=false)=><OverviewLogoMark key={v} companyId={v} name={names[v]||v} large={large}/>;
const reviewTitle=(x:RecordData)=>lang==='en'&&x.originalTitle?str(x.originalTitle):Array.isArray(x.titleI18n)?b(x.titleI18n):str(x.title);
const reviewText=(x:RecordData)=>Array.isArray(x.summary)?b(x.summary):str(x.text);
const detailTitle=reviewTitle,detailSummary=reviewText;

const pickCompany=(v:string)=>{setBrandMenu(false);setId(v);setFilter('all');setDetailReview('latest')};
const pickReview=(x:RecordData)=>setDetailReview(String(x.id));
const changeFilter=(v:string)=>{setFilter(filter===v?'all':v);setDetailReview('latest')};
const aggregate:RecordData|null=trustScore?{...trustScore,id:'aggregate:'+id,kind:'aggregate_rating',title:l('Platform rating','플랫폼 평점'),text:l('Published TrustScore; not a sample mean.','공개 TrustScore이며 표본 평균이 아닙니다.'),date:trustScore.collectedAt}:null;
const topicOf=(x:RecordData)=>x.title==='Customer concern'?'unclear':x.topic;
const issueOf=(x:RecordData)=>{const t=topicOf(x);return t==='trial'||t==='refund'?'payments':t==='value'||t==='eligibility'?'product':t==='trust'?'trust':t==='support'?'support':'unclear'};
const groupOf=(x:RecordData)=>groups.find(g=>g.topics.includes(topicOf(x)));
const activeGroup=groups.find(g=>'group:'+g.id===filter);
const matches=(x:RecordData)=>filter==='all'||filter==='rating:'+x.rating||filter==='rating:low'&&x.rating>=1&&x.rating<=2||filter==='rating:high'&&x.rating>=4&&x.rating<=5||filter==='topic:'+topicOf(x)||filter==='issue:'+issueOf(x)&&ratedLow(x)||filter.startsWith('group:')&&ratedLow(x)&&groupOf(x)?.id===activeGroup?.id;
const visible:RecordData[]=[...allReviews.filter(matches),...(filter==='all'&&aggregate?[aggregate]:[])];
const currentReview:RecordData|null|undefined=detailReview==='latest'?visible[0]:detailReview==='aggregate'?aggregate:visible.find(x=>x.id===detailReview);
const reviewAction=currentReview&&currentReview.kind!=='aggregate_rating'?(currentReview.actions as [B,B,B]??fallbackActions[currentReview.topic]??fallbackActions.value):undefined;
const severity=(x:RecordData)=>x.rating===5?l('Positive','긍정'):x.rating===1&&['trial','refund'].includes(x.topic)?l('High (analyst assessment)','높음 (분석 가설)'):l('Medium (analyst assessment)','중간 (분석 가설)');
const rowModels:OverviewRowModel[]=visible.map(x=>({id:String(x.id),review:x,content:<><span className="swiss-meta">{logo(companyOf(x))}<strong>{names[companyOf(x)]}</strong><span>{x.date}</span>{ratedReview(x)?<Rating rating={x.rating} size="sm"/>:<span>{x.platform}</span>}</span><ItemTitle className={"swiss-topic "+(concern(x)?"swiss-red":"swiss-positive")}>{reviewTitle(x)}</ItemTitle><ItemDescription className="home-review-note" title={reviewText(x)}>{reviewText(x)}</ItemDescription></>,action:externalUrl(x.url)&&<ItemActions><a className="home-original" href={externalUrl(x.url)} target="_blank" rel="noopener noreferrer">{listOnly?l('Source','원문'):l('Original source','원문 보기')}</a></ItemActions>}));
const seriesColors=['#e35a2d','#a1a1aa','#6099de'];
const ratingGroups=[{key:'low',label:l('1–2★','1–2점'),n:allReviews.filter(x=>ratedReview(x)&&x.rating<=2).length},{key:'3',label:l('3★','3점'),n:allReviews.filter(x=>x.rating===3).length},{key:'high',label:l('4–5★','4–5점'),n:allReviews.filter(x=>ratedReview(x)&&x.rating>=4).length}];
const issueCounts=[{id:'payments',label:l('Billing & refunds','결제·환불')},{id:'product',label:l('Product & access','제품·이용')},{id:'trust',label:l('Trust & account','신뢰·계정')},{id:'support',label:l('Support','고객 지원')},{id:'unclear',label:l('Unclassified','미분류')}].map(g=>({...g,n:allReviews.filter(x=>ratedLow(x)&&issueOf(x)===g.id).length}));
const reasonText=l('Positive reviews in this sample report savings or useful guidance.','표본 내 긍정 리뷰는 비용 절감 또는 신청 안내의 유용성을 언급합니다.');
/* Market context: trust ladder uses every brand; per-lane stats are derived from the low-star sample. */
const competitors=ratingsAll.filter(r=>r.companyId!==ownId);
const avgRating=competitors.length?competitors.reduce((s,r)=>s+Number(r.rating),0)/competitors.length:null;
const ladder=[...ratingsAll].sort((a,b)=>Number(b.rating)-Number(a.rating));
const ratingOf=(c:string)=>{const r=ratingsAll.find(x=>x.companyId===c);return r&&number(r.rating)?Number(r.rating):null};
const groupStats=groups.map(g=>{const hit=dataset.filter(x=>ratedLow(x)&&g.topics.includes(topicOf(x)));const byCo:Record<string,number>={};for(const x of hit)byCo[x.companyId]=(byCo[x.companyId]??0)+1;const top=Object.entries(byCo).filter(([c])=>c!==ownId).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([c,n])=>({id:c,n}));return{...g,market:hit.length,own:byCo[ownId]??0,scope:hit.filter(x=>x.companyId===id).length,top,byCo}});
const detailScrollRef=React.useRef<HTMLDivElement>(null);
React.useLayoutEffect(()=>{if(detailScrollRef.current)detailScrollRef.current.scrollTop=0},[currentReview?.id,id]);
const EmptyState=({title}:{title:string;icon?:unknown})=><div className="empty-state subtle">{title}</div>;
 const reviewListPanel=(<section className="customer-index"><div className="customer-panel-head ov-head"><h2>{l('Reviews & user feedback','리뷰 및 사용자 피드백')}</h2><span className="review-count" title={listOnly?l('Collected reviews: ','수집 리뷰: ')+visible.filter(ratedReview).length+l(' | Trustpilot: ',' | Trustpilot: ')+(trustScore?.reviewCount??'—'):l("Deduplicated public-listing sample; not representative of all customers.","공개 목록 중복 제거 표본이며 전체 고객을 대표하지 않습니다.")}>{listOnly?<>{visible.filter(ratedReview).length}{l(' reviews','건')}</>:<>{visible.filter(ratedReview).length}{l(' reviews','건')}{id==='all'?<> · {Object.keys(names).length}{l(' brands','개 기업')}</>:<> · {trustScore?.reviewCount??'—'}{l(' on Trustpilot','건 공개')}</>}</>}</span>{filter!=='all'&&<button type="button" className="scope-reset" onClick={()=>changeFilter(filter)}>{activeGroup?l('Clear: ','필터 해제: ')+b(activeGroup.title):l('Reset filter','필터 해제')} ×</button>}</div>
 <div className="customer-index-body">
 <div className="review-index home-review-list">{rowModels.map(row=><OverviewReviewRow key={row.id} row={row} active={String(currentReview?.id)===row.id} onPick={pickReview}/>)}{!visible.length&&<EmptyState title={l('No collected reviews in this view','해당 범위에 수집된 리뷰 없음')} icon={Star}/>}</div></div></section>);
 if(listOnly)return <div className="intel-grid customer-workspace alps-source">{reviewListPanel}</div>;
 const sampleN=allReviews.filter(ratedReview).length;
 const laneTheme=currentReview&&currentReview.kind!=='aggregate_rating'?groupOf(currentReview):undefined;
 const laneStats=laneTheme?groupStats.find(g=>g.id===laneTheme.id):undefined;
 const detailBrand=currentReview&&currentReview.kind!=='aggregate_rating'?companyOf(currentReview):null;
 const brandRows=Object.keys(names).map(c=>({id:c,n:dataset.filter(x=>x.companyId===c).length})).sort((x,y)=>y.n-x.n),maxBrand=Math.max(1,...brandRows.map(v=>v.n));
 return <>
 <div className="page-heading ov-heading review-v3-heading review-v4-heading"><div className="review-v4-title"><h1>{l('Reviews','리뷰')}</h1></div><div className="review-v3-scope" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setBrandMenu(false)}}><button type="button" className="review-v3-scope-toggle" aria-expanded={brandMenu} aria-label={l('Filter by brand','기업별 필터')} onClick={()=>setBrandMenu(v=>!v)} onKeyDown={e=>{if(e.key==='Escape')setBrandMenu(false)}}>{id!=='all'&&logo(id)}<span>{id==='all'?l('All brands','전체 기업'):names[id]}</span><ChevronDown size={14}/></button>{brandMenu&&<div className="review-v3-menu" role="group" aria-label={l('Brands','기업')} onKeyDown={e=>{if(e.key==='Escape')setBrandMenu(false)}}><button type="button" aria-pressed={id==='all'} onClick={()=>pickCompany('all')}><span className="review-v3-all-mark"><Layers size={15}/></span><span>{l('All brands','전체 기업')}</span><b>{dataset.length}</b></button>{Object.entries(names).map(([key,name])=><button key={key} type="button" aria-pressed={id===key} onClick={()=>pickCompany(key)}>{logo(key)}<span>{name}</span><b>{dataset.filter(x=>x.companyId===key).length}</b></button>)}</div>}</div></div>
 <div className="review-v4-band">
 <Card className="review-v4-brands">
  <div className="review-v3-card-head"><h2>{l('Reviews by brand','브랜드별 리뷰 수')}</h2></div>
  <ol className="review-v4-bars">{brandRows.map(v=><li key={v.id} className={v.id===ownId?'is-own':''}><button type="button" className="review-v4-bar" aria-pressed={id===v.id} title={(names[v.id]??v.id)+' · '+v.n} onClick={()=>pickCompany(v.id)}><span className="review-v4-bar-brand">{logo(v.id)}<span>{names[v.id]??v.id}</span></span><span className="review-v4-bar-track" aria-hidden="true"><i style={{width:(v.n/maxBrand*100)+'%'}}/></span><b>{v.n}</b></button></li>)}</ol>
 </Card>
 <Card className="review-v4-sample">
  <div className="review-v3-card-head"><h2 title={l('Low-star focused sample; not representative of all customers.','저평점 중심 표본이며 전체 고객을 대표하지 않습니다.')}>{l('Collected reviews','수집 리뷰')}</h2>{id==='all'?<span className="review-v3-meta">{Object.keys(names).length} {l('brands','개 기업')}</span>:trustScore&&<a className="review-v3-meta" href={trustScore.url} target="_blank" rel="noopener noreferrer" title={l('Overall public Trustpilot rating, independent of sample','수집 표본과 별개의 전체 공개 평점')}>Trustpilot {Number(trustScore.rating).toFixed(1)}</a>}</div>
  <div className="review-v4-total"><strong>{sampleN}</strong><span>{id==='all'?l('reviews collected','건 수집'):l('reviews for this brand','건 · 이 기업')}</span></div>
  <div className="review-v4-stack" role="img" aria-label={ratingGroups.map(g=>g.label+' '+g.n).join(', ')}>{ratingGroups.map((g,i)=><i key={g.key} style={{width:(g.n/Math.max(1,sampleN)*100)+'%',background:seriesColors[i]}}/>)}</div>
  <div className="review-v4-pills" aria-label={l('Ratings in collected sample','수집 리뷰 별점')}>{ratingGroups.map((g,i)=><button key={g.key} type="button" className="review-v4-pill" aria-pressed={filter==='rating:'+g.key} onClick={()=>changeFilter('rating:'+g.key)}><i style={{background:seriesColors[i]}}/>{g.label}<b>{g.n}</b></button>)}</div>
 </Card>
 </div>
 <section className="review-v4-opps" aria-label={l('Business opportunities','사업 기회')}>
  <div className="review-v4-opps-head"><h2>{l('Business opportunities','사업 기회')}</h2>{activeGroup&&<span>{l('Evidence: ','근거 리뷰: ')+b(activeGroup.title)}</span>}</div>
  <div className="review-v4-opp-grid">{groupStats.map((g,i)=>{const active='group:'+g.id===filter;const n=id==='all'?g.market:g.scope;return <button type="button" key={g.id} className="review-v4-opp" aria-pressed={active} title={b(g.opp)+' — '+b(g.action)} onClick={()=>changeFilter('group:'+g.id)}>
   <span className="review-v4-opp-head"><span className="review-v4-num">{i+1}</span><strong className="review-v4-opp-title">{b(g.title)}</strong><span className="review-v4-opp-stat"><strong>{n}</strong><span>{l(' reviews','건')}</span></span></span>
   <span className="review-v4-rivals"><span className="review-v4-own">{id==='all'?l('ours','자사'):l('market','시장')} <b>{id==='all'?g.own:g.market}</b></span>{id==='all'&&g.top.slice(0,2).map(c=><span key={c.id} className="review-v4-rival-chip">{logo(c.id)}<span>{names[c.id]??c.id}</span> <b>{c.n}</b></span>)}</span>
   <span className="review-v4-opp-action"><em>{l('GROW','성장')}</em>{b(g.action)}</span>
  </button>})}</div>
 </section>
 <div className="intel-grid customer-workspace alps-source">
 {reviewListPanel}
 <section className="intel-customer customer-detail"><div className="customer-panel-head ov-head"><h2>{currentReview?l('Review analysis','리뷰 분석'):l('Company analysis','기업 분석')}</h2></div><div className="customer-detail-scroll home-analysis-body ov-scroll" ref={detailScrollRef}>
 {activeGroup&&<div className="review-v4-lane"><span className="review-v4-lane-tag">{b(activeGroup.title)}</span><p><em>{l('GROW','성장')}</em>{b(activeGroup.action)}</p></div>}
 {currentReview&&<div className="home-analysis-evidence selected-review-card"><span className="swiss-meta">{names[companyOf(currentReview)]&&logo(companyOf(currentReview))}<strong>{names[companyOf(currentReview)]??str(currentReview.company)}</strong><span title={currentReview.dateBasis==='feed_updated'?l('App Store review last updated','App Store 리뷰 최종 수정일'):undefined}>{currentReview.date??currentReview.createdAt}</span>{ratedReview(currentReview)&&<Rating rating={Number(currentReview.rating)} size="sm"/>}<span className="review-platform">{currentReview.platform}</span></span><h3 className={concern(currentReview)?'swiss-red':'swiss-positive'}>{detailTitle(currentReview)}</h3><p title={l("Public review: reviewer claim, not independently verified.","공개 리뷰 작성자의 주장으로 독립 확인되지 않았습니다.")}>{detailSummary(currentReview)}</p>{currentReview.originalTitle&&lang==='ko'&&<p className="review-original-title" title={l('Original reviewer title','리뷰 작성자의 원문 제목')}>{currentReview.originalTitle}</p>}{currentReview.origin?.startsWith('search_excerpt:')&&<span className="review-platform">{l('Search excerpt','검색 발췌문')}</span>}{currentReview.kind==='aggregate_rating'&&externalUrl(currentReview.url)&&<a href={externalUrl(currentReview.url)} target='_blank' rel='noopener noreferrer' className='home-original'>{l('Rating source','평점 출처')}</a>}</div>}
   {detailBrand&&laneStats&&<div className="review-v4-bench" aria-label={l('Competitor benchmark','경쟁사 벤치마크')}><span className="review-v4-bench-brand">{logo(detailBrand)}<strong>{names[detailBrand]??detailBrand}</strong>{ratingOf(detailBrand)!==null&&<em>Trustpilot {ratingOf(detailBrand)!.toFixed(1)}</em>}</span><span className="review-v4-bench-tag">{b(laneStats.title)}</span><span>{l('low-star on this theme','이 주제 저평점')} <b>{laneStats.byCo[detailBrand]??0}</b>{l(' reviews','건')}</span>{detailBrand===ownId?laneStats.top[0]&&<span>{l('Most among rivals: ','경쟁사 최다: ')}<b>{names[laneStats.top[0].id]??laneStats.top[0].id} {laneStats.top[0].n}</b></span>:<span>{l('ours','자사')} <b>{laneStats.own}</b>{l(' reviews','건')}</span>}</div>}
   {currentReview&&currentReview.kind!=='aggregate_rating'&&reviewAction&&<div className="home-analysis-items">{(()=>{
    const entry=undefined as {topic:B;steps:[string[],string[]]}|undefined;
    const own=companyOf(currentReview)===ownId;
    const topic=entry?.topic??reviewAction?.[0];
    const steps=entry?.steps;
    const content=reviewAction?.[1];
    return <><Item size="sm" variant="default" className="home-analysis-item opportunity home-action"><ItemMedia><Lightbulb size={16}/></ItemMedia><ItemContent><ItemTitle>{own?l('Improvement direction','개선 방향'):l('Business opportunity','사업 기회')}</ItemTitle><ItemDescription>{topic&&b(topic)}</ItemDescription></ItemContent></Item>
    {(steps||content)&&<Item size="sm" variant="default" className="home-analysis-item execution"><ItemMedia><Workflow size={16}/></ItemMedia><ItemContent><ItemTitle>{l('How to improve','개선 방법')}</ItemTitle>{steps?<ul className="review-adaptive-steps">{steps[lang==='ko'?1:0].map((step,i)=><li key={i}>{step}</li>)}</ul>:<ItemDescription>{content&&b(content)}</ItemDescription>}</ItemContent></Item>}</>;
   })()}</div>}{!currentReview&&<><div className="customer-detail-brand">{logo(id,true)}<div><h3>{id==='all'?l('All companies','전체 기업'):names[id]}</h3><span>{ratings.map(x=>x.platform+' · '+x.reviewCount+l(' reviews','건')).join(' / ')||l('No platform rating','플랫폼 평점 미수집')}</span></div>{ratings.length>0&&<strong className="detail-score"><Star size={17}/>{Number(ratings[0].rating).toFixed(1)}</strong>}</div>
 {reviews.length>0&&reasonText&&<section className="detail-section insight-section"><h3><CheckCircle2 size={16}/>{l('Purchase reasons','고객 구매 이유')}</h3><p>{reasonText}</p></section>}
 {reviews.some(concern)&&<section className="detail-section insight-section"><h3><AlertCircle size={16}/>{l('Customer concerns','고객 불만 및 개선점')}</h3>{reviews.filter(concern).map(x=><button type="button" className="detail-concern" key={x.id} onClick={()=>pickReview(x)}><span>{reviewTitle(x)}</span><ChevronRight size={13}/></button>)}</section>}
 {(profiles[id]||str(company?.verification,'').trim()||str(company?.businessModelEvidence,'').trim())&&prof&&<section className="detail-section insight-section"><h3><ShieldCheck size={16}/>{l('Competitive position','경쟁력')}</h3><p>{b(prof.difference)}</p></section>}
 {reviews.length===0&&<p className="review-evidence-empty">{l('No individual reviews collected.','수집된 개별 리뷰 없음')}</p>}
 {prof&&<section className="detail-section profile-facts"><div><span>{l('Business model','사업 모델')}</span><strong>{b(prof.model)}</strong></div><div><span>{l('Pricing','가격 정책')}</span>{externalUrl(prof.priceUrl)?<a href={externalUrl(prof.priceUrl)} target="_blank" rel="noopener noreferrer">{b(prof.price)}</a>:<strong>{b(prof.price)}</strong>}</div></section>}
 {reviews.length>0&&<section className="detail-section rating-section"><h3>{l('Rating distribution','수집 리뷰 별점 분포')} <span>{reviews.length}{l(' collected','건')}</span></h3><div className="rating-distribution">{[...new Set([5,4,3,2,1,...reviews.map(x=>Number(x.rating)).filter(x=>Number.isFinite(x)&&x>=1&&x<=5)])].sort((a,b)=>b-a).map(v=>{const n=reviews.filter(x=>Number(x.rating)===v).length;return <div key={v}><span>{v}<Star size={12}/></span><div><i style={{width:(n/reviews.length*100)+'%'}}/></div><strong>{n}</strong></div>})}</div></section>}

 </>}</div></section></div></>
}

