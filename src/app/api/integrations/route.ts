import { requireActor } from '@/lib/session';
import { checkOrigin, respondError, WorkspaceError, isPublicDemo } from '@/lib/store';
import { providers, visibleProviders, type ConnectionInfo, type ConnectionState, type Provider, type ProviderId } from '@/lib/integration-catalog';
import { profile } from '@/lib/portfolio-profile';
import { credential, savedConnection } from '@/lib/server-secrets';
import { aiHealth, statusForHttp } from '@/lib/ai-connectors';
import { LIMITS, clientKey, consume, tooMany } from '@/lib/rate-limit';
import { readFileSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHmac, randomUUID } from 'node:crypto';

export const dynamic = 'force-dynamic';

type StoredState = { state: ConnectionState; checkedAt: string; latencyMs: number; model?: string };
type Store = Record<string, StoredState>;
const STORE_TTL = 10 * 60 * 1000;
const storePath = () => resolve('data/integration-status.json');

function readStore(): Store {
  try {
    return JSON.parse(readFileSync(storePath(), 'utf8')) as Store;
  } catch {
    return {};
  }
}

function writeStore(store: Store) {
  try {
    mkdirSync(resolve('data'), { recursive: true });
    const tmp = storePath() + '.' + randomUUID() + '.tmp';
    writeFileSync(tmp, JSON.stringify(store), { mode: 0o600 });
    renameSync(tmp, storePath());
  } catch {
    /* status cache is optional */
  }
}

const AI_IDS: ProviderId[] = ['glm', 'bai'];
function coerceState(state: string): ConnectionState {
  const known: ConnectionState[] = ['connected', 'no_key', 'rate_limited', 'quota', 'invalid', 'unreachable', 'rejected', 'unverified'];
  return known.includes(state as ConnectionState) ? (state as ConnectionState) : 'unverified';
}
function mapHealth(status: string): ConnectionState {
  return status === 'ok' ? 'connected' : ((status as ConnectionState) || 'unreachable');
}

function valuesFor(provider: Provider, override?: Record<string, string>): Record<string, string> {
  const saved = credential(provider.id, provider.keys);
  const out: Record<string, string> = {};
  for (const key of provider.keys) {
    const value = override?.[key]?.trim() || saved[key] || '';
    if (value) out[key] = value;
  }
  return out;
}

type ProbeResult = { state: ConnectionState; latencyMs: number; model?: string };

async function jsonOf(response: Response): Promise<Record<string, unknown>> {
  return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}

async function probe(provider: Provider, values: Record<string, string>): Promise<ProbeResult> {
  const started = Date.now();
  const done = (state: ConnectionState, model?: string): ProbeResult => ({ state, latencyMs: Date.now() - started, model });
  if (provider.keys.some((key) => !values[key])) return done('no_key');
  const v = values;
  try {
    switch (provider.id) {
      case 'bai': {
        const health = (await aiHealth()).find((row) => row.id === 'bai');
        return { state: health ? mapHealth(health.status) : 'unreachable', latencyMs: health?.ms ?? Date.now() - started, model: health?.model };
      }
      case 'glm': {
        const health = (await aiHealth()).find((row) => row.id === 'glm');
        return { state: health ? mapHealth(health.status) : 'unreachable', latencyMs: health?.ms ?? Date.now() - started, model: health?.model };
      }
      case 'tavily': {
        const r = await fetch('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + v.TAVILY_API_KEY },
          body: JSON.stringify({ query: profile.brand, max_results: 1 }),
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        return done(Array.isArray(j.results) && j.results.length > 0 ? 'connected' : 'rejected');
      }
      case 'serper': {
        const r = await fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-API-KEY': v.SERPER_API_KEY },
          body: JSON.stringify({ q: profile.brand, num: 1 }),
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        return done(Array.isArray(j.organic) ? 'connected' : 'rejected');
      }
      case 'exa': {
        const r = await fetch('https://api.exa.ai/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': v.EXA_API_KEY },
          body: JSON.stringify({ query: profile.brand, numResults: 1 }),
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        return done(Array.isArray(j.results) ? 'connected' : 'rejected');
      }
      case 'firecrawl': {
        const r = await fetch('https://api.firecrawl.dev/v2/scrape', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + v.FIRECRAWL_API_KEY },
          body: JSON.stringify({ url: 'https://' + profile.domain + '/', formats: ['markdown'], onlyMainContent: true }),
          signal: AbortSignal.timeout(20000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        const data = j.data as { markdown?: string } | undefined;
        return done(j.success === true && typeof data?.markdown === 'string' && data.markdown.length > 0 ? 'connected' : 'rejected');
      }
      case 'jina': {
        const r = await fetch('https://r.jina.ai/https://' + profile.domain + '/', {
          headers: { Authorization: 'Bearer ' + v.JINA_API_KEY, Accept: 'application/json', 'X-Return-Format': 'markdown' },
          signal: AbortSignal.timeout(10000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        const data = j.data as { content?: string } | undefined;
        return done(typeof data?.content === 'string' && data.content.length > 0 ? 'connected' : 'rejected');
      }
      case 'youtube': {
        const r = await fetch(
          'https://www.googleapis.com/youtube/v3/search?' +
            new URLSearchParams({ part: 'snippet', q: profile.brand, type: 'video', maxResults: '1', key: v.YOUTUBE_API_KEY }),
          { signal: AbortSignal.timeout(12000) },
        );
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        return done(Array.isArray(j.items) ? 'connected' : 'rejected');
      }
      case 'apify': {
        const r = await fetch('https://api.apify.com/v2/users/me', {
          headers: { Authorization: 'Bearer ' + v.APIFY_API_TOKEN },
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        return done(j.data ? 'connected' : 'rejected');
      }
      case 'naver': {
        const r = await fetch('https://naverapihub.apigw.ntruss.com/search/v1/blog?query=' + encodeURIComponent(profile.brand) + '&display=1', {
          headers: { 'X-NCP-APIGW-API-KEY-ID': v.NAVER_API_HUB_CLIENT_ID, 'X-NCP-APIGW-API-KEY': v.NAVER_API_HUB_CLIENT_SECRET },
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        return done(Array.isArray(j.items) ? 'connected' : 'rejected');
      }
      case 'naver_ads': {
        const stamp = String(Date.now());
        const signature = createHmac('sha256', v.NAVER_SEARCH_ADS_SECRET_KEY).update(stamp + '.GET./keywordstool').digest('base64');
        const r = await fetch('https://api.searchad.naver.com/keywordstool?hintKeywords=' + encodeURIComponent(profile.brand) + '&showDetail=1', {
          headers: {
            'X-Timestamp': stamp,
            'X-API-KEY': v.NAVER_SEARCH_ADS_API_KEY,
            'X-Customer': v.NAVER_SEARCH_ADS_CUSTOMER_ID,
            'X-Signature': signature,
          },
          signal: AbortSignal.timeout(12000),
        });
        if (!r.ok) return done(statusForHttp(r.status) as ConnectionState);
        const j = await jsonOf(r);
        return done(Array.isArray(j.keywordList) ? 'connected' : 'rejected');
      }
      default:
        return done('unverified');
    }
  } catch {
    return done('unreachable');
  }
}

function view(): ConnectionInfo[] {
  const store = readStore();
  return visibleProviders().map((provider) => {
    const saved = savedConnection(provider.id);
    const configured = provider.keys.every((key) => Boolean(credential(provider.id, provider.keys)[key]));
    const stored = store[provider.id];
    const fresh = stored && Date.now() - new Date(stored.checkedAt).getTime() < STORE_TTL;
    const state: ConnectionState = configured ? (fresh ? coerceState(stored.state) : 'unverified') : 'no_key';
    return {
      id: provider.id,
      state,
      configured,
      source: saved ? 'local' : configured ? 'existing' : 'none',
      verifiedAt: configured && fresh ? stored.checkedAt : undefined,
      latencyMs: configured && fresh ? stored.latencyMs : undefined,
      model: configured && fresh ? stored.model : undefined,
      detail: provider.group,
    };
  });
}

async function refreshMissing(): Promise<void> {
  const store = readStore();
  const stale = visibleProviders().filter((provider) => {
    const values = valuesFor(provider);
    if (provider.keys.some((key) => !values[key])) return false;
    const stored = store[provider.id];
    return !stored || Date.now() - new Date(stored.checkedAt).getTime() >= STORE_TTL;
  });
  if (!stale.length) return;
  const queue = [...stale];
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    for (;;) {
      const provider = queue.shift();
      if (!provider) return;
      const result = await probe(provider, valuesFor(provider));
      store[provider.id] = { state: result.state, checkedAt: new Date().toISOString(), latencyMs: result.latencyMs, model: result.model };
      writeStore(store);
    }
  });
  await Promise.all(workers);
}

export async function GET(request: Request) {
  try {
    const actor = await requireActor();
    if (actor.role !== 'Owner') throw new WorkspaceError('forbidden', 403);
    const limit = consume(clientKey(request, actor.id) + ':integrations-read', LIMITS.integrationsRead);
    if (!limit.ok) return tooMany(limit.retryAfter);
    await refreshMissing();
    return Response.json(
      {
        groups: visibleProviders().length ? undefined : [],
        connections: view(),
        markets: profile.markets,
        demo: isPublicDemo(),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    return respondError(error);
  }
}

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const actor = await requireActor();
    if (actor.role !== 'Owner') throw new WorkspaceError('forbidden', 403);
    if (isPublicDemo()) throw new WorkspaceError('forbidden', 403);
    const limit = consume(clientKey(request, actor.id) + ':integrations-write', LIMITS.integrationsWrite);
    if (!limit.ok) return tooMany(limit.retryAfter);
    if (Number(request.headers.get('content-length')) > 16384) throw new WorkspaceError('invalidInput', 400);
    const body = (await request.json()) as { id?: ProviderId; action?: string; values?: Record<string, string> };
    const provider = providers.find((p) => p.id === body.id);
    if (!provider || !visibleProviders().some((p) => p.id === provider.id)) throw new WorkspaceError('invalidInput');
    if (!body.action || !['test', 'save'].includes(body.action)) throw new WorkspaceError('invalidInput');
    const submitted: Record<string, string> = {};
    for (const key of provider.keys) {
      const raw = body.values?.[key];
      if (raw !== undefined && typeof raw !== 'string') throw new WorkspaceError('invalidInput');
      const value = (raw ?? '').trim();
      if (value && (value.length > 4096 || /[\r\n\x00]/.test(value))) throw new WorkspaceError('invalidInput');
      if (value) submitted[key] = value;
    }
    const values = valuesFor(provider, submitted);
    if (provider.keys.some((key) => !values[key])) throw new WorkspaceError('missingCredentials', 422);
    const result = await probe(provider, values);
    if (result.state !== 'connected') throw new WorkspaceError(result.state === 'unverified' ? 'connectionFailed' : result.state, 422);
    if (body.action === 'save') {
      const all = (() => {
        try {
          return JSON.parse(readFileSync(resolve('data/integration-credentials.json'), 'utf8')) as Record<string, { values: Record<string, string>; verifiedAt?: string }>;
        } catch {
          return {};
        }
      })();
      all[provider.id] = { values, verifiedAt: new Date().toISOString() };
      mkdirSync(resolve('data'), { recursive: true });
      const target = resolve('data/integration-credentials.json');
      const tmp = target + '.' + randomUUID() + '.tmp';
      writeFileSync(tmp, JSON.stringify(all), { mode: 0o600 });
      renameSync(tmp, target);
      aiHealth(true).catch(() => undefined);
    }
    const store = readStore();
    store[provider.id] = { state: result.state, checkedAt: new Date().toISOString(), latencyMs: result.latencyMs, model: result.model };
    writeStore(store);
    return Response.json({ connections: view(), verified: true }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    return respondError(error);
  }
}
