'use client';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {planDetails,initial,type Task} from '@/lib/strategy-tasks';
type Source={name:string;href:string;note:string;ko:string};
const overview:Source={name:'Overview',href:'/',note:'Funnel & baseline',ko:'퍼널 및 기준선'};
const reviews:Source={name:'Reviews',href:'/reviews',note:'Reported billing & trust issues',ko:'과금 및 신뢰 관련 고객 제보'};
const search:Source={name:'Market Research',href:'/market-research/search',note:'Search & acquisition',ko:'검색 및 유입'};
const demand:Source={name:'Market Research',href:'/market-research/demand',note:'Market demand',ko:'시장 수요'};
const competitors:Source={name:'Market Research',href:'/market-research/competitors',note:'Competitor research',ko:'경쟁사 조사'};
const channels:Source={name:'Market Research',href:'/market-research/channels',note:'Acquisition channels',ko:'유입 채널'};
const sources:Record<string,Source[]>={audit:[overview],events:[overview],trust:[reviews,overview],baseline:[overview],landing:[overview,demand],catalogue:[overview,reviews],seo:[search,demand],partner:[channels],signup:[overview],paid:[search,channels],paywall:[reviews,overview],lifecycle:[reviews,overview],retention:[reviews,overview],scale:[overview],weekly:[overview]};
const detailFor=(t:Task)=>{const original=initial.find(x=>x.id===t.id);return original&&original.en===t.en&&original.ko===t.ko?planDetails[t.id]:undefined;};
export function GrowthEvidenceFlow({tasks,lang}:{tasks:Task[];lang:string}){
 const tr=(en:string,ko:string)=>lang==='ko'?ko:en;
 const stages=[
  {label:tr('01  Problem','01  문제'),title:tr('Trust & funnel friction','신뢰 및 퍼널 마찰'),desc:tr('Reported billing issues; eligibility and conversion questions.','과금 관련 고객 제보, 자격 조건 및 전환 문제.'),links:[reviews]},
  {label:tr('02  Evidence','02  근거'),title:tr('Validate the signals','근거 검증'),desc:tr('Separate public signals from missing internal baselines.','공개 데이터와 미확인 내부 기준선 구분.'),links:[overview,search,competitors,demand]},
  {label:tr('03  Action','03  실행'),title:tr('Prioritize and test','우선순위 및 실험'),desc:tr('Fix trust and measurement first; test acquisition and conversion.','신뢰·측정 우선 개선 후 유입 및 전환 실험.'),links:[]},
  {label:tr('04  KPI','04  성과 지표'),title:tr('Measure retained growth','유지 기반 성장 측정'),desc:tr('Qualified trials, paid retention, CAC and refund guardrails.','유효 체험, 유료 유지율, CAC 및 환불 지표.'),links:[overview]},
 ];
 const arrows=[{name:'Evidence',color:'#2563eb'},{name:'Decision',color:'#7c3aed'},{name:'Execution',color:'#c56b21'}];
 return <section className="ga-flow" aria-label={tr('Growth Agent evidence flow','성장 에이전트 근거 흐름')}>{stages.map((s,i)=><div className="ga-stage-wrap" key={i}><div className="ga-stage"><span className="ga-stage-label">{s.label}</span><strong>{s.title}</strong><p>{s.desc}</p><div className="ga-stage-links">{s.links.map((l)=><Link key={l.href} href={l.href} title={tr(l.note,l.ko)}>{l.name}{l===competitors?' / '+tr('Competitors','경쟁사'):l===demand?' / '+tr('Demand','수요'):l===search?' / '+tr('Search','검색'):''}</Link>)}{i===2&&<a href="#growth-execution">{tasks.length} {tr('planned actions','실행 과제')}</a>}</div></div>{i<3&&<div className="ga-arrow" style={{color:arrows[i].color}}><span>{arrows[i].name}</span><ArrowRight size={22} strokeWidth={1.5} aria-hidden="true"/></div>}</div>)}</section>
}
export function TaskEvidence({task,lang,onOpen,expanded=false}:{task:Task;lang:string;onOpen?:()=>void;expanded?:boolean}){
 const tr=(en:string,ko:string)=>lang==='ko'?ko:en;
 const detail=detailFor(task),refs=detail?sources[task.id]??[]:[];
 return <div className={expanded?'ga-task-evidence ga-expanded':'ga-task-evidence'}>
 <div className="ga-source-row">{detail&&<span className={'ga-priority ga-'+detail.priority.toLowerCase()}>{detail.priority}</span>}<span>Source:</span>{refs.length?refs.map(l=><Link key={l.href} href={l.href} title={tr(l.note,l.ko)}>{l.name}{refs.filter(r=>r.name===l.name).length>1?' / '+tr(l.note,l.ko):''}</Link>):<span>{tr('Not linked','미연결')}</span>}</div>
 {detail?<><div className="ga-task-line"><span>{tr('Evidence','근거')}</span><button type="button" onClick={onOpen} disabled={!onOpen}>{tr(detail.evidence,detail.evidenceKo)}</button></div><div className="ga-task-line"><span>KPI</span><button type="button" onClick={onOpen} disabled={!onOpen}>{tr(detail.kpi,detail.kpiKo)}</button></div></>:<div className="ga-task-line"><span>KPI</span><span>{tr('Define evidence and success metric','근거 및 성공 지표 정의 필요')}</span></div>}
 </div>
}
