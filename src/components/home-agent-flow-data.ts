import type { Entry } from '@/lib/types';

export const lanes = ['workspace', 'coordinator', 'research', 'creator', 'marketing', 'sources', 'models'] as const;
export type Lane = typeof lanes[number];
export type Agent = 'research' | 'creator' | 'marketing';
export type Localized = readonly [string, string];
export type FlowState = 'planned' | 'running' | 'finished' | 'partial' | 'stopped' | 'review' | 'reviewed';

export const participants = {
 workspace: { label: ['You', '나'], work: ['Request work, view results and approve proposals.', '작업을 요청하고 결과를 확인하며 제안을 승인합니다.'], href: '/' },
 coordinator: { label: ['Agent', '에이전트'], work: ['Coordinates demand discovery, product opportunities, launch plans and human decisions.', '시장 조사, 퍼널 분석, 마케팅 제안을 연결하고 담당자에게 결과를 전달합니다.'], href: '/' },
 research: { label: ['Trend Research', '트렌드 조사'], work: ['Collects brand mentions, eligibility and partner offers; distinguishes verified sources.', '검증된 브랜드 언급, 자격 조건, 파트너 혜택을 수집합니다.'], href: '/market-research/keywords' },
 creator: { label: ['Funnel Signals', '퍼널 신호'], work: ['Reads product audits, review evidence and authorized PostHog cohort data.', '제품 점검, 고객 리뷰, 승인된 PostHog 코호트 데이터를 검토합니다.'], href: '/market-research/keywords' },
 marketing: { label: ['Growth Plan Review', '성장 계획 검토'], work: ['Connects product issues, market and review signals to experiments and success/stop gates.', '제품 문제, 시장 및 리뷰 근거를 실험과 성공·중단 기준에 연결합니다.'], href: '/plan' },
 sources: { label: ['Data Sources', '데이터 소스'], work: ['Provides search, platform and original-page data.', '검색, 플랫폼 및 원문 데이터를 제공합니다.'], href: '/settings' },
 models: { label: ['AI Models', 'AI 모델'], work: ['Drafts product-led growth options and supports human planning decisions.', '성장 실행 계획과 담당자의 판단을 지원할 제안을 생성합니다.'], href: '/settings' },
} as const;

export const services = {
 naver: { name: 'NAVER', logo: '/brand/strategy/naver.png' },
 ads: { name: 'NAVER Search Ads', logo: '/brand/strategy/naverads.png' },
 youtube: { name: 'YouTube Data API', logo: '/brand/strategy/youtube.png' },
 instagram: { name: 'Instagram', logo: '/brand/strategy/instagram.png' },
 serper: { name: 'Serper', logo: '/brand/agent-flow/serper.png' },
 tavily: { name: 'Tavily', logo: '/brand/agent-flow/tavily.svg' },
 exa: { name: 'Exa', logo: '/brand/agent-flow/exa.svg' },
 jina: { name: 'Jina Reader', logo: '/brand/agent-flow/jina.svg' },
 firecrawl: { name: 'Firecrawl', logo: '/brand/agent-flow/firecrawl.svg' },
 glm: { name: 'GLM', logo: '/brand/agent-flow/zai.svg' },
 openrouter: { name: 'OpenRouter', logo: '/brand/agent-flow/openrouter.svg' },
 groq: { name: 'Groq', logo: '/brand/agent-flow/groq.svg' },
 cerebras: { name: 'Cerebras', logo: '/brand/agent-flow/cerebras.svg' },
 database: { name: 'Workspace', logo: null },
} satisfies Record<string, { name: string; logo: string | null }>;

export type Service = keyof typeof services;
export type FlowMessage = {
 id: string;
 agent: Agent;
 from: Lane;
 to: Lane;
 label: Localized;
 state: FlowState;
 at?: string;
 groupAt?: string;
 reply?: boolean;
 services?: Service[];
 sources?: string[];
 model?: string;
 result?: Localized;
 href?: string;
};

export type ScoutingStatus = { status: string; stage: string; startedAt?: string; stageStartedAt?: string };
export type ProposalRecord = {
 id: string; created: string; decided?: string; model: string; choice: string; topic?: string;
 questionEn: string; questionKo: string;
};
export type Generation = { startedAt: string; model?: string };
type ResearchResult = Record<string, { state: string; detail?: string; count?: number }>;
type ScoutingStep = { stage: string; at: string; count?: number };

const steps: Record<string, { label: Localized; target: Lane; result: Localized }> = {
 'Discovering & updating channels': { label: ['Find funnel signals', '크리에이터 프로필 찾기'], target: 'sources', result: ['Profiles updated', '갱신한 프로필'] },
 'Discovering Instagram creators': { label: ['Find Instagram creators', 'Instagram 크리에이터 찾기'], target: 'sources', result: ['Profiles added or updated', '추가·갱신한 프로필'] },
 'Verifying video metadata': { label: ['Check video metadata', '영상 메타데이터 확인'], target: 'sources', result: ['Video records updated', '갱신한 영상 기록'] },
 'Recalculating recommendations': { label: ['Update creator rankings', '기회 순위 갱신'], target: 'creator', result: ['Profiles processed', '처리한 프로필'] },
};

export function validTime(value?: string) {
 return !!value && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
}
function parseDetails<T>(detail?: string): T | undefined {
 try { return JSON.parse(detail || 'null') ?? undefined; }
 catch { return undefined; }
}
function stateOf(status?: string): FlowState {
 switch (status?.toLowerCase()) {
 case 'completed': return 'finished';
 case 'partial': case 'failed': return 'partial';
 case 'stopped': case 'stopping': return 'stopped';
 default: return 'planned';
 }
}
function modelServices(model?: string): Service[] {
 const provider = model?.split(' / ')[0].trim().toLowerCase();
 return provider === 'glm' || provider === 'openrouter' || provider === 'groq' || provider === 'cerebras' ? [provider] : [];
}
const requests = {
 research: ['Refresh market data', '시장 데이터 갱신'],
 creator: ['Identify funnel opportunities', '관련 퍼널 분석'],
 marketing: ['Review marketing opportunities', '마케팅 기회 검토'],
} as const;
function request(agent: Agent, at?: string, state: FlowState = 'planned'): FlowMessage {
 return { id: agent + '-request', agent, from: 'workspace', to: agent, label: requests[agent], at, state };
}

function researchMessages(run?: Entry, startedAt?: string): FlowMessage[] {
 if (startedAt) return [request('research', startedAt, 'running')];
 if (!run) return [];
 const at = run.fields.collectedAt || run.created;
 const data = parseDetails<ResearchResult>(run.fields.detail) || {};
 const state = stateOf(run.fields.status);
 const groups: { label: Localized; href: string; inputs: [name: string, icon: Service][] }[] = [
  { label: ['Collect search trends', '검색 추이 수집'], href: '/market-research/keywords', inputs: [['Naver DataLab', 'naver'], ['Naver Search Ads', 'ads']] },
  { label: ['Collect online mentions', '온라인 언급 수집'], href: '/market-research/communities', inputs: [['NAVER API HUB', 'naver'], ['NAVER News', 'naver'], ['NAVER Cafe', 'naver'], ['YouTube Data API', 'youtube'], ['Serper', 'serper'], ['Tavily', 'tavily'], ['Exa', 'exa']] },
  { label: ['Read original pages', '원문 읽기'], href: '/market-research/communities', inputs: [['Jina Reader', 'jina'], ['Firecrawl', 'firecrawl']] },
 ];
 const messages = groups.flatMap(({ label, href, inputs }, index): FlowMessage[] => {
  const used = inputs.filter(([name]) => {
   const entry = data[name];
   if (!entry || /cache|cooldown/i.test(entry.detail || '')) return false;
   return entry.state === 'Connected' || !!entry.count || /HTTP \d{3}|Network or response error/i.test(entry.detail || '');
  });
  if (!used.length) return [];
  const sources = used.map(([name]) => name === 'NAVER API HUB' ? 'NAVER Blog Search' : name);
  const complete = used.every(([name]) => data[name].state === 'Connected');
  return [{ id: run.id + '-source-' + index, agent: 'research', from: 'research', to: 'sources', label, state: complete ? 'finished' : 'partial', groupAt: at, services: [...new Set(used.map(([, icon]) => icon))], sources, href }];
 });
 const cachedTrends = data['Naver DataLab'];
 if (cachedTrends?.state === 'Connected' && /cache/i.test(cachedTrends.detail || '')) messages.unshift({ id: run.id + '-cached-trends', agent: 'research', from: 'research', to: 'sources', label: ['Read saved search trends','저장된 검색 추이 확인'], state: 'finished', groupAt: at, services: ['naver'], sources: ['Naver DataLab (cached)'], href: '/market-research/keywords' });
 return [...messages, { id: run.id, agent: 'research', from: 'research', to: 'workspace', reply: true, label: state === 'finished' ? ['Market intelligence ready', '시장 인텔리전스 준비 완료'] : ['Market refresh recorded', '시장 데이터 갱신 기록'], state, at }];
}

function scoutingMessages(run?: Entry, live?: ScoutingStatus): FlowMessage[] {
 if (live?.status === 'running' || live?.status === 'stopping') {
  const at = live.stageStartedAt || live.startedAt;
  const state = live.status === 'running' ? 'running' : 'stopped';
  const step = steps[live.stage];
  if (!step) return [request('creator', at, state)];
  return [{ id: 'creator-live', agent: 'creator', from: 'creator', to: step.target, label: step.label, state, at }];
 }
 if (!run) return [];
 const at = run.fields.lastCollected || run.updated;
 const detail = parseDetails<{ steps?: ScoutingStep[]; updated?: number; social?: number; measured?: number; searched?: number }>(run.fields.detail);
 const state = stateOf(run.fields.status);
 const history = Array.isArray(detail?.steps) ? detail.steps.flatMap((entry, index): FlowMessage[] => {
  const step = steps[entry.stage];
  if (!step || !validTime(entry.at)) return [];
  const count = typeof entry.count === 'number' && Number.isFinite(entry.count) ? entry.count : undefined;
  const stepServices: Service[] | undefined = count && entry.stage === 'Verifying video metadata' ? ['youtube'] : undefined;
  return [{ id: run.id + '-step-' + index, agent: 'creator', from: 'creator', to: step.target, label: step.label, state: state === 'finished' ? 'finished' : state, at: entry.at, services: stepServices, result: count === undefined ? undefined : [step.result[0] + ' · ' + count, step.result[1] + ' · ' + count] }];
 }) : [];
 const workflow: FlowMessage[] = history.length ? [] : [
  { id: run.id + '-workflow-discovery', agent: 'creator', from: 'creator', to: 'sources', label: ['Find startup founders and funnel opportunities','미국·유럽 퍼널 기회 발굴'], state: 'planned', groupAt: at, services: ['youtube','instagram','serper','tavily'], sources: ['YouTube Data API','Serper (public social profiles)','Tavily (Instagram public search)'], href: '/market-research/keywords' },
  { id: run.id + '-workflow-classify', agent: 'creator', from: 'creator', to: 'creator', label: ['Classify & rank opportunities','퍼널 기회 분류 및 추천'], state: 'planned', groupAt: at, href: '/market-research/keywords', result: ['Classify profiles by content category and rank by available evidence.','콘텐츠 카테고리와 검증된 데이터로 분류하고 추천 순위를 산정합니다.'] },
 ];
 const updates = typeof detail?.updated === 'number' && typeof detail.social === 'number' ? detail.updated + detail.social : undefined;
 return [...workflow, ...history, {
  id: run.id, agent: 'creator', from: 'creator', to: 'workspace', reply: true,
  label: history.some(x => x.to === 'creator') && state === 'finished' ? ['Opportunity ranking ready', '기회 순위 준비 완료'] : ['Funnel evidence recorded', '크리에이터 탐색 기록'],
  state, at, services: detail?.searched || detail?.measured ? ['youtube'] : undefined,
  result: updates === undefined ? undefined : ['Profiles updated · ' + updates, '갱신한 프로필 · ' + updates],
 }];
}

function marketingMessages(review?: ProposalRecord, generation?: Generation): FlowMessage[] {
 const href = participants.marketing.href;
 if (generation) {
  return generation.model ? [{
   id: 'marketing-live', agent: 'marketing', from: 'marketing', to: 'models', label: ['Generate A/B proposals', 'A/B 제안 생성'],
   state: 'running', at: generation.startedAt, model: generation.model, services: modelServices(generation.model), href,
  }] : [request('marketing', generation.startedAt, 'running')];
 }
 if (!review) return [
  { id: 'marketing-plan-inputs', agent: 'marketing', from: 'workspace', to: 'marketing', label: ['Review market & funnel insights','시장 및 퍼널 인사이트 검토'], state: 'planned', href },
  { id: 'marketing-plan-strategy', agent: 'marketing', from: 'marketing', to: 'workspace', reply: true, label: ['Propose campaign strategy','캠페인 전략 제안'], state: 'planned', href, result: ['Draft options for human review using saved market, review and product evidence.','시장·리뷰·제품 근거를 토대로 검토할 실험을 제안합니다.'] },
 ];
 const { id, model, created, decided } = review;
 return [
  { id: id + '-inputs', agent: 'marketing', from: 'marketing', to: 'workspace', label: ['Read workspace insights', '워크스페이스 인사이트 읽기'], state: 'finished', groupAt: created, services: ['database'], href },
  { id: id + '-proposal', agent: 'marketing', from: 'models', to: 'marketing', reply: true, label: ['A/B proposals generated', 'A/B 제안 생성 완료'], state: 'finished', model, services: modelServices(model), at: created, href },
  { id, agent: 'marketing', from: 'marketing', to: 'workspace', reply: true, label: review.choice ? ['Proposal reviewed', '제안 검토 완료'] : ['Ready for your review', '담당자 검토 대기'], state: review.choice ? 'reviewed' : 'review', at: decided || created, href, result: [review.questionEn, review.questionKo] },
 ];
}

export function buildMessages(runs: Entry[], scouting?: ScoutingStatus, reviews: ProposalRecord[] = [], generation?: Generation, researchStartedAt?: string) {
 const campaignReviews = reviews.filter(item => item.topic !== 'message');
 const review = campaignReviews.find(item => !item.choice) || campaignReviews[0];
 const messages: FlowMessage[] = [
  ...researchMessages(runs.find(run => run.fields.name === 'Market research sync'), researchStartedAt),
  
  {id:'growth-review-input',agent:'creator',from:'creator',to:'workspace',reply:true,label:['Read product audit & review signals','제품 점검 및 리뷰 근거 검토'],state:'planned',href:'/reviews',result:['Public evidence only; internal cohort data pending authorization.','공개 근거 기반. 내부 코호트 데이터는 접근 승인 후 확인.']},
  {id:'growth-measurement',agent:'marketing',from:'marketing',to:'sources',label:['Validate PostHog funnel & guardrails','PostHog 퍼널 및 가드레일 검증'],state:'planned',href:'/plan',result:['Proposed event and cohort specification; no measured results.','이벤트 및 코호트 설계안. 실제 성과 미측정.']},
  ...marketingMessages(review, generation),
 ];
 const stamp = (message: FlowMessage) => message.at || message.groupAt;
 const numeric = (value?: string) => validTime(value) ? Date.parse(value!) : 0;
 return messages.length ? messages.sort((a, b) => (numeric(stamp(a)) || Number.MAX_SAFE_INTEGER) - (numeric(stamp(b)) || Number.MAX_SAFE_INTEGER)) : (['research', 'creator', 'marketing'] as const).map(agent => request(agent));
}
