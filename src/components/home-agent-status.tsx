'use client';

import { useEffect, useId, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { ArrowUpRight, Bot, Database, Target, UserRound, X } from 'lucide-react';
import { Popover } from 'radix-ui';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import type { Entry } from '@/lib/types';
import { useApp } from './context';
import {
 buildMessages, participants, services, validTime,
 type Agent, type FlowMessage, type FlowState, type Generation, type Lane,
 type Localized, type ProposalRecord, type ScoutingStatus, type Service,
} from './home-agent-flow-data';
import shared from './home-dashboard.module.css';
import styles from './home-agent-status.module.css';

const zone = 'Asia/Seoul';
const states: Record<FlowState, Localized> = {
 planned: ['On demand', '요청 시 실행'],
 running: ['Running', '실행 중'],
 finished: ['Finished', '작업 완료'],
 partial: ['Incomplete', '일부 작업 미완료'],
 stopped: ['Stopped', '중단됨'],
 review: ['Awaiting review', '담당자 검토 대기'],
 reviewed: ['Reviewed', '검토 완료'],
};
const visibleLane = (id: Lane): Lane => id === 'workspace' || id === 'coordinator' || id === 'sources' || id === 'models' ? id : 'coordinator';
const shortLabels: Record<string, string> = {
 'Read saved search trends': 'Check search trends',
 'Collect online mentions': 'Collect mentions',
 'Market intelligence ready': 'Return market findings',
 'Market refresh recorded': 'Return market findings',
 'Find startup founders and funnel opportunities': 'Find funnel signals',
 'Classify & rank opportunities': 'Rank opportunities',
 'Funnel evidence recorded': 'Return saved profiles',
 'Opportunity ranking ready': 'Return ranked funnel opportunities',
 'Read workspace insights': 'Prepare campaign options',
 'A/B proposals generated': 'Return A/B proposals',
 'Ready for your review': 'Review A/B options',
 'Proposal reviewed': 'Decision recorded',
 'Review market & funnel insights': 'Review market & funnel data',
 'Propose campaign strategy': 'Present campaign options',
};
const axisLabels: Record<Lane, Localized> = { workspace: ['You','나'], coordinator: ['AI Agent','AI 에이전트'], research: ['Research','시장 조사'], creator: ['Funnel','퍼널'], marketing: ['Marketing','마케팅'], sources: ['Data Sources','데이터 소스'], models: ['Strategy','전략'] };
type Translate = (value: Localized) => string;
type WorkspaceFlow = { runs: Entry[]; researchStartedAt?: string };
type ReviewFlow = { reviews: ProposalRecord[]; generation?: Generation };
type Connection = { id: string; configured: boolean };

function useFlow(isOwner: boolean) {
 const [workspace, setWorkspace] = useState<WorkspaceFlow>();
 const [scouting, setScouting] = useState<ScoutingStatus>();
 const [marketing, setMarketing] = useState<ReviewFlow>();
 const [connections, setConnections] = useState<Connection[]>([]);
 useEffect(() => {
  // Ignore stale results without aborting instrumented Next.js fetches.
  let active = true;
  let timer: number | undefined;
  async function read<T>(url: string, accept: (data: T) => void, onUnavailable?: () => void) {
   try {
    const response = await fetch(url, { cache: 'no-store' });
    if (response.ok) {
     const data: T = await response.json();
     if (active) accept(data);
     return;
    }
   } catch {
    // Keep saved records available if polling briefly fails.
   }
   if (active) onUnavailable?.();
  }
  async function poll() {
   if (!active) return;
   await Promise.all([
    read('/api/workspace?view=agent-flow', setWorkspace, () => setWorkspace(current => current?.researchStartedAt ? { runs: current.runs } : current)),
    Promise.resolve().then(() => setScouting(undefined)),
    read('/api/leo-review?view=agent-flow', setMarketing, () => setMarketing(current => current?.generation ? { reviews: current.reviews } : current)),
   ]);
   if (active) timer = window.setTimeout(poll, 3000);
  }
  void poll();
  if (isOwner) void read<{ connections: Connection[] }>('/api/integrations', data => setConnections(data.connections));
  return () => {
   active = false;
   if (timer !== undefined) window.clearTimeout(timer);
  };
 }, [isOwner]);
 return { workspace, scouting, marketing, connections: isOwner ? connections : [] };
}

function ParticipantIcon({ lane }: { lane: Lane }) {
 if (lane === 'workspace') return <UserRound size={14} />;
 if (lane === 'coordinator') return <Bot size={14} />;
 if (lane === 'sources') return <Database size={14} />;
 if (lane === 'models') return <Target size={14} />;
 const cells = { research: [0, 1, 2, 3, 4, 6, 7, 8], creator: [1, 3, 4, 5, 6, 8], marketing: [0, 2, 3, 4, 5, 7, 8] }[lane];
 return <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
  {cells.map((n, i) => <rect key={n} x={3 + (n % 3) * 6.5} y={3 + Math.floor(n / 3) * 6.5} width="4.5" height="4.5" rx=".8" fill="currentColor" opacity={i % 3 === 1 ? 0.58 : 1} />)}
 </svg>;
}

function ServiceMarks({ ids }: { ids: Service[] }) {
 return <span className={styles.marks} aria-hidden="true">
  {ids.map(id => {
   const { logo } = services[id];
   return <span className={styles.mark} key={id}>
    {logo ? <img src={logo} alt="" width="16" height="16" /> : <Database size={12} />}
   </span>;
  })}
 </span>;
}

const creatorPlatforms = [
 ['YouTube','/brand/strategy/youtube.png'], ['Instagram','/brand/strategy/instagram.png'],
 ['TikTok','/brand/strategy/tiktok.png'], ['NAVER Blog / Clip','/brand/strategy/naver.png'],
 ['Threads','/brand/threads.ico'], ['X',''], ['LinkedIn',''],
] as const;
function PlatformMarks() {
 return <span className={styles.marks} title="Supported discovery platforms (not a completed collection)">
  {creatorPlatforms.map(([name,logo]) => <span key={name} className={styles.mark} title={name}>{logo ? <img src={logo} alt={name} width="16" height="16" /> : <span className={styles.platformText} data-platform={name}>{name === 'LinkedIn' ? 'in' : '𝕏'}</span>}</span>)}
 </span>;
}
function Detail({ trigger, title, description, facts, href, linkLabel, tr, route, status, decision }: {
 trigger: ReactElement; title: string; description?: string; route?: [Lane, Lane]; status?: string;
 facts?: [string, ReactNode][]; href?: string; linkLabel?: string; tr: Translate; decision?: ReactNode;
}) {
 const titleId = useId();
 return <Popover.Root>
  <Popover.Trigger asChild>{trigger}</Popover.Trigger>
  <Popover.Portal>
   <Popover.Content className={styles.popover} side="bottom" align="center" sideOffset={7} collisionPadding={12} aria-labelledby={titleId} data-agent-flow-popover="">
    <div className={styles.popHead}>
     {route ? <div className={styles.popRoute} id={titleId}>{route.map((lane, i) => <span key={i} data-lane={lane}>{i === 1 && <span className={styles.routeArrow}>→</span>}<ParticipantIcon lane={lane} />{tr(axisLabels[lane])}</span>)}</div> : <strong id={titleId}>{title}</strong>}
     <Popover.Close className={styles.close} aria-label={tr(['Close details', '상세 닫기'])}><X size={15} /></Popover.Close>
    </div>
    {route && <div className={styles.popMessage} data-lane={route[0]}>{title}</div>}
    {status && <span className={styles.popStatus}>{status}</span>}
    {description && <p className={styles.description}>{description}</p>}
    {!!facts?.length && <dl className={styles.facts}>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    {decision}
    {href && <Popover.Close asChild><Link href={href} className={styles.detailLink}>{linkLabel ?? tr(['Open results', '결과 열기'])}<ArrowUpRight size={13} /></Link></Popover.Close>}
   </Popover.Content>
  </Popover.Portal>
 </Popover.Root>;
}

type DecisionRecord = ProposalRecord & { topic?:string; a: {en:string;ko:string;whyEn:string;whyKo:string}; b: {en:string;ko:string;whyEn:string;whyKo:string}; reason?:string };
function ReviewDecision({id, topic, ko, owner}: {id?:string;topic?:'message'|'creator'|'pricing'|'channel';ko:boolean;owner:boolean}) {
 const [record,setRecord] = useState<DecisionRecord>();
 const [loaded,setLoaded] = useState(false);
 const [choice,setChoice] = useState('');
 const [reason,setReason] = useState('');
 const [busy,setBusy] = useState(false);
 const [error,setError] = useState('');
 const t = (en:string,kr:string) => ko ? kr : en;
 useEffect(() => {
  const abort = new AbortController();
  fetch('/api/leo-review',{cache:'no-store',signal:abort.signal}).then(async r => {
   if(!r.ok) throw Error('load');
   const j = await r.json();
   const found = id ? j.reviews.find((v:DecisionRecord) => v.id === id) : j.reviews.find((v:DecisionRecord) => v.topic === topic && !v.choice) || j.reviews.find((v:DecisionRecord) => v.topic === topic);
   if(id && !found) throw Error('missing');
   if(!abort.signal.aborted) {setRecord(found);setLoaded(true);}
  }).catch(() => {if(!abort.signal.aborted) setError('load');});
  return () => abort.abort();
 },[id,topic]);
 async function generate() {
  if(!owner || !topic || busy) return;
  setBusy(true);setError('');
  try {
   const r=await fetch('/api/leo-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'generate',topic})});
   if(!r.ok) throw Error('generate');
   const j=await r.json();
   const found=j.reviews.find((v:DecisionRecord)=>v.topic===topic&&!v.choice);
   if(!found) throw Error('generate');
   setRecord(found);setChoice('');setReason('');
  } catch {setError('generate');} finally {setBusy(false);}
 }
 async function save() {
  if(!owner || !choice || !reason.trim() || busy || record?.choice) return;
  setBusy(true); setError('');
  try {
   const r = await fetch('/api/leo-review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'choose',id:record?.id,choice,reason:reason.trim()})});
   if(!r.ok) throw Error('save');
   const j = await r.json();
   const found = j.reviews.find((v:DecisionRecord) => v.id === record?.id);
   if(!found?.choice) throw Error('save');
   setRecord(found);
  } catch {setError('save');} finally {setBusy(false);}
 }
 return <div className={styles.decisionPanel}>
  {error && <p role="alert">{t('Could not load or save the decision. Reopen to retry.','판단을 불러오거나 저장하지 못했습니다. 다시 열어 주세요.')}</p>}
  {!record && !loaded && !error && <p>{t('Loading options…','대안을 불러오는 중…')}</p>}
  {!record && loaded && owner && topic && <button type="button" className={styles.saveDecision} disabled={busy} onClick={()=>void generate()}>{busy ? t('Preparing options…','대안 준비 중…') : t('Prepare A/B options','A/B 대안 요청')}</button>}
  {record && <>
   {(['A','B'] as const).map(key => { const option = key === 'A' ? record.a : record.b; return <button key={key} type="button" className={styles.decisionOption} aria-pressed={(record.choice || choice) === key} disabled={!owner || !!record.choice || busy} onClick={() => setChoice(key)}><strong>{key}. {ko ? option.ko : option.en}</strong><span>{ko ? option.whyKo : option.whyEn}</span></button>; })}
   {record.choice ? <p>{t('Saved decision','저장된 판단')}: {record.choice}{record.reason ? ' — '+record.reason : ''}</p> : owner && <>
    <button type="button" className={styles.decisionOption} aria-pressed={choice === 'Neither'} disabled={busy} onClick={() => setChoice('Neither')}>{t('Neither works','둘 다 부적합')}</button>
    <textarea aria-label={t('Decision reason','판단 이유')} placeholder={t('Reason for your decision','판단 이유')} value={reason} maxLength={1000} onChange={e => setReason(e.target.value)} disabled={busy}/>
    <button type="button" className={styles.saveDecision} disabled={busy || !choice || !reason.trim()} onClick={() => void save()}>{busy ? t('Saving…','저장 중…') : t('Save decision','판단 저장')}</button>
   </>}
  </>}
 </div>;
}

function Connector({ message, position }: { message: FlowMessage; position: (lane: Lane) => number }) {
 const marker = useId();
 const start = position(message.from);
 const end = position(message.to);
 const ends = { x1: start + '%', x2: end + '%', y1: 12, y2: 12 };
 const loop = message.from === message.to;
 const loopPath = 'M3 2H21Q26 2 26 7V10Q26 15 21 15H3';
 const arrow = 'url(#' + marker + ')';
 return <svg className={styles.connector} aria-hidden="true" data-reply={message.reply || undefined} data-planned={message.state === 'planned' || undefined}>
  <defs><marker id={marker} viewBox="0 0 7 8" refX="6" refY="4" markerWidth="7" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
   <path className={styles.arrow} d="M1 1L6 4L1 7" />
  </marker></defs>
  {loop ? <svg x={start + '%'} y="10" width="30" height="18" className={styles.loop}>
   <path className={styles.stroke} d={loopPath} markerEnd={arrow} />
   {message.state === 'running' && <path className={styles.motion} d={loopPath} pathLength={1} />}
  </svg> : <>
   <circle cx={start + '%'} cy="12" r="2" fill="currentColor" /><line className={styles.stroke} {...ends} markerEnd={arrow} />
   <line className={styles.flowPulse} {...ends} pathLength={1} />
   {message.state === 'running' && <line className={styles.motion} {...ends} pathLength={1} />}
  </>}
 </svg>;
}

function getSources(message: FlowMessage) {
 return message.sources || message.services?.filter(id => !['glm', 'openrouter', 'groq', 'cerebras', 'database'].includes(id)).map(id => services[id].name) || [];
}


export function HomeAgentStatus() {
 const { lang, data, records } = useApp();
 const ko = lang === 'ko';
 const tr: Translate = value => value[ko ? 1 : 0];
 const locale = ko ? 'ko-KR' : 'en-US';
 const dateText = new Intl.DateTimeFormat(locale, { timeZone: zone, month: 'short', day: 'numeric' });
 const detailTime = new Intl.DateTimeFormat(locale, { timeZone: zone, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
 const { workspace, scouting, marketing, connections } = useFlow(data.actor.role === 'Owner');
 const seedRuns = records.filter(r => r.kind === 'agentRun').sort((a, b) => b.updated.localeCompare(a.updated));
 const original = buildMessages(workspace?.runs ?? seedRuns, scouting, marketing?.reviews, marketing?.generation, workspace?.researchStartedAt);
 type PhaseRow = FlowMessage & { action?: 'review'|'confirm'; description?: Localized; platformMarks?: boolean };
 type Phase = { id:string; title:Localized; outcome:Localized; agent:Agent; rows:PhaseRow[] };
 const planned = (id:string,agent:Agent,from:Lane,to:Lane,label:Localized,description:Localized,href?:string):PhaseRow => ({id,agent,from,to,label,description,href,state:'planned'});
 const groups: Phase[] = (['research','creator','marketing'] as const).map(agent => {
  const raw = original.filter(m=>m.agent===agent);
  const status = (items:FlowMessage[]):FlowState => items.some(m=>m.state==='running') ? 'running' : items.some(m=>m.state==='partial'||m.state==='stopped') ? 'partial' : items.some(m=>m.state==='finished'||m.state==='review'||m.state==='reviewed') ? 'finished' : 'planned';
  const combine = (id:string,label:Localized,items:FlowMessage[],extra:Partial<FlowMessage>={}):FlowMessage => ({
   id,agent,from:agent,to:'coordinator',label,state:status(items),
   services:[...new Set(items.flatMap(m=>m.services||[]))].filter(x=>x!=='database'),
   sources:[...new Set(items.flatMap(getSources))],
   result:items.length ? [items.map(m=>m.label[0]+(m.result?' — '+m.result[0]:'')).join('; '),items.map(m=>m.label[1]+(m.result?' — '+m.result[1]:'')).join('; ')] : undefined,
   ...extra,
  });
  const review=raw.find(m=>m.state==='review'||m.state==='reviewed');
  const href=agent==='research'?'/market-research':agent==='creator'?'/reviews':participants.marketing.href;
  const reviewLabel:Localized=agent==='research'?['Choose focus','시장 방향 결정']:agent==='creator'?['Choose test','실험 선정']:['Choose A/B','A/B 전략 판단'];
  const models: Service[]=['glm','openrouter','groq','cerebras'];
  const evidence=raw.filter(m=>m.services?.some(id=>!models.includes(id)&&id!=='database')||getSources(m).length);
  const analysis=raw.filter(m=>m.reply||m.model||/rank|classif|proposal|findings|intelligence/i.test(m.label[0]));
  const sourceMessage=(id:string,label:Localized):FlowMessage=>combine(id,label,evidence,{from:'sources',to:'coordinator',href,services:[...new Set(evidence.flatMap(m=>m.services||[]))].filter(id=>!models.includes(id)&&id!=='database')});
  const analysisMessage=(id:string,label:Localized):FlowMessage=>combine(id,label,analysis,{from:'models',to:'coordinator',href,model:analysis.find(m=>m.model)?.model,services:[...new Set(analysis.flatMap(m=>m.services||[]))].filter(id=>models.includes(id))});
  const isResearch=agent==='research', isCreator=agent==='creator';
  const reviewState=review?.state==='reviewed'?'reviewed':review?.state==='review'?'review':'planned';
  const target=agent==='research'?'message':'channel';
  const saved=marketing?.reviews.find(r=>r.topic===target&&r.choice);
  const rows:PhaseRow[]=[];
  if(isResearch||isCreator){
   rows.push(planned(agent+'-request',agent,'coordinator','sources',isResearch?['Fetch data','데이터 요청']:['Find signals','수요 신호'],isResearch?['Request global search trends and online mentions from available sources.','연결된 소스에서 미국·유럽 검색 추이와 온라인 언급을 요청합니다.']:['Request funnel signals and content metadata from supported platforms.','지원 플랫폼에서 크리에이터 프로필과 콘텐츠 정보를 요청합니다.'],href));
   rows.push({...sourceMessage(agent+'-input',isResearch?['Market data','시장 데이터']:['Funnel signals','퍼널 신호']),platformMarks:false,description:isResearch?['Return collected search and mention records.','수집된 검색 및 언급 데이터를 전달합니다.']:['Read public product audit, review reports and proposed PostHog events. Internal analytics are not connected.','공개 제품 점검, 리뷰 주장 및 PostHog 이벤트 설계를 검토합니다. 내부 분석 데이터는 미연결입니다.']});
  }
  rows.push({...analysisMessage(agent+'-analysis',isResearch?['Market insights','시장 인사이트']:isCreator?['Rank friction','이탈 원인 평가']:['Funnel experiments','퍼널 실험']),description:isResearch?['Interpret market signals and identify positioning opportunities.','시장 신호와 포지셔닝 기회를 분석합니다.']:isCreator?['Prioritize eligibility, signup and billing friction by evidence and user impact.','자격 조건, 가입 및 결제 이탈을 근거와 사용자 영향으로 평가합니다.']:['Design a compliant A/B test with cohort denominators and refund, dispute and retention guardrails.','코호트 분모 및 환불·분쟁·유지율 가드레일을 갖춘 실험을 설계합니다.']});
  rows.push({...planned(agent+'-review',agent,'coordinator','workspace',isResearch?['Review focus','시장 방향 검토']:isCreator?['Review signals','신호 검토']:['Review A/B & KPIs','A/B 및 KPI 검토'],isResearch?['Review the evidence and proposed market positioning.','시장 근거와 포지셔닝 제안을 검토합니다.']:isCreator?['Review ranked funnel opportunities before selecting outreach candidates.','섭외 대상을 선택하기 전에 평가된 후보를 검토합니다.']:['Review both campaign options and their rationale.','두 캠페인 대안과 근거를 검토합니다.'],href),state:agent==='marketing'&&reviewState==='review'?'review':'planned',action:'review'});
  rows.push({...planned(agent+'-confirm',agent,'workspace','coordinator',isResearch?['Set focus','방향 확정']:isCreator?['Choose test','실험 선정']:['Scale or stop','확대 또는 중단'],isResearch?['Record your positioning choice before proceeding.','다음 단계에 앞서 시장 방향을 결정합니다.']:isCreator?['Select a funnel experiment with a baseline, hypothesis, KPI and stop criterion.','기준선, 가설, KPI 및 중단 기준이 있는 퍼널 실험을 선정합니다.']:['Record the chosen campaign strategy before execution. Approval is not an automatic campaign launch.','실행 전 캠페인 전략을 확정합니다. 승인이 자동 캠페인 실행을 의미하지 않습니다.'],href),state:isResearch&&saved||agent==='marketing'&&reviewState==='reviewed'?'reviewed':'planned',action:'confirm',result:agent==='marketing'?review?.result:undefined});
  if(agent==='marketing')rows.push(planned('campaign-execution',agent,'coordinator','workspace',['Launch plan','실행 계획'],['Use the approved strategy to carry out the campaign plan; execution is not marked complete until recorded.','승인된 전략에 따라 캠페인을 실행하며 기록 없이는 완료로 표시하지 않습니다.'],href));
  return {id:agent,agent,title:isResearch?['02 Research','02 시장 조사']:isCreator?['03 Product audit','03 제품 점검']:['04 Growth Plan','04 성장 계획'],outcome:isResearch?['Market focus','공략 방향']:isCreator?['Funnel friction','퍼널 이탈']:['Measure & decide','측정 및 판단'],rows};
 });
 const phases:Phase[]=[
  {id:'brief',agent:'research',title:['01 Brief','01 요청'],outcome:['Execution plan','실행 계획'],rows:[
   planned('brief-goal','research','workspace','coordinator',['Set goal','목표 설정'],['Define the first-visit to paid-subscription objective, cohorts and trust guardrails.','첫 방문부터 유료 구독까지의 목표, 코호트 및 신뢰 가드레일을 정의합니다.']),
   planned('brief-plan','research','coordinator','workspace',['Work plan','작업 계획'],['Present the research, funnel and campaign work plan for review.','시장 조사, 퍼널 분석, 캠페인 작업 계획을 제안합니다.'])
  ]},
  ...groups,
  {id:'performance',agent:'marketing',title:['05 Performance','05 성과 분석'],outcome:['Next actions','개선 방향'],rows:[
   planned('performance-request','marketing','coordinator','sources',['Fetch KPIs','성과 요청'],['Request campaign performance records after launch. This is a planned workflow, not a connected live reporting feed.','캠페인 실행 후 성과 기록을 요청합니다. 실시간 연동이 확인된 상태는 아닙니다.']),
   planned('performance-data','marketing','sources','coordinator',['KPI results','성과 데이터'],['Collect available reach, engagement and conversion records after launch.','실행 후 이용 가능한 도달, 참여, 전환 기록을 수집합니다.']),
   planned('performance-analysis','marketing','models','coordinator',['Improve plan','개선안 도출'],['Compare measured outcomes against campaign objectives and propose adjustments.','측정한 결과를 캠페인 목표와 비교해 개선안을 제시합니다.']),
   planned('performance-review','marketing','coordinator','workspace',['Review KPIs','성과 검토'],['Review the results and decide whether to scale, adjust or stop.','성과를 검토하고 확대, 조정 또는 중단 여부를 판단합니다.']),
   planned('performance-confirm','marketing','workspace','coordinator',['Set next step','다음 액션'],['Confirm the next campaign action. No action is automatically executed.','다음 캠페인 액션을 확정합니다. 자동 실행되지 않습니다.'])
  ]}
 ];
 const compactPhases = phases.filter(phase => phase.id !== 'performance').map(phase => ({
  ...phase,
  rows: phase.rows.filter(message =>
    !['brief-plan','research-request','creator-request','research-review','creator-review','campaign-execution'].includes(message.id)
  ).map(message => message.id === 'marketing-confirm' ? {
    ...message,
    description: ['Review and approve the A/B strategy, then execute the plan and review KPIs before deciding the next action. Approval does not automatically launch a campaign.', 'A/B 전략을 검토하고 승인한 뒤 캠페인을 실행하고, KPI를 검토해 다음 액션을 결정합니다. 승인이 자동 실행을 의미하지는 않습니다.'] as Localized
  } : message.id === 'creator-input' ? { ...message, label: ['Product & reviews','제품 및 리뷰'] as Localized } : message)
 }));
 const messages=compactPhases.flatMap(g=>g.rows);
 const shown: Lane[] = ['workspace','coordinator','sources','models'];
 const laneWidths = [14, 42, 14, 30];
 const position=(id:Lane)=>{ const index=shown.indexOf(visibleLane(id)); return laneWidths.slice(0,index).reduce((sum,width)=>sum+width,0)+laneWidths[index]/2; };

 const linkNames: Record<Lane, Localized> = {
  workspace: ['Open Overview', '개요 열기'], coordinator: ['Open Overview', '개요 열기'], research: ['Open Market Research', '시장 조사 열기'],
  creator: ['Open Keyword Research', '키워드 조사 열기'], marketing: ['Open Marketing Strategy', '마케팅 전략 열기'],
  sources: ['Open Settings', '설정 열기'], models: ['Open Settings', '설정 열기'],
 };
 function factsFor(message: FlowMessage): [string, ReactNode][] {
  const sources = getSources(message);
  return [
   [tr(['Status', '상태']), tr(states[message.state])],
   ...(message.state === 'planned' ? [] : validTime(message.at) ? [[tr(['Date & time', '날짜 및 시간']), detailTime.format(new Date(message.at!))] as [string, string]] : validTime(message.groupAt) ? [[tr(['Run date', '실행 날짜']), dateText.format(new Date(message.groupAt!))] as [string, string]] : []),
   ...(message.agent === 'creator' && /Find US\/EU game creators|Find funnel signals|Find Instagram creators/.test(message.label[0]) ? [[tr(['Supported platforms','지원 플랫폼']), creatorPlatforms.map(([name]) => name).join(', ')] as [string,string]] : []),
   ...(sources.length ? [[tr(message.state === 'planned' ? ['Workflow sources','수집 경로'] : ['Data sources','데이터 소스']), sources.join(', ')] as [string, string]] : []),
   ...(message.model ? [[tr(['AI model', 'AI 모델']), message.model] as [string, string]] : []),
   ...(message.result && tr(message.result) ? [[tr(['Result', '결과']), tr(message.result)] as [string, string]] : []),
  ];
 }
 function participantFacts(lane: Lane): [string, ReactNode][] {
  const related = messages.filter(message => lane === visibleLane(message.from) || lane === visibleLane(message.to));
  const latest = related.find(message => message.state === 'running') || related.at(-1);
  if (lane !== 'sources' && lane !== 'models') return latest && lane !== 'workspace' ? factsFor(latest) : [];
  const isService = (id: string): id is Service => Object.hasOwn(services, id) && id !== 'database';
  const modelIds: string[] = ['glm','openrouter','groq','cerebras'];
  const configured = connections.filter(c => c.configured && isService(c.id) && (lane === 'models' ? modelIds.includes(c.id) : !modelIds.includes(c.id))).map(c => services[c.id as Service].name);
  const used = [...new Set(related.flatMap(message => lane==='models' ? (message.model ? [message.model] : []) : getSources(message)))];
  const facts: [string, ReactNode][] = [];
  if (used.length) facts.push([tr(lane === 'models' ? ['Models used', '사용 모델'] : ['Sources used', '사용 소스']), used.join(', ')]);
  if (configured.length) facts.push([tr(['Configured services', '설정된 서비스']), configured.join(', ')]);
  return facts;
 }
 return <Card className={shared.card+' '+styles.card} data-home-agent-status="" lang={lang}>
  <header className={shared.head}><h2>{tr(['Agent flow','에이전트 플로우'])}</h2></header>
  <div className={styles.sequence} data-inbound-flow="" data-complete-flow="" style={{'--tracks':laneWidths.map(width=>width+'%').join(' ')} as CSSProperties}>
   <div className={styles.axes}>
    {shown.map(lane=><Detail key={lane} tr={tr} title={tr(axisLabels[lane])} facts={participantFacts(lane)} description={lane==='models'?tr(['Turns market and funnel evidence into prioritized opportunities, conversion opportunities and campaign options for your decision.','시장 및 크리에이터 근거를 우선순위, 후보 추천, 캠페인 대안으로 정리해 사용자의 판단을 지원합니다.']):tr(participants[lane].work)} trigger={<button className={styles.axis} type="button" data-lane={lane}><ParticipantIcon lane={lane}/><span>{tr(axisLabels[lane])}</span></button>}/>)}
   </div>
   <div className={styles.events}>
    <div className={styles.lifelines} aria-hidden="true">{shown.map(lane=><i key={lane} data-lane={lane}/>)}</div>
    <ol className={styles.list} data-phase-list="">
     {compactPhases.flatMap((phase,gi)=>phase.rows.map((message,mi)=>{
      const human=message.action==='review'||message.action==='confirm';
      const label=tr(message.label);
      const savedReview=marketing?.reviews.find(r=>r.choice&&r.topic===(phase.id==='research'?'message':'channel'));
      const decision=message.action==='confirm'&&phase.id==='research'?<ReviewDecision topic="message" ko={ko} owner={data.actor.role==='Owner'}/>:message.action==='confirm'&&phase.id==='marketing'?<ReviewDecision id={savedReview?.id} topic="channel" ko={ko} owner={data.actor.role==='Owner'}/>:undefined;
      const isIntro=message.id==='brief-goal';
      return <li key={message.id} className={styles.row} data-phase={phase.id} data-phase-start={mi===0||undefined} data-phase-end={mi===phase.rows.length-1||undefined} data-flow-intro={isIntro||undefined} data-lane={phase.agent} data-status={message.state} data-human-review={human||undefined} data-direction={position(message.from)>position(message.to)?'left':'right'} style={{'--reveal-delay':Math.min((gi*3+mi)*65,1100)+'ms'} as CSSProperties}>
       {mi===0&&<span className={styles.date} data-phase-label=""><strong>{tr(phase.title)}</strong><span>{tr(phase.outcome)}</span></span>}
       <div className={styles.track}>
        <Connector message={message} position={position}/>
        <div className={styles.anchor} style={{'--message-center':((position(message.from)+position(message.to))/2)+'%', '--message-span':Math.abs(position(message.from)-position(message.to))+'%'} as CSSProperties}>
         <Detail tr={tr} title={label} route={[message.from,message.to]} description={message.description?tr(message.description):undefined} status={tr(states[message.state])} facts={factsFor(message).filter(([key])=>key!==tr(['Status','상태']))} href={message.href} linkLabel={tr(phase.id==='creator'?['Open Reviews','리뷰 열기']:['Open results','결과 열기'])} decision={decision}
          trigger={<button className={styles.message} type="button" aria-label={tr(axisLabels[message.from])+' → '+tr(axisLabels[message.to])+' · '+label}>
           {message.platformMarks?<PlatformMarks/>:!!message.services?.length?<ServiceMarks ids={message.services.slice(0,message.from==='sources'?3:4)}/>:null}<span className={styles.messageText}>{label}</span>
          </button>}/>
        </div>
       </div>
      </li>;
     }))}
    </ol>
   </div>
  </div>
 </Card>;
}
