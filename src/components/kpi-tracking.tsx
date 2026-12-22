'use client';
import {useEffect,useState} from 'react';
import {BarChart3,ChevronLeft,ChevronRight} from 'lucide-react';
import {addDays,format} from 'date-fns';
import './kpi-tracking.css';
const metrics=[
 ['shipped','Experiments shipped','출시한 실험','Experiment log','실험 기록','#d34c40'],
 ['visits','Qualified visits','유효 방문','Analytics / UTM','분석 / UTM','#c49016'],
 ['activation','First playable games','첫 플레이 가능 게임','Product events','제품 이벤트','#1685e5'],
 ['intent','Checkout starts','결제 시작','Checkout events','결제 이벤트','#7954bc'],
 ['paid','New paid creators','신규 유료 제작자','Billing / cohort','결제 / 코호트','#e77a22'],
] as const;
type Values=Record<string,{target:string;actual:string}>;
const store='wing-kpi-v1';
export function KpiTracking({lang,canEdit,startDate}:{lang:string;canEdit:boolean;startDate:string}){
 const ko=lang==='ko',tr=(en:string,kr:string)=>ko?kr:en;
 const [data,setData]=useState<Record<string,Values>>({}),[loaded,setLoaded]=useState(false),[week,setWeek]=useState(0),[error,setError]=useState(false);
 useEffect(()=>{try{const raw=localStorage.getItem(store);if(raw){const parsed=JSON.parse(raw);if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))setData(parsed)}}catch{setError(true)}finally{setLoaded(true)}},[]);
 const period=startDate+':'+week,values=data[period]||{};
 const update=(id:string,field:'target'|'actual',value:string)=>{if(!canEdit||!loaded||!/^(?:[0-9]{0,12})$/.test(value))return;const next={...data,[period]:{...values,[id]:{...(values[id]||{target:'',actual:''}),[field]:value}}};try{localStorage.setItem(store,JSON.stringify(next));setData(next);setError(false)}catch{setError(true)}};
 const base=new Date(startDate+'T00:00:00'),valid=!Number.isNaN(+base),date=valid?format(addDays(base,week*7),'MMM d')+' – '+format(addDays(base,Math.min(89,week*7+6)),'MMM d, yyyy'):'';
 const measured=metrics.filter(([id])=>values[id]?.actual!==undefined&&values[id]?.actual!=='').length;
 return <section className="st-panel kpt-panel"><header><h2><BarChart3 size={15}/>{tr('KPI tracking','KPI 추적')}</h2><div className="kpt-period"><button type="button" aria-label={tr('Previous week','이전 주')} disabled={week===0} onClick={()=>setWeek(w=>Math.max(0,w-1))}><ChevronLeft size={15}/></button><span>{tr('Week','주차')} {week+1} / 13 <small>{date}</small></span><button type="button" aria-label={tr('Next week','다음 주')} disabled={week===12} onClick={()=>setWeek(w=>Math.min(12,w+1))}><ChevronRight size={15}/></button></div><span>{measured}/5 {tr('reported','입력 완료')}</span></header>
 <div className="kpt-table-wrap"><table className="kpt-table"><thead><tr>{[['Metric','지표'],['Source','출처'],['Target','목표'],['Actual','실적'],['Attainment','달성률']].map(([en,kr])=><th key={en}>{tr(en,kr)}</th>)}</tr></thead><tbody>{metrics.map(([id,en,kr,source,sourceKo,color])=>{const v=values[id]||{target:'',actual:''},target=Number(v.target),actual=Number(v.actual),pct=v.actual!==''&&target>0?Math.round(actual/target*100):null;return <tr key={id}><td><span className="kpt-metric"><i style={{background:color}}/>{tr(en,kr)}</span></td><td>{tr(source,sourceKo)}</td>{(['target','actual'] as const).map(field=><td key={field}><input type="text" inputMode="numeric" maxLength={12} aria-label={tr(en,kr)+' '+field} placeholder="—" value={v[field]??''} disabled={!canEdit||!loaded} onChange={e=>update(id,field,e.target.value)}/></td>)}<td><div className="kpt-progress"><span className="kpt-track"><i style={{width:(pct===null?0:Math.min(100,pct))+'%',background:color}}/></span><strong>{pct===null?'—':pct+'%'}</strong></div></td></tr>})}</tbody></table></div>
 <div className="kpt-footer">{tr('Manual weekly entry','주간 실적 직접 입력')}{error&&<span role="alert">{tr(' Unable to read or save data.',' 데이터를 읽거나 저장하지 못했습니다.')}</span>}</div></section>
}
