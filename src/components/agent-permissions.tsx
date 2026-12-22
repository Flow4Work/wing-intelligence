'use client';
import {useEffect,useState} from 'react';
import {Sparkles,TriangleAlert,OctagonAlert,LockKeyhole} from 'lucide-react';
import {useApp} from './context';
type Mode='ask'|'risk'|'auto';
const storageKey='wing-agent-approval-preference-v1';
const actions=[
 {icon:'naver',en:'Read market data',ko:'시장 데이터 확인',risk:'safe'},
 {icon:'gmail',en:'Draft outreach emails',ko:'섭외 이메일 초안 작성',risk:'safe'},
 {icon:'analytics',en:'Analyze campaign results',ko:'캠페인 성과 분석',risk:'safe'},
 {icon:'gmail',en:'Send outreach emails',ko:'섭외 이메일 발송',risk:'risky'},
 {icon:'googleads',en:'Publish ad campaigns',ko:'광고 캠페인 게시',risk:'risky'},
 {icon:'naverads',en:'Spend ad budget',ko:'광고 예산 집행',risk:'locked'}
] as const;
export function AgentPermissions(){
 const {lang,canEdit,toast}=useApp();const ko=lang==='ko';const tr=(en:string,kr:string)=>ko?kr:en;
 const [mode,setMode]=useState<Mode>('risk');const [ready,setReady]=useState(false);
 useEffect(()=>{try{const saved=localStorage.getItem(storageKey);if(saved==='ask'||saved==='risk'||saved==='auto')setMode(saved)}catch{}setReady(true)},[]);
 const change=(next:Mode)=>{if(!canEdit||!ready)return;try{localStorage.setItem(storageKey,next);setMode(next)}catch{toast(tr('Unable to save preference.','설정을 저장하지 못했습니다.'))}};
 const autonomous=actions.filter(a=>a.risk!=='locked'&&(mode==='auto'||mode==='risk'&&a.risk==='safe'));
 const approval=actions.filter(a=>!autonomous.includes(a));
 const render=(a:typeof actions[number])=><div className="st-permission-row" key={a.en}><img src={'/brand/strategy/'+(a.icon==='naver'?'naverads':a.icon)+'.png'} alt="" width={20} height={20}/><span className="st-permission-name">{tr(a.en,a.ko)}</span>{a.risk==='risky'&&<span className="st-permission-risk"><TriangleAlert size={12}/>{tr('Risky','주의')}</span>}{a.risk==='locked'&&<><span className="st-permission-risk st-permission-locked"><OctagonAlert size={12}/>{tr('High impact','고위험')}</span><LockKeyhole className="st-permission-lock" size={15} aria-label={tr('Always requires approval','항상 승인 필요')}/></>}</div>;
 return <section className="st-panel st-permissions" aria-label={tr('Agent approval preferences','에이전트 승인 설정')}><div className="st-permission-head"><div className="st-permission-title"><Sparkles size={19} fill="#3478ef" strokeWidth={1.2}/><div><h2>{tr('Marketing agent','마케팅 에이전트')}</h2><p>{tr('Approval preferences','실행 승인 설정')}</p></div></div><div className="st-permission-tabs" role="group" aria-label={tr('Approval mode','승인 방식')}>{([['ask','Always ask','항상 승인'],['risk','If risky','위험 시 승인'],['auto','Full auto','자동 실행']] as const).map(([v,en,kr])=><button key={v} type="button" aria-pressed={mode===v} disabled={!canEdit||!ready} onClick={()=>change(v)}>{tr(en,kr)}</button>)}</div></div><div className="st-permission-body"><div className="st-permission-group"><h3>{tr('Runs on its own','자동 실행')} <span>{autonomous.length}</span></h3>{autonomous.length?autonomous.map(render):<p className="st-permission-empty">{tr('No autonomous actions','자동 실행 항목 없음')}</p>}</div><div className="st-permission-group"><h3>{tr('Asks you first','사전 승인')} <span>{approval.length}</span></h3>{approval.map(render)}</div></div></section>
}
