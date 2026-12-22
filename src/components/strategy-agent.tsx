'use client';
import {useEffect,useRef,useState,type FormEvent,type PointerEvent,type KeyboardEvent,type CSSProperties} from 'react';
import Link from 'next/link';
import {ArrowRight,CalendarDays,Check,GripVertical,Plus,Trash2,Workflow,Settings2,Undo2} from 'lucide-react';
import {useApp} from './context';
import {Choice,Overlay} from './ui';

import {initial,readStoredStrategyTasks,roadmapPhases,type Task} from '@/lib/strategy-tasks';

import './strategy-agent.css';
import {RoleAgents} from './role-agents';
import {MarketingGantt} from './marketing-gantt';
import {ExecutionFlow, TaskDetails, taskChannels, taskSteps, serviceNames, markUrl} from './execution-flow';

const phases=roadmapPhases;
const categories=[['research','Research','조사'],['monitoring','Market monitoring','시장 모니터링'],['building','Product building','제품 제작'],['partner','Partnerships','협업'],['seeding','Seeding','시딩'],['video','Content','콘텐츠'],['analytics','Analytics','성과 분석'],['testing','Product validation','제품 검증'],['event','Events','행사'],['growth','Growth','확대'],['planning','Planning','계획'],['documentation','Documentation','문서 작성'],['conversion','Conversion','구매 전환'],['campaign','Campaign','캠페인'],['experiment','Experiment','성장 실험']];
const statuses=[['planned','Planned','예정'],['active','In progress','진행 중'],['approval','Needs approval','승인 필요'],['waiting','Waiting for reply','응답 대기'],['done','Completed','완료']];
const palette:Record<string,string>={research:'#1685e5',monitoring:'#c89b17',building:'#1679ce',documentation:'#d14b68',partner:'#7954bc',seeding:'#d34c40',video:'#eab308',analytics:'#8056cf',testing:'#16a34a',event:'#c49016',growth:'#1679ce',planning:'#737373',conversion:'#ca6720',campaign:'#ea580c',experiment:'#8056cf'};
const outcomes:Record<string,[string,string]>=Object.fromEntries(initial.map(t=>[t.id,[t.en,t.ko]]));
const phaseGoals=[['Map funnel and establish baseline','퍼널 및 기준선 수립'],['Improve qualified acquisition','유효 유입 개선'],['Test trial-to-paid conversion','체험 및 유료 전환 실험'],['Stop or scale on evidence','근거 기반 중단 또는 확대']];
const phaseOf=(t:Task)=>t.phase??Math.min(2,Math.floor((t.start-1)/30));
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
const key='wing-growth-strategy-v1';
const roadmapDefaultStart='2027-01-11';
const roadmapStartKey='wing-growth-strategy-start-date';
const roadmapStartRevision='wing-growth-strategy-start-revision-2027-01-11';
const dayX=(d:number)=>(d-.5)/90*100;
type DragMode='start'|'end'|'move';
type Gesture={id:string;mode:DragMode;x:number;width:number;base:Task;before:Task[];latest:Task[];moved:boolean};
function adjust(t:Task,mode:DragMode,delta:number):Task{
 let start=t.start,end=t.end;
 if(mode==='start')start=clamp(start+delta,1,end);
 else if(mode==='end')end=clamp(end+delta,start,90);
 else{const shift=clamp(delta,1-start,90-end);start+=shift;end+=shift;}
 const shift=mode==='move'?start-t.start:0;
 return {...t,start,end,progressDay:t.progressDay===undefined?undefined:clamp(t.progressDay+shift,start,end),milestones:t.milestones?.map(m=>({...m,day:clamp(m.day+shift,start,end)}))};
}
export function StrategyAgent(){
 const {lang,canEdit,toast}=useApp();const ko=lang==='ko';const tr=(en:string,kr:string)=>ko?kr:en;
 const [tasks,setTasks]=useState<Task[]>(initial),[ready,setReady]=useState(false),[edit,setEdit]=useState<Task|null>(null),[isNew,setNew]=useState(false);
 const [hovered,setHovered]=useState<string|null>(null),[dragging,setDragging]=useState<string|null>(null),[drop,setDrop]=useState<string|null>(null),[previous,setPrevious]=useState<Task[]|null>(null),[confirmDelete,setConfirmDelete]=useState(false),[error,setError]=useState('');
 const [startDate,setStartDate]=useState(roadmapDefaultStart),[settings,setSettings]=useState(false);
 const [agents,setAgents]=useState<{task?:Task}|null>(null);const canvas=useRef<HTMLDivElement>(null);const gesture=useRef<Gesture|null>(null);const flowDrag=useRef<string|null>(null);
 useEffect(()=>{try{setTasks(readStoredStrategyTasks());if(!localStorage.getItem(roadmapStartRevision)){localStorage.setItem(roadmapStartKey,roadmapDefaultStart);localStorage.setItem(roadmapStartRevision,'1');}setStartDate(localStorage.getItem(roadmapStartKey)||roadmapDefaultStart);}catch{}setReady(true)},[]);
 const commit=(next:Task[],before=tasks,undo=true)=>{if(!canEdit||!ready)return false;try{localStorage.setItem(key,JSON.stringify(next));setTasks(next);if(undo)setPrevious(before);return true;}catch{setTasks(before);toast(tr('Unable to save changes.','변경 사항을 저장하지 못했습니다.'));return false;}};
 const title=(t:Task)=>ko?t.ko:t.en;
 const outcome=(t:Task)=>{const original=initial.find(x=>x.id===t.id);const pair=outcomes[t.id];return original&&pair&&t.en===original.en&&t.ko===original.ko?tr(pair[0],pair[1]):t.milestones?.length?tr(t.milestones.at(-1)!.en,t.milestones.at(-1)!.ko):''};
 const compactOutcomes=outcomes;
 const barOutcome=(t:Task)=>{const orig=initial.find(x=>x.id===t.id);const pair=compactOutcomes[t.id];return orig&&pair&&t.en===orig.en&&t.ko===orig.ko?tr(pair[0],pair[1]):outcome(t)||title(t)};
 const count=tasks.filter(t=>t.done).length;
 const overall=tasks.length>0&&count===tasks.length?'done':tasks.some(t=>!t.done&&t.status==='active')||count>0?'active':tasks.some(t=>!t.done&&(t.status==='approval'||t.status==='waiting'))?'waiting':'planned';
 const schedule=phases.flatMap((_,i)=>tasks.filter(t=>phaseOf(t)===i));
 const open=(t:Task)=>{setNew(false);setConfirmDelete(false);setError('');setEdit({...t})};
 const add=(p:number)=>{if(!canEdit)return;if(tasks.length>=30){toast(tr('Maximum 30 actions.','최대 30개 항목을 등록할 수 있습니다.'));return;}setNew(true);setConfirmDelete(false);setError('');setEdit({id:crypto.randomUUID(),en:'',ko:'',start:[1,8,8,1][p]??1,end:Math.min(90,([1,8,8,1][p]??1)+13),phase:p,done:false,kind:'research'})};
 const close=()=>{setEdit(null);setConfirmDelete(false);setError('')};
 const save=(e:FormEvent)=>{e.preventDefault();if(!edit||!canEdit)return;const name=title(edit).trim();if(!name||!Number.isInteger(edit.start)||!Number.isInteger(edit.end)||edit.start<1||edit.end>90||edit.start>edit.end||edit.progressDay!==undefined&&(!Number.isInteger(edit.progressDay)||edit.progressDay<edit.start||edit.progressDay>edit.end)){setError(tr('Enter a name and valid days between 1 and 90.','이름과 D1~D90 범위의 올바른 일정을 입력하세요.'));return;}const next={...edit,channels:taskChannels(edit),steps:edit.steps?.filter(x=>x.trim()).map(x=>x.trim()),stepsKo:edit.stepsKo?.filter(x=>x.trim()).map(x=>x.trim()),en:edit.en.trim()||name,ko:edit.ko.trim()||name,milestones:edit.milestones?.map(m=>({...m,day:clamp(m.day,edit.start,edit.end)}))};if(commit(isNew?[...tasks,next]:tasks.map(t=>t.id===next.id?next:t)))close();};
 const begin=(e:PointerEvent<HTMLButtonElement>,t:Task,mode:DragMode)=>{if(!canEdit||!ready||e.button!==0)return;e.stopPropagation();const width=canvas.current?.querySelector('.st-lane-track')?.getBoundingClientRect().width;if(!width)return;gesture.current={id:t.id,mode,x:e.clientX,width,base:t,before:tasks,latest:tasks,moved:false};e.currentTarget.setPointerCapture(e.pointerId)};
 const movePointer=(e:PointerEvent<HTMLButtonElement>)=>{const g=gesture.current;if(!g)return;const px=e.clientX-g.x;if(Math.abs(px)>=4)g.moved=true;if(!g.moved)return;e.preventDefault();setDragging(g.id);const next=adjust(g.base,g.mode,Math.round(px/g.width*90));g.latest=g.before.map(t=>t.id===g.id?next:t);setTasks(g.latest)};
 const endPointer=(e:PointerEvent<HTMLButtonElement>)=>{const g=gesture.current;if(!g)return;gesture.current=null;setDragging(null);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);if(g.moved){const changed=g.latest.find(t=>t.id===g.id);if(changed&&(changed.start!==g.base.start||changed.end!==g.base.end))commit(g.latest,g.before);else setTasks(g.before);}else if(g.mode==='move')open(g.base)};
 const cancelPointer=()=>{const g=gesture.current;if(g){gesture.current=null;setTasks(g.before);setDragging(null)}};
 const keyMove=(e:KeyboardEvent<HTMLButtonElement>,t:Task,mode:DragMode)=>{if(!canEdit)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();commit(tasks.map(x=>x.id===t.id?adjust(x,mode,e.key==='ArrowLeft'?-1:1):x));}else if((e.key==='Enter'||e.key===' ')&&mode==='move'){e.preventDefault();open(t)}};
 const pointerProps=(t:Task,mode:DragMode)=>({onPointerDown:(e:PointerEvent<HTMLButtonElement>)=>begin(e,t,mode),onPointerMove:movePointer,onPointerUp:endPointer,onPointerCancel:cancelPointer,onLostPointerCapture:cancelPointer,onKeyDown:(e:KeyboardEvent<HTMLButtonElement>)=>keyMove(e,t,mode)});
 const reorder=(id:string,p:number,target?:string)=>{if(!canEdit||id===target)return;const t=tasks.find(x=>x.id===id);if(!t)return;const next=tasks.filter(x=>x.id!==id);let index=target?next.findIndex(x=>x.id===target):-1;if(index<0){index=next.reduce((last,x,i)=>phaseOf(x)===p?i+1:last,-1);if(index<0)index=next.length;}next.splice(index,0,{...t,phase:p});commit(next);setDrop(null)};
 const statusOf=(t:Task)=>t.done?'done':t.status||'planned';
 const dayNow=startDate?Math.floor((Date.parse(new Date().toISOString().slice(0,10))-Date.parse(startDate))/86400000)+1:NaN;
 const marker=dayNow>=1&&dayNow<=90?dayNow:null;
 const links=schedule.flatMap((t,i)=>(t.dependsOn||[]).flatMap(id=>{const j=schedule.findIndex(x=>x.id===id);return j<0?[]:[{from:schedule[j],to:t,j,i,conflict:schedule[j].end>t.start}]}));
 const conflicts=new Set(links.filter(l=>l.conflict).map(l=>l.to.id));
 return <div className="strategy st-clean st-refined st-waterfall st-scheduler st-agent-lanes st-onepage">
 <header className="st-header"><h1>{tr('Plan','계획')}</h1><div className="st-header-actions"><button className="st-agent-launch" type="button" onClick={()=>setAgents({})}><Workflow size={14}/>{tr('Growth Agents','성장 에이전트')}</button><Link href="/market-research/search">{tr('Product Research','제품 리서치')}<ArrowRight size={14}/></Link></div></header>

 <div className="st-middle">
 <section className="st-panel st-timeline"><header><div className="st-roadmap-heading"><h2><i className={'st-roadmap-dot st-roadmap-'+overall}/>{tr('90-day growth roadmap','90일 성장 로드맵')}</h2>{overall!=='planned'&&<span className={'st-roadmap-state st-roadmap-'+overall}>{overall==='done'?tr('Complete','완료'):overall==='active'?tr('Active','진행중'):overall==='waiting'?tr('Waiting','대기'):tr('Planned','예정')}</span>}</div><div className="st-timeline-actions"><span className="st-inline-progress" aria-live="polite">{count}/{tasks.length} {tr('completed','완료')}</span>{canEdit&&<button className="st-roadmap-settings" aria-label={tr('Roadmap settings','일정 설정')} title={tr('Roadmap settings','일정 설정')} onClick={()=>setSettings(true)}><Settings2 size={16}/></button>}</div></header>
 <MarketingGantt tasks={tasks} startDate={startDate} lang={lang} canEdit={canEdit&&ready} title={title} barTitle={barOutcome} statusOf={statusOf} phaseOf={phaseOf} phaseLabels={phases.map(p=>tr(p[0],p[1]))} palette={palette} tools={Object.fromEntries(tasks.map(t=>[t.id,taskChannels(t)]))} serviceNames={serviceNames} markUrl={markUrl} hovered={hovered} onHover={setHovered} onOpen={open} onAdd={()=>add(0)} onSchedule={(id,start,end)=>{const task=tasks.find(t=>t.id===id);if(!task||!canEdit||!ready)return false;const shift=end-start===task.end-task.start?start-task.start:0;return commit(tasks.map(t=>t.id===id?{...t,start,end,progressDay:t.progressDay===undefined?undefined:clamp(t.progressDay+shift,start,end),milestones:t.milestones?.map(m=>({...m,day:clamp(m.day+shift,start,end)}))}:t));}}/>
 </section>
 <ExecutionFlow tasks={tasks} phases={phases} phaseOf={phaseOf} lang={lang} canEdit={canEdit&&ready} title={title} palette={palette} hovered={hovered} onHover={setHovered} onOpen={open} onAdd={add} onReorder={reorder} onToggle={t=>commit(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/>
 </div>
 {settings&&<Overlay title={tr('Roadmap settings','일정 설정')} close={()=>setSettings(false)} lang={lang}><div className="st-edit st-edit-final"><label>{tr('Start date','시작일')}<input aria-label={tr('Roadmap start date','로드맵 시작일')} type="date" value={startDate} onChange={e=>{try{if(e.target.value){localStorage.setItem(roadmapStartKey,e.target.value);setStartDate(e.target.value)}}catch{toast(tr('Unable to save date.','시작일을 저장하지 못했습니다.'))}}}/></label><div className="st-edit-actions"><button className="st-undo" disabled={!previous} onClick={()=>{if(previous&&commit(previous,tasks,false))setPrevious(null)}}><Undo2 size={14}/>{tr('Undo last change','최근 변경 취소')}</button><span className="st-action-spacer"/><button className="st-primary" onClick={()=>setSettings(false)}>{tr('Done','완료')}</button></div></div></Overlay>}
 {agents&&<Overlay title={tr('Growth Agents','성장 에이전트')} close={()=>setAgents(null)} lang={lang} wide><RoleAgents lang={lang} task={agents.task}/></Overlay>}
 {edit&&!agents&&<Overlay title={tr(isNew?'New task':'Task details',isNew?'새 작업':'작업 상세')} close={close} lang={lang} wide><TaskDetails onDraft={task=>setAgents({task})} edit={edit} setEdit={setEdit} title={title} lang={lang} canEdit={canEdit} isNew={isNew} startDate={startDate} statuses={statuses} categories={categories} statusOf={statusOf} error={error} onSave={save} onClose={close} onDelete={()=>{if(!confirmDelete){setConfirmDelete(true);return;}if(commit(tasks.filter(x=>x.id!==edit.id)))close()}} confirmDelete={confirmDelete}/></Overlay>}
 </div>
}
