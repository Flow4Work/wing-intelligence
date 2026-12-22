import {useEffect,useId,useRef,useState} from 'react';
import s from './home-profit-style.module.css';

type Month={period:string;visits:number};
const compact=(value:number)=>Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(value);
const monthIndex=(period:string)=>{const [year,month]=period.split('-').map(Number);return year*12+month-1};
const monthLabel=(index:number,ko:boolean)=>new Intl.DateTimeFormat(ko?'ko-KR':'en-US',{month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(Math.floor(index/12),index%12,1)));

export function GrowthGoalChart({months,target,targetLabel,goal,ko}:{months:Month[];target:number|null;targetLabel:string;goal:string;ko:boolean}){
 const gradient=useId(),ref=useRef<HTMLDivElement>(null);
 const [{w,h},setSize]=useState({w:340,h:145});
 useEffect(()=>{const el=ref.current;if(!el)return;const ro=new ResizeObserver(([entry])=>{if(entry)setSize({w:Math.max(220,Math.round(entry.contentRect.width)),h:Math.max(120,Math.round(entry.contentRect.height))})});ro.observe(el);return()=>ro.disconnect()},[]);
 const t=(en:string,kr:string)=>ko?kr:en;
 const history=months.filter(m=>Number.isFinite(m.visits)&&m.visits>=0).sort((a,b)=>a.period.localeCompare(b.period));
 const last=history.at(-1),measured=target!==null&&!!last;
 const firstIndex=history.length?monthIndex(history[0].period):0,lastIndex=last?monthIndex(last.period):0;
 const endIndex=Math.max(monthIndex('2027-01'),lastIndex+1);
 const startIndex=measured?firstIndex:0;
 const span=measured?Math.max(1,endIndex-startIndex):3;
 const left=Math.max(36,Math.round(w*.11)),right=w-Math.max(14,Math.round(w*.06));
 const goalX=right-Math.max(14,Math.round(w*.035)),top=19,bottom=h-25;
 const x=(i:number)=>left+(goalX-left)*(i-startIndex)/span;
 const values=history.map(m=>m.visits);
 const min=measured?Math.min(...values,target!):0,max=measured?Math.max(...values,target!):1;
 const rawStep=Math.max(1,(max-min)/4),magnitude=10**Math.floor(Math.log10(rawStep)); const step=measured?Math.max(1000,([1,2,5,10].find(n=>n*magnitude>=rawStep)??10)*magnitude):1;
 const lo=measured?Math.max(0,Math.floor(min/step)*step):0;
 const hi=measured?Math.max(lo+step,Math.ceil(max/step)*step):1;
 const y=(v:number)=>bottom-(v-lo)/(hi-lo)*(bottom-top);
 const points=history.map(m=>({x:x(monthIndex(m.period)),y:y(m.visits),m}));
 const current=points.at(-1),goalY=measured?y(target!):top+10;
 const curve=(a:{x:number;y:number},b:{x:number;y:number})=>{const dx=(b.x-a.x)*.42;return ` C ${a.x+dx} ${a.y}, ${b.x-dx} ${b.y}, ${b.x} ${b.y}`};
 const actual=points.length>1?'M '+points[0].x+' '+points[0].y+points.slice(1).map((p,i)=>curve(points[i],p)).join(''):'';
 const area=actual&&current?actual+` L ${current.x} ${bottom} L ${points[0].x} ${bottom} Z`:'';
 const ticks=measured?Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>lo+i*step):[];
 const dates=measured?Array.from({length:span+1},(_,i)=>startIndex+i).filter((_,i)=>span<=6||i===0||i===span||i%Math.ceil(span/5)===0):[];
 return <div ref={ref} className={s.goalChart} data-goal-chart data-measured={measured}>
  <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={measured?t('Monthly traffic estimates and proposed January target','월별 트래픽 추정치와 1월 제안 목표'):t('Proposed relative target; baseline not measured','제안 상대 목표, 기준값 미측정')}>
   <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4c91ff" stopOpacity=".29"/><stop offset="100%" stopColor="#4c91ff" stopOpacity="0"/></linearGradient></defs>
   {measured?ticks.map(v=><g key={v}>{Math.abs(y(v)-goalY)>12&&<text x={left-8} y={y(v)+3} textAnchor="end" className={s.goalAxis}>{compact(v)}</text>}{v!==target&&<line x1={left} x2={right} y1={y(v)} y2={y(v)} className={s.goalGrid}/>}</g>):[.5,1].map(v=><line key={v} x1={left} x2={right} y1={top+(bottom-top)*v} y2={top+(bottom-top)*v} className={s.goalGrid}/>)}
   <line x1={left} x2={right} y1={goalY} y2={goalY} className={s.goalTargetLine}/>
   <text x={goalX} y={goalY-10} textAnchor="end" className={s.goalTargetText}>{t('Target','목표')} {measured?targetLabel:<tspan className={s.goalPercent}>{targetLabel}</tspan>}{goal&&<tspan className={s.goalPercent}> ({goal})</tspan>}</text>
   {measured&&current&&last?<>
    {area&&<path d={area} fill={`url(#${gradient})`}/>}
    {actual&&<path d={actual} className={s.goalActual}/>}
    <line x1={current.x} x2={current.x} y1={current.y} y2={bottom} className={s.goalCurrentGuide}/>
    <path d={`M ${current.x} ${current.y}`+curve(current,{x:goalX,y:goalY})} className={s.goalForecast}><title>{t('Planned path, not a statistical forecast','목표까지의 계획 경로이며 통계 예측값이 아님')}</title></path>
    {points.map((p,i)=><circle key={p.m.period} cx={p.x} cy={p.y} r={i===points.length-1?3.6:2.6} className={i===points.length-1?s.goalCurrentDot:s.goalHistoryDot}><title>{p.m.period+': '+p.m.visits.toLocaleString('en-US')}</title></circle>)}
    <circle cx={goalX} cy={goalY} r="3.5" className={s.goalTargetDot}><title>{t('Proposed target','제안 목표')+': '+target!.toLocaleString('en-US')}</title></circle>

    {dates.map(i=><text key={i} x={x(i)} y={h-6} textAnchor="middle" className={s.goalAxis}>{monthLabel(i,ko)}</text>)}
   </>:<>
    <circle cx={goalX} cy={goalY} r="3.4" className={s.goalTargetDot}/>
    <text x={left} y={bottom-15} className={s.goalAxis}>{t('Awaiting baseline','기준값 수집 대기')}</text>
    <text x={left} y={h-6} className={s.goalAxis}>{t('Baseline','기준')}</text>
    <text x={goalX} y={h-6} textAnchor="middle" className={s.goalAxis}>{t('90 days','90일')}</text>
   </>}
  </svg>
 </div>;
}