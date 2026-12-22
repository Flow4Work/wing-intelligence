import { hasFeature, marketAllows, type MarketCode } from './portfolio-profile';

/* Connection catalog. Groups render in a fixed order: AI Models -> Search & Discovery ->
   Content Extraction -> Creator Data -> Regional Data. A provider is only offered when the
   portfolio profile actually needs it: one of its features is enabled and its market applies
   (Naver is regional to Korea and is hidden for non-Korean portfolios). */
export const groupOrder = [
  ['models', 'AI Models', 'AI 모델'],
  ['search', 'Search & Discovery', '검색 및 탐색'],
  ['extract', 'Content Extraction', '콘텐츠 수집'],
  ['creator', 'Creator Data', '크리에이터 데이터'],
  ['regional', 'Regional Data', '지역 데이터'],
] as const;

export type GroupId = (typeof groupOrder)[number][0];

export type ProviderId =
  | 'bai'
  | 'glm'
  | 'tavily'
  | 'serper'
  | 'exa'
  | 'firecrawl'
  | 'jina'
  | 'youtube'
  | 'apify'
  | 'naver'
  | 'naver_ads';

export type Provider = {
  id: ProviderId;
  name: string;
  ko: string;
  description: string;
  en: string;
  group: GroupId;
  keys: string[];
  labels: string[];
  url: string;
  markets: MarketCode[];
  usedBy: string[];
};

export const providers: readonly Provider[] = [
  {
    id: 'glm', group: 'models', name: 'GLM', ko: 'GLM', url: 'https://z.ai/', markets: ['GLOBAL'], usedBy: ['ai-chat', 'ai-summary', 'judgement'],
    keys: ['ZAI_API_KEY'], labels: ['API Key'],
    description: '기본 모델 (z.ai coding, glm-5.3-flash)', en: 'Primary model (z.ai coding, glm-5.3-flash)',
  },
  {
    id: 'bai', group: 'models', name: 'B.AI', ko: 'B.AI', url: 'https://b.ai/', markets: ['GLOBAL'], usedBy: ['ai-chat', 'ai-summary', 'judgement'],
    keys: ['BAI_API_KEY'], labels: ['API Key'],
    description: '폴백 추론 모델 (deepseek-v4.1-flash)', en: 'Fallback reasoning model (deepseek-v4.1-flash)',
  },
  {
    id: 'tavily', group: 'search', name: 'Tavily', ko: 'Tavily', url: 'https://app.tavily.com/', markets: ['GLOBAL'], usedBy: ['keyword-research', 'source-extraction'],
    keys: ['TAVILY_API_KEY'], labels: ['API Key'],
    description: '시장·경쟁사 리서치 검색', en: 'Market and competitor research search',
  },
  {
    id: 'serper', group: 'search', name: 'Serper', ko: 'Serper', url: 'https://serper.dev/', markets: ['GLOBAL'], usedBy: ['keyword-research'],
    keys: ['SERPER_API_KEY'], labels: ['API Key'],
    description: 'Google 검색 결과 수집', en: 'Google search results',
  },
  {
    id: 'exa', group: 'search', name: 'Exa', ko: 'Exa', url: 'https://dashboard.exa.ai/', markets: ['GLOBAL'], usedBy: ['keyword-research', 'source-extraction'],
    keys: ['EXA_API_KEY'], labels: ['API Key'],
    description: '의미 기반 관련 자료 탐색', en: 'Semantic source discovery',
  },
  {
    id: 'firecrawl', group: 'extract', name: 'Firecrawl', ko: 'Firecrawl', url: 'https://www.firecrawl.dev/', markets: ['GLOBAL'], usedBy: ['source-extraction'],
    keys: ['FIRECRAWL_API_KEY'], labels: ['API Key'],
    description: '공식 페이지 본문 수집', en: 'Official page extraction',
  },
  {
    id: 'jina', group: 'extract', name: 'Jina Reader', ko: 'Jina Reader', url: 'https://jina.ai/reader/', markets: ['GLOBAL'], usedBy: ['source-extraction'],
    keys: ['JINA_API_KEY'], labels: ['API Key'],
    description: '원문 페이지 확인', en: 'Original source retrieval',
  },
  {
    id: 'youtube', group: 'creator', name: 'YouTube Data API', ko: 'YouTube Data API', url: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com', markets: ['GLOBAL'], usedBy: ['creator-scout'],
    keys: ['YOUTUBE_API_KEY'], labels: ['API Key'],
    description: '크리에이터 채널·업로드 확인', en: 'Creator channels and uploads',
  },
  {
    id: 'apify', group: 'creator', name: 'Apify', ko: 'Apify', url: 'https://console.apify.com/', markets: ['GLOBAL'], usedBy: ['creator-scout'],
    keys: ['APIFY_API_TOKEN'], labels: ['API Token'],
    description: '소셜 크리에이터 지표 수집', en: 'Social creator metrics',
  },
  {
    id: 'naver', group: 'regional', name: 'NAVER API HUB', ko: '네이버 API HUB', url: 'https://www.ncloud.com/', markets: ['KR'], usedBy: ['keyword-research'],
    keys: ['NAVER_API_HUB_CLIENT_ID', 'NAVER_API_HUB_CLIENT_SECRET'], labels: ['Client ID', 'Client Secret'],
    description: '한국 블로그·뉴스·카페 검색 (한국 시장 전용)', en: 'Korean blog, news and cafe search (Korea-only market)',
  },
  {
    id: 'naver_ads', group: 'regional', name: 'Naver Search Ads', ko: '네이버 검색광고', url: 'https://searchad.naver.com/', markets: ['KR'], usedBy: ['keyword-research'],
    keys: ['NAVER_SEARCH_ADS_CUSTOMER_ID', 'NAVER_SEARCH_ADS_API_KEY', 'NAVER_SEARCH_ADS_SECRET_KEY'], labels: ['Customer ID', 'API Key', 'Secret Key'],
    description: '한국 키워드 월 검색량 (한국 시장 전용)', en: 'Korean keyword volume (Korea-only market)',
  },
] as const;

export function isRelevant(provider: Provider): boolean {
  const market = provider.markets.some((code) => marketAllows(code));
  if (!market) return false;
  return provider.usedBy.some((feature) => hasFeature(feature));
}

export function visibleProviders(): Provider[] {
  return providers.filter(isRelevant);
}

export function groupedProviders(): { group: GroupId; en: string; ko: string; items: Provider[] }[] {
  const visible = visibleProviders();
  return groupOrder
    .map(([group, en, ko]) => ({ group, en, ko, items: visible.filter((p) => p.group === group) }))
    .filter((section) => section.items.length > 0);
}

export type ConnectionState = 'connected' | 'no_key' | 'rate_limited' | 'quota' | 'invalid' | 'unreachable' | 'rejected' | 'unverified';

export type ConnectionInfo = {
  id: ProviderId;
  state: ConnectionState;
  configured: boolean;
  source: 'local' | 'existing' | 'none';
  verifiedAt?: string;
  latencyMs?: number;
  model?: string;
  detail?: string;
};

export const stateLabels: Record<ConnectionState, [string, string]> = {
  connected: ['Connected', '연결됨'],
  no_key: ['Not connected', '미연결'],
  rate_limited: ['Rate limited', '호출 한도 초과'],
  quota: ['Quota exceeded', '할당량 초과'],
  invalid: ['Key rejected', '키 거부됨'],
  unreachable: ['Unreachable', '응답 없음'],
  rejected: ['Check failed', '검사 실패'],
  unverified: ['Not verified', '미검증'],
};
