'use client';
import Link from 'next/link';
import { ReportSkeleton } from './workspace-skeleton';
import { LockKeyhole, Printer } from 'lucide-react';
import { useEffect,useState } from 'react';
import { Lang } from '@/lib/types';
import { sectionTitles, schema } from '@/lib/forms';
import { fmt,money,num,t } from '@/lib/i18n';
import { Bar,Button,Empty,External,Section,Status } from './ui';
type Row=Record<string,string>;
export type ReportData={ project:Row; sections:string[]; objective?:string; progress:{done:number;total:number}|null; milestones:Row[];tasks:Row[];localization:Row[];partners:Row[];budget:Row[];results:Row[];issues?:string;nextSteps?:string };
const moneyKeys=['estimated','confirmed','spent','sales'];
export function metrics(lang:Lang,fields:Row){
 const result=Object.fromEntries((schema.metric||[]).filter(([k])=>['publishedCount','views','clicks','traffic','purchases','sales','spent'].includes(k)&&fields[k]).map(([k,en,ko])=>[t(lang,en,ko),moneyKeys.includes(k)?money(lang,fields[k],fields.currency):num(lang,fields[k])]));
 if(fields.purchases&&+fields.purchases>0&&fields.spent) result['CAC']=money(lang,String(+fields.spent/+fields.purchases),fields.currency);
 if(fields.spent&&+fields.spent>0&&fields.sales) result['ROAS']=new Intl.NumberFormat(lang==='ko'?'ko-KR':'en-US',{maximumFractionDigits:2}).format(+fields.sales/+fields.spent)+'×';
 return result;
}
export function ReportBody({report,lang}:{report:ReportData;lang:Lang}){
 const headings:Record<string,[string,string,string|undefined][]>={
  tasks:[['name','Name',undefined],['status','Status',undefined],['due','Due date',undefined]],
  milestones:[['name','Name',undefined],['status','Status',undefined],['due','Due date',undefined]],
  partners:[['name','Name',undefined],['url','Source',undefined]],
  localization:[['name','Name',undefined],['status','Status',undefined],['reason','Reason',undefined]],
  budget:[['name','Name',undefined],['estimated','Estimated budget','예상 예산'],['confirmed','Confirmed budget','확정 예산'],['spent','Actual spend','실제 지출']],
 };
 return <div className="report-body">{report.sections.filter(s=>sectionTitles[s]).map(section=>{
  const body=section==='progress'?<Bar {...report.progress||{done:0,total:0}} label={t(lang,'Progress')}/>:section==='objective'||section==='issues'||section==='nextSteps'?<p className="pre">{report[section]||t(lang,'Not entered')}</p>:section==='results'?
   (report.results.length?report.results.map((r,i)=><div className="report-record" key={i}><strong>{r.name}</strong><div className="metric-grid">{Object.entries(metrics(lang,r)).map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>{!Object.keys(metrics(lang,r)).length&&<p>{t(lang,'Not measured')}</p>}</div>):<p>{t(lang,'Not measured')}</p>):
   (()=>{const rows=report[section as 'tasks'|'milestones'|'partners'|'localization'|'budget']; const cols=headings[section]; return cols&&rows?.length?<div className="table-scroll"><table><thead><tr>{cols.map(([k,en,ko])=><th key={k}>{t(lang,en,ko)}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{cols.map(([k])=><td key={k}>{moneyKeys.includes(k)?money(lang,r[k],r.currency):k==='status'?<Status lang={lang} value={r[k]}/>:k==='due'?fmt(lang,r[k]):k==='url'?<External url={r[k]}/>:r[k]||'—'}</td>)}</tr>)}</tbody></table></div>:<p>{t(lang,'No records yet')}</p>;})();
  return <Section title={t(lang,sectionTitles[section] || section)} key={section}><div className="report-section">{body}</div></Section>;
 })}</div>;
}
export function PublicReport({token,lang,setLang}:{token:string;lang:Lang;setLang:(l:Lang)=>void}){
 const [report,setReport]=useState<ReportData|null>(null),[err,setErr]=useState(false);
 useEffect(()=>{let live=true;fetch('/api/public/'+encodeURIComponent(token),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(r=>{if(live)setReport(r);}).catch(()=>{if(live)setErr(true);});return()=>{live=false;};},[token]);
 return <main className="public-report standalone">
  <header className="report-top"><Link href="/" className="report-brand">Wing <span>Intelligence</span></Link><Button onClick={()=>setLang(lang==='en'?'ko':'en')}>{lang==='en'?'한국어':'English'}</Button></header>
  {err?<Empty icon={LockKeyhole} title={t(lang,'shareUnavailable')}/>:!report?<ReportSkeleton lang={lang}/>:<>
  <div className="page-head"><div><div className="page-date"><LockKeyhole size={14}/>{t(lang,'Read only')}</div><h1>{report.project.name}</h1><p>{[report.project.product,report.project.start&&fmt(lang,report.project.start),report.project.end&&fmt(lang,report.project.end)].filter(Boolean).join(' / ')}</p></div><div className="page-actions"><Status lang={lang} value={report.project.status}/><Button icon={Printer} onClick={()=>window.print()}>{t(lang,'Print report','보고서 인쇄')}</Button></div></div>
  <ReportBody report={report} lang={lang}/>
  </>}
  <footer>{t(lang,'Independent portfolio project.','독립 포트폴리오 프로젝트입니다.')}</footer>
 </main>;
}

