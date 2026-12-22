import 'server-only';
import { credential, serverEnv } from './server-secrets';

/* Shared AI connection module.
   Every AI surface (Leo chat, Leo daily summary, A/B judgement incl. Creator Scout topics) calls aiComplete().
   Provider order: B.AI -> GLM (z.ai coding endpoint) -> Groq. Keys stay server-side; errors are reduced to
   short status codes so no credential or provider body can leak into chat, logs, HTML or a public bundle. */
export type AiProviderId = 'bai' | 'glm' | 'groq';
export type AiMessage = { role: 'system' | 'user' | 'assistant'; content: string };
export type AiAttempt = { provider: AiProviderId; model: string; status: string; ms: number };
export type AiResult = { text: string; provider: AiProviderId; model: string; attempts: AiAttempt[] };

export type AiProvider = { id: AiProviderId; name: string; url: string; key: string; model: string };

const BAI_MODEL = 'deepseek-v4.1-flash';

export function aiProviders(): AiProvider[] {
  const env = serverEnv();
  const bai = credential('bai', ['BAI_API_KEY']);
  const glm = credential('glm', ['ZAI_API_KEY', 'GLM_API_KEY', 'ZHIPU_API_KEY']);
  const groq = credential('groq', ['GROQ_API_KEY']);
  const list: AiProvider[] = [];
  const glmKey = glm.ZAI_API_KEY || glm.GLM_API_KEY || glm.ZHIPU_API_KEY;
  if (glmKey) list.push({ id: 'glm', name: 'GLM', url: 'https://api.z.ai/api/coding/paas/v4/chat/completions', key: glmKey, model: env.GLM_MODEL || 'glm-5.3-flash' });
  const baiKey = bai.BAI_API_KEY;
  if (baiKey) list.push({ id: 'bai', name: 'B.AI', url: (env.BAI_BASE_URL || 'https://api.b.ai/v1').replace(/\/+$/, '') + '/chat/completions', key: baiKey, model: env.BAI_MODEL || BAI_MODEL });
  return list;
}

export function statusForHttp(status: number): string {
  if (status === 429) return 'rate_limited';
  if (status === 401 || status === 403) return 'invalid';
  if (status === 402) return 'quota';
  if (status >= 500) return 'unreachable';
  if (status >= 400) return 'rejected';
  return 'error';
}

function bodyFor(provider: AiProvider, messages: AiMessage[], maxTokens: number, temperature: number, json: boolean, thinkingEnabled = false) {
  /* Both providers spend the whole budget on reasoning when thinking is on, which returns empty content. */
  const budget = provider.id === 'bai' ? Math.max(maxTokens, 1000) : maxTokens;
  const body: Record<string, unknown> = { model: provider.model, messages, max_tokens: budget, temperature };
  if (json) body.response_format = { type: 'json_object' };
  if (thinkingEnabled) {
    body.thinking = { type: 'enabled' };
    body.reasoning_effort = 'low';
  } else {
    body.thinking = { type: 'disabled' };
  }
  return JSON.stringify(body);
}

export type AiCompleteOptions = {
  messages: AiMessage[];
  maxTokens?: number;
  temperature?: number;
  json?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  totalBudgetMs?: number;
  accept?: (text: string) => boolean;
};

export class AiUnavailable extends Error {
  attempts: AiAttempt[];
  constructor(attempts: AiAttempt[]) {
    super('modelUnavailable');
    this.attempts = attempts;
  }
}

export async function aiComplete(options: AiCompleteOptions): Promise<AiResult> {
  const providers = aiProviders();
  const attempts: AiAttempt[] = [];
  if (!providers.length) throw new AiUnavailable(attempts);
  const budget = options.totalBudgetMs ?? 28000;
  const deadline = Date.now() + budget;
  for (const provider of providers) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const started = Date.now();
    try {
      const send = (thinkingEnabled: boolean) => fetch(provider.url, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + provider.key, 'Content-Type': 'application/json' },
        body: bodyFor(provider, options.messages, options.maxTokens ?? 400, options.temperature ?? 0.4, Boolean(options.json), thinkingEnabled),
        signal: AbortSignal.any([options.signal ?? AbortSignal.timeout(remaining), AbortSignal.timeout(Math.min(options.timeoutMs ?? 15000, remaining))]),
      });
      let response = await send(false);
      if (!response.ok && provider.id === 'glm') {
        /* The coding endpoint rejects thinking 'disabled' on some models (code 1210): retry once with thinking on and low effort. */
        const detail = (await response.clone().json().catch(() => null)) as { error?: { code?: string } } | null;
        if (response.status === 400 && String(detail?.error?.code) === '1210') response = await send(true);
      }
      if (!response.ok) {
        attempts.push({ provider: provider.id, model: provider.model, status: statusForHttp(response.status), ms: Date.now() - started });
        continue;
      }
      const payload = (await response.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null;
      const text = payload?.choices?.[0]?.message?.content?.trim() ?? '';
      if (!text || (options.accept && !options.accept(text))) {
        attempts.push({ provider: provider.id, model: provider.model, status: text ? 'rejected_output' : 'empty', ms: Date.now() - started });
        continue;
      }
      attempts.push({ provider: provider.id, model: provider.model, status: 'ok', ms: Date.now() - started });
      return { text, provider: provider.id, model: provider.model, attempts };
    } catch {
      attempts.push({ provider: provider.id, model: provider.model, status: 'unreachable', ms: Date.now() - started });
    }
  }
  throw new AiUnavailable(attempts);
}

export type AiHealth = { id: AiProviderId; model: string; status: string; ms: number; checkedAt: string };

let healthCache: { at: number; value: AiHealth[] } | null = null;

/* Real probe: one minimal completion per configured provider. Never reports a provider as connected
   because a key merely exists; a 429/401 from the provider is reported as such. */
export async function aiHealth(force = false): Promise<AiHealth[]> {
  if (!force && healthCache && Date.now() - healthCache.at < 120000) return healthCache.value;
  const providers = aiProviders();
  const results = await Promise.all(
    providers.map(async (provider): Promise<AiHealth> => {
      const started = Date.now();
      const checkedAt = new Date().toISOString();
      try {
        const response = await fetch(provider.url, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + provider.key, 'Content-Type': 'application/json' },
          body: bodyFor(provider, [{ role: 'user', content: 'Reply with OK' }], 300, 0, false),
          signal: AbortSignal.timeout(12000),
        });
        const status = response.ok ? 'ok' : statusForHttp(response.status);
        return { id: provider.id, model: provider.model, status, ms: Date.now() - started, checkedAt };
      } catch {
        return { id: provider.id, model: provider.model, status: 'unreachable', ms: Date.now() - started, checkedAt };
      }
    }),
  );
  healthCache = { at: Date.now(), value: results };
  return results;
}

export function aiConfigured(): boolean {
  return aiProviders().length > 0;
}

export function describeAttempts(attempts: AiAttempt[]): string {
  return attempts.map((a) => a.provider + ':' + a.status).join(',');
}
