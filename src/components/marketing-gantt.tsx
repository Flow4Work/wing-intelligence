'use client';
import {useMemo,useRef,useState,useEffect} from 'react';
import {addDays,differenceInCalendarDays,startOfDay,format} from 'date-fns';
import {Plus,ChevronLeft,ChevronRight} from 'lucide-react';
import {CampaignTaskIcon} from './campaign-flame';
import {Gantt,type GanttColumn} from './reui/gantt/gantt';
import {GanttNav,GanttToolbar,GanttTitle} from './reui/gantt/gantt-nav';
import {GanttView} from './reui/gantt/gantt-view';
import type {GanttEvent,GanttResource,GanttProposedUpdate} from './reui/gantt/gantt-types';
import type {Task} from '@/lib/strategy-tasks';

import {cadenceLabel} from './execution-flow';
import './marketing-gantt.css';

type Props={tasks:Task[];startDate:string;lang:string;canEdit:boolean;title:(t:Task)=>string;barTitle:(t:Task)=>string;statusOf:(t:Task)=>string;phaseOf:(t:Task)=>number;phaseLabels:string[];palette:Record<string,string>;tools:Record<string,string[]>;serviceNames:Record<string,string>;markUrl:(key:string)=>string;hovered?:string|null;onHover?:(id:string|null)=>void;onOpen:(t:Task)=>void;onAdd:()=>void;onSchedule:(id:string,start:number,end:number)=>boolean};
export function MarketingGantt(p:Props){
 const ko=p.lang==='ko', tr=(en:string,kr:string)=>ko?kr:en;
 const [compact,setCompact]=useState(false),[narrow,setNarrow]=useState(false);
 useEffect(()=>{const resize=()=>{setCompact(window.innerHeight<820);setNarrow(window.innerWidth<1500&&window.innerWidth>1150)};resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[]);
 const shell=useRef<HTMLDivElement>(null);
 const viewportOf=()=>shell.current?.querySelector<HTMLElement>('[data-slot="gantt-timeline-pane"] [data-gantt-native-scroll]');
 const [panState,setPanState]=useState({left:false,right:false});
 useEffect(()=>{
   const viewport=viewportOf();if(!viewport)return;
   const update=()=>{const max=Math.max(0,viewport.scrollWidth-viewport.clientWidth);const left=viewport.scrollLeft>1,right=viewport.scrollLeft<max-1;setPanState(prev=>prev.left===left&&prev.right===right?prev:{left,right});};
   const observer=new ResizeObserver(update);observer.observe(viewport);if(viewport.firstElementChild)observer.observe(viewport.firstElementChild);
   viewport.addEventListener('scroll',update,{passive:true});const frame=requestAnimationFrame(update);update();
   return()=>{cancelAnimationFrame(frame);observer.disconnect();viewport.removeEventListener('scroll',update)};
 },[p.startDate,narrow]);
 const pan=(direction:number)=>{const viewport=viewportOf();if(!viewport)return;const max=Math.max(0,viewport.scrollWidth-viewport.clientWidth);viewport.scrollTo({left:Math.max(0,Math.min(max,viewport.scrollLeft+direction*Math.max(120,viewport.clientWidth*.75))),behavior:"auto"});};
 const [today]=useState(()=>startOfDay(new Date()));
 const base=useMemo(()=>{const d=p.startDate?new Date(p.startDate+'T00:00:00'):today;return Number.isNaN(+d)?today:d},[p.startDate,today]);
 const byId=Object.fromEntries(p.tasks.map(t=>[t.id,t]));
 const resources:GanttResource[]=p.phaseLabels.map((title,i)=>({id:'phase-'+i,title,children:p.tasks.filter(t=>p.phaseOf(t)===i).map(t=>({id:t.id,title:p.title(t)}))})).filter(r=>r.children.length>0);
 const events:GanttEvent<Task>[]=p.tasks.flatMap(t=>{
  const days=t.end-t.start+1, segments=t.workDays&&t.repeatEvery?Math.ceil(days/t.repeatEvery):t.repeatEvery?Math.min(3,Math.ceil(days/t.repeatEvery)):1;
  return Array.from({length:segments},(_,i)=>{
   const start=t.workDays&&t.repeatEvery?t.start+i*t.repeatEvery:t.start+Math.floor(i*days/segments),end=t.workDays&&t.repeatEvery?Math.min(t.end,start+t.workDays-1):t.start+Math.floor((i+1)*days/segments)-1;
   return {id:i===0?t.id:t.id+'::segment-'+i,title:t.repeatEvery&&t.repeatEvery!==30?p.barTitle(t)+' · '+cadenceLabel(t,p.lang):p.barTitle(t),start:addDays(base,start-1),end:addDays(base,end),allDay:true,resourceId:t.id,color:t.done?'#64748b':p.palette[t.kind]||'#64748b',progress:t.done?100:t.progressDay===undefined?0:Math.max(0,Math.min(100,100*(t.progressDay-start+1)/(end-start+1))),dependencies:undefined,data:t,readOnly:!p.canEdit||!!t.repeatEvery};
  });
 });
 const taskForEvent=(id:string)=>byId[id]??events.find(event=>String(event.id)===id)?.data;
 const marks=(id:string,framed=false)=><span className={'mg-marks'+(framed?' mg-framed':'')}>{(p.tools[id]||[]).slice(0,5).map(k=><img key={k} src={p.markUrl(k)} alt={p.serviceNames[k]||k} title={p.serviceNames[k]||k} onError={e=>{e.currentTarget.style.display='none'}}/>)}</span>;
 const columns:GanttColumn[]=[
  {id:'tools',title:tr('Channels','채널'),width:86,render:({resource,isGroup})=>isGroup?null:marks(resource.id,true)},
 ];
 const proposed=(u:GanttProposedUpdate<Task>)=>({start:differenceInCalendarDays(u.start,base)+1,end:differenceInCalendarDays(u.end,base)});
 const allowed=(u:GanttProposedUpdate<Task>)=>{const {start,end}=proposed(u);return p.canEdit&&!u.event.data?.repeatEvery&&start>=1&&end<=90&&start<=end&&(!u.resourceId||u.resourceId===u.event.resourceId)};
 return <div className="marketing-gantt-shell" ref={shell}>
 <Gantt<Task> key={(p.startDate||'relative')+'-'+(narrow?'narrow':'wide')} events={events} resources={resources} defaultDate={base} defaultScale="quarter" defaultZoom={1} zoomRange={{min:0.65,max:2,step:0.15}} scrollbars="native" initialCenter="anchor" infiniteScroll={false} timeZone="Asia/Seoul" columns={columns} treePanel={{width:310,nameColumnWidth:224,minWidth:290,maxWidth:480}} metrics={{minRowHeight:compact?2.10125:2.665,laneHeight:compact?1.17875:1.38375,rowPadding:compact?.25625:.3075,unitWidths:{quarter:5.5,month:2.25,week:3.5},minTimelineWidth:150}} rowCheckboxes={false} nowIndicator={!!p.startDate} offDays={true} rangeBounds={{min:base,max:addDays(base,90)}} interactions={{drag:p.canEdit,resize:p.canEdit,selectSlot:false}} enforceCanDrop canDropEvent={allowed} onEventUpdate={u=>{if(!allowed(u))return false;const {start,end}=proposed(u);return p.onSchedule(String(u.event.id),start,end)}} onEventClick={occ=>{const t=taskForEvent(String(occ.eventId));if(t)p.onOpen(t)}} renderResourceLabel={({resource,isGroup})=>{const t=byId[resource.id];return isGroup?<span className="mg-group">{resource.title}</span>:t?<button type="button" className={"mg-task"+(t.done?" mg-task-completed":"")+(p.hovered===t.id?" mg-highlight":"")} onMouseEnter={()=>p.onHover?.(t.id)} onMouseLeave={()=>p.onHover?.(null)} title={p.title(t)+' · D'+t.start+'–'+t.end+(t.repeatEvery?' · '+cadenceLabel(t,p.lang):'')} onClick={()=>p.onOpen(t)}><span><CampaignTaskIcon task={t} size={16} style={{marginRight:4}}/>{p.title(t)}</span></button>:undefined}} renderEvent={({occurrence})=><span className={"mg-bar-label"+(taskForEvent(String(occurrence.eventId))?.done?" mg-bar-completed":"")+(p.hovered===taskForEvent(String(occurrence.eventId))?.id?" mg-highlight":"")} onMouseEnter={()=>p.onHover?.(taskForEvent(String(occurrence.eventId))?.id??null)} onMouseLeave={()=>p.onHover?.(null)}><CampaignTaskIcon task={taskForEvent(String(occurrence.eventId))} size={15}/><span>{occurrence.event.title}</span></span>} className="mg-gantt">
  <div className="mg-nav"><GanttNav className="min-w-0 flex-1 border-b-0"><GanttTitle format={()=>format(base,"MMM d")+" – "+format(addDays(base,89),"MMM d, yyyy")}/></GanttNav><GanttToolbar><div className="mg-pan-controls"><button type="button" aria-label={tr("Scroll timeline left","일정 왼쪽 이동")} title={panState.left?tr("Scroll timeline left","일정 왼쪽 이동"):tr("Start of timeline","일정 시작 위치")} disabled={!panState.left} onClick={()=>pan(-1)}><ChevronLeft size={14}/></button><button type="button" aria-label={tr("Scroll timeline right","일정 오른쪽 이동")} title={panState.right?tr("Scroll timeline right","일정 오른쪽 이동"):tr("End of timeline","일정 끝 위치")} disabled={!panState.right} onClick={()=>pan(1)}><ChevronRight size={14}/></button></div>{p.canEdit&&<button type="button" className="mg-add" onClick={p.onAdd}><Plus size={13}/>{tr('Add task','항목 추가')}</button>}</GanttToolbar></div>
  <GanttView compactDependencyFocus={p.hovered??null}/>
 </Gantt>
 </div>
}
