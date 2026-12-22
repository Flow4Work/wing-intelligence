'use client';
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,X} from 'lucide-react';
import {useApp} from './context';
import shared from './home-dashboard.module.css';
import s from './home-profit-style.module.css';
import {GrowthGoalChart} from './home-growth-goal-chart';
import {HomeSearchInterest} from './home-search-interest';
import {HomeReviewList} from './reviews';
import {HomeCompetitorBenchmark} from './home-competitor-benchmark';
import {HomeGrowthChat} from './home-growth-chat';
import snapshot from '../../public/data/growth-performance.json';
import audit from '../../public/data/growth-product-audit.json';
export {Activity} from './home-activity';
const fmt=(n:number)=>Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(n);
export function Home(){
 const {lang,records}=useApp();const ko=lang==='ko',t=(en:string,kr:string)=>ko?kr:en;
 const [d,setD]=useState(snapshot),[active,setActive]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{let live=true;fetch('/data/growth-performance.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(live&&v?.months?.length&&v?.channels?.length)setD(v)}).catch(()=>{});return()=>{live=false}},[]);
 const months=[...d.months].sort((a,b)=>a.period.localeCompare(b.period)),latest=months.at(-1)!,prev=months.at(-2);
 const channels=d.channels.filter(c=>typeof c[2]==='number'&&Number.isFinite(c[2])&&c[2]>0).sort((a,b)=>Number(b[2])-Number(a[2]));
 const search=Number(channels.find(c=>c[0]==='Search')?.[2]??0);
 const channelTotal=channels.reduce((sum,c)=>sum+Number(c[2]),0);
 const channelLabels:Record<string,[string,string]>={Search:['Search','검색'],Direct:['Direct','직접 방문'],Referrals:['Referrals','추천 링크'],Email:['Email','이메일'],Social:['Social','소셜 미디어'],'Generative AI':['Generative AI','생성형 AI'],'Paid search':['Paid search','유료 검색'],Affiliate:['Affiliate','제휴'],Display:['Display','디스플레이']};
 // Acquisition target is a proposed planning target, not a company-reported KPI.
 const visitBaseline=Number((d as any).baselineVisits??months.at(-2)?.visits??latest.visits);
 const visitTarget=Number((d as any).targets?.visits??Math.round(visitBaseline*1.3));
 const visitGoal=((visitTarget/visitBaseline-1)*100).toFixed(1);
 const bounce=typeof d.engagement?.bounceRate==='number'&&Number.isFinite(d.engagement.bounceRate)?d.engagement.bounceRate:null;
 const bounceTarget=Number((d as any).targets?.bounceRate??30); const referralTarget=Number((d as any).targets?.referralAI??10);
 const share=(name:string)=>{const v=d.channels.find(c=>c[0]===name)?.[2];return typeof v==='number'&&Number.isFinite(v)?v:null};
 const referrals=share('Referrals'),genAI=share('Generative AI');
 const referralTotal=referrals!==null&&genAI!==null?referrals+genAI:null;
 const percent=(v:number|null)=>v===null?'—':v.toFixed(1)+'%';
 const change=(v:number|null,target:number)=>v===null?'—':(target-v>0?'+':'')+(target-v).toFixed(1)+' pp';
 const insights=[
 {title:t('User acquisition','사용자 유입'),period:t(latest.period.replace('-','.')+' · Traffic estimate',latest.period.replace('-','.')+' · 트래픽 추정'),value:fmt(latest.visits),status:'',target:fmt(visitTarget),goal:'+'+visitGoal+'%',source:d.source},
 {title:t('Bounce rate','이탈률'),period:d.period.replace('-','.')+' · '+t('External estimate','외부 추정'),value:percent(bounce),status:'',target:bounceTarget.toFixed(1)+'%',goal:'',source:d.crosscheck||d.source},
 {title:t('Referral & AI traffic','추천 및 AI 유입'),period:d.period.replace('-','.')+' · '+t('External estimate','외부 추정'),value:percent(referralTotal),status:'',target:referralTarget.toFixed(1)+'%',goal:'',source:d.source}
 ];
 const insight=insights[active];
 const date=new Intl.DateTimeFormat(ko?'ko-KR':'en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(latest.period+'-01T00:00:00Z'));
 /* The scale always reaches the proposed target, so the bar reads as progress toward it. */
 const axisMax=visitTarget>0?visitTarget:Math.max(latest.visits,prev?.visits??0,1); const ratio=prev?Math.min(100,prev.visits/axisMax*100):0;
 return <div className={shared.home+' '+s.home} data-overview-shell>
 <header className={s.heading}><h1>{t('Product Overview','제품 개요')}</h1></header>
 <div className={s.top} data-overview-grid>
  <section className={s.card} data-growth-summary><div className={s.head}><h2>{t('Monthly visits','월간 방문')}</h2><div className={s.summaryMeta}><a className={s.summarySource} href={(d as any).crosscheck||d.source} target="_blank" rel="noreferrer" title={t('Traffic and engagement source','트래픽 및 참여도 출처')}>{Boolean((d as any).crosscheck)&&<img src="/brands/similarweb.png" width={12} height={12} alt="" aria-hidden="true"/>}{(d as any).crosscheck?'Similarweb':'Vaneform'}</a><a className={s.period} href={d.source} target="_blank" rel="noreferrer" title={date+' | Vaneform | '+t('External traffic estimate','외부 트래픽 추정치')}>{latest.period.replace('-','.')} {t('Est.','추정')}</a></div></div>
   <div className={s.hero}>{fmt(latest.visits)}</div><p className={s.delta} data-down={latest.mom<0}>{latest.mom>=0?'↑':'↓'} {Math.abs(latest.mom).toFixed(1)}% <span>{t('vs last month','전월 대비')}</span></p>
   <div className={s.visitComparison}>{prev&&<div className={s.prevMark} data-side={ratio>50?'end':'start'}><span style={ratio>50?{right:'calc(100% - '+ratio+'%)'}:{left:ratio+'%'}}>{t('Prev.','전월')} {fmt(prev.visits)}</span></div>}<div className={s.progress}><i style={{width:Math.min(100,latest.visits/axisMax*100)+'%'}}/>{prev&&<b style={{left:ratio+'%'}}/>}</div><div className={s.visitScale}><span>0</span><span>{axisMax===visitTarget?t('Target ','목표 ')+fmt(axisMax):fmt(axisMax)}</span></div></div>
   <div className={s.metrics}><div title={t('Official cumulative registrations','공식 누적 가입자')+' | '+audit.sourceRead}><span>{t((audit as any).labels?.registeredUsersEn||'Registrations',(audit as any).labels?.registeredUsersKo||'누적 가입자')}</span><strong>{fmt(audit.registeredUsers)}</strong></div><div title={t('Public engagement data; Vaneform and Similarweb matched for November 2026','공개 참여도 데이터: 2026년 11월 Vaneform·Similarweb 수치 일치')+' | '+d.period}><span>{t('Bounce rate','이탈률')}</span><strong>{typeof d.engagement?.bounceRate==='number'&&Number.isFinite(d.engagement.bounceRate)?d.engagement.bounceRate.toFixed(1)+'%':'—'}</strong></div></div>
  </section>
  <section className={s.card} data-acquisition-mix>
   <div className={s.head}><h2>{t('Acquisition mix','유입 채널 구성')}</h2><div className={s.summaryMeta}><a className={s.summarySource} href={d.source} target="_blank" rel="noreferrer" title={t('Channel distribution source: Vaneform','유입 채널 비중 출처: Vaneform')}><img src="/brands/vaneform.png" width={12} height={12} alt="" aria-hidden="true"/>Vaneform</a><a className={s.period} href={d.source} target="_blank" rel="noreferrer" title={t('External traffic estimate: Vaneform','외부 트래픽 추정치: Vaneform')}>{d.period.replace('-','.')} {t('Est.','추정')}</a></div></div>
   <div className={s.channelHero}><strong>{search.toFixed(1)}%</strong><span>{t('Search traffic','검색 유입')}</span></div>
   <div className={s.channelList}>
    {channels.map(([en,kr,value])=>{const name=String(en),label=channelLabels[name];return <div className={s.channelRow} key={name}><span>{label?t(label[0],label[1]):t(name,String(kr))}</span><div className={s.channelTrack} aria-hidden="true"><i style={{width:Math.min(100,Number(value))+'%'}}/></div><strong>{Number(value).toFixed(1)}%</strong></div>})}
   </div>
    <div className={s.channelTotal}><span>{t('Total','전체 유입')}</span><strong>{Number(channelTotal.toFixed(1))}%</strong></div>
  </section>
  <section className={s.pattern+' '+s.kpiGoal} data-growth-pattern aria-label={t('Growth metrics','성장 지표')}>
   <div className={s.patternHead}><span className={s.kpiTitleGroup}><h2>{insight.title}</h2>{active===0&&<a className={s.kpiSourceTiny} href={insight.source} target="_blank" rel="noreferrer" title={insight.period}>{t("Est.","추정")}</a>}</span><div><button aria-label={t('Previous insight','이전 지표')} onClick={()=>setActive(v=>(v+2)%3)}><ChevronLeft size={14}/></button><span>{active+1} / 3</span><button aria-label={t('Next insight','다음 지표')} onClick={()=>setActive(v=>(v+1)%3)}><ChevronRight size={14}/></button></div></div>
   {active===0?<><div className={s.kpiHeadline}><div className={s.kpiValue} aria-live="polite">{insight.value}</div></div><GrowthGoalChart months={months} target={visitTarget} targetLabel={Intl.NumberFormat("en-US",{notation:"compact",maximumFractionDigits:1}).format(visitTarget)} goal={insight.goal} ko={ko}/></>:active===1?
    <div className={s.bounceCompare} data-bounce-target>
     <div className={s.compareRing}>
      <a className={s.compareCaption} href={insight.source} target="_blank" rel="noreferrer" title={insight.period}>{d.period.replace('-','.')} {t('Est.','추정')}</a>
      <svg viewBox="0 0 124 124" role="img" aria-label={t('Current bounce rate '+percent(bounce),'현재 이탈률 '+percent(bounce))}>
       <circle cx="62" cy="62" r="53" fill="none" stroke="#363636" strokeWidth="9"/>
       {bounce!==null&&<circle cx="62" cy="62" r="53" pathLength="100" fill="none" stroke="#ff4545" strokeWidth="9" strokeDasharray={Math.max(0,Math.min(100,bounce))+' 100'} transform="rotate(-90 62 62)" strokeLinecap="round"/>}
       <text x="62" y="62" dy=".35em" textAnchor="middle" className={s.ringNumber} style={{fill:"#ff4545"}}>{percent(bounce)}</text>
      </svg>
     </div>
     <div className={s.compareChange}><span aria-hidden="true">→</span><strong>{change(bounce,bounceTarget)}</strong></div>
     <div className={s.compareRing}>
      <span className={s.compareCaption}>{t('Proposed target','제안 목표')}</span>
      <svg viewBox="0 0 124 124" role="img" aria-label={t('Target bounce rate '+bounceTarget.toFixed(1)+'%','목표 이탈률 '+bounceTarget.toFixed(1)+'%')}>
       <circle cx="62" cy="62" r="53" fill="none" stroke="#363636" strokeWidth="9"/>
       <circle cx="62" cy="62" r="53" pathLength="100" fill="none" stroke="#4ade80" strokeWidth="9" strokeDasharray={bounceTarget+" 100"} transform="rotate(-90 62 62)" strokeLinecap="round"/>
       <text x="62" y="62" dy=".35em" textAnchor="middle" className={s.ringNumber} style={{fill:"#4ade80"}}>{bounceTarget.toFixed(1)}%</text>
      </svg>
     </div>
    </div>:
    <div className={s.referralMix} data-referral-ai-mix>
     <div className={s.referralHero}>
      <div><a className={s.referralSource} href={insight.source} target="_blank" rel="noreferrer" title={insight.period}>{d.period.replace('-','.')} {t('Est.','추정')}</a><strong>{percent(referralTotal)}</strong></div>
      <div className={s.referralGoal}><span>{t('Proposed target','제안 목표')}</span><strong>{referralTarget.toFixed(1)}%</strong></div>
     </div>
     <div className={s.referralProgress} role="img" aria-label={t('Current combined share '+percent(referralTotal)+'; proposed target '+referralTarget.toFixed(1)+'%','현재 합산 비중 '+percent(referralTotal)+'; 제안 목표 '+referralTarget.toFixed(1)+'%')}>
      <div className={s.referralGoalTrack}>{referralTotal!==null&&<i style={{width:Math.min(100,Math.max(0,referralTotal/referralTarget*100))+'%'}}/>}<b/></div>
      <div className={s.referralGoalDelta}>{referralTotal!==null?change(referralTotal,referralTarget):'—'}</div>
     </div>
     <div className={s.referralMetrics} style={{display:'flex',flexDirection:'column',gap:8}}>
      <span style={{fontSize:11,color:'#647084'}}>{t('Traffic breakdown','유입 구성')}</span>
      <div style={{display:'flex',flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8}}>
       <span style={{display:'flex',alignItems:'center',gap:6}}><i style={{width:8,height:8,borderRadius:2,background:'#2563eb'}}/>{t('Referrals','추천 링크')} <strong style={{fontSize:16}}>{percent(referrals)}</strong></span>
       <span style={{display:'flex',alignItems:'center',gap:6}}><i style={{width:8,height:8,borderRadius:2,background:'#9333ea'}}/>{t('Generative AI','생성형 AI')} <strong style={{fontSize:16}}>{percent(genAI)}</strong></span>
      </div>
      {referrals!==null&&genAI!==null&&referrals+genAI>0&&<div style={{display:'flex',flexDirection:'row',height:7,borderRadius:5,overflow:'hidden',gap:2}} role="img" aria-label={t('Combined traffic breakdown','합산 유입 구성')}><i style={{flex:referrals,background:'#2563eb'}}/><i style={{flex:genAI,background:'#9333ea'}}/></div>}
     </div>
    </div>}

  </section>
 </div>
 <div className={s.bottom}><HomeReviewList/><section className={s.roadmapSlot}><HomeCompetitorBenchmark ko={ko}/></section><HomeGrowthChat search={search} bounce={bounce}/></div>
 <dialog ref={dialog} className={s.dialog} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}><div className={s.dialogHead}><strong>{t('Performance details','성장 실적 상세')}</strong><button aria-label={t('Close','닫기')} onClick={()=>dialog.current?.close()}><X size={19}/></button></div><HomeSearchInterest records={records} lang={lang}/></dialog>
 </div>;
}
