/* Small in-memory rate limiter for server routes. One process only: enough to stop a public
   deployment from being used as a free API proxy. Limits are per session or per client address. */
type Bucket = { tokens: number; at: number };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

export type Limit = { limit: number; windowMs: number };

export const LIMITS = {
  ai: { limit: 30, windowMs: 60 * 60 * 1000 },
  integrationsRead: { limit: 60, windowMs: 60 * 1000 },
  integrationsWrite: { limit: 10, windowMs: 60 * 1000 },
  publicAi: { limit: 10, windowMs: 60 * 60 * 1000 },
} as const;

export function clientKey(request: Request, actorId?: string): string {
  if (actorId) return 'actor:' + actorId;
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return 'ip:' + (forwarded || request.headers.get('x-real-ip') || 'local');
}

export function consume(key: string, limit: Limit): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (buckets.size > MAX_KEYS) {
    for (const [k, v] of buckets) if (now - v.at > limit.windowMs) buckets.delete(k);
  }
  const bucket = buckets.get(key) ?? { tokens: limit.limit, at: now };
  if (now - bucket.at >= limit.windowMs) {
    bucket.tokens = limit.limit;
    bucket.at = now;
  }
  if (bucket.tokens <= 0) {
    buckets.set(key, bucket);
    return { ok: false, retryAfter: Math.max(1, Math.ceil((bucket.at + limit.windowMs - now) / 1000)) };
  }
  bucket.tokens -= 1;
  buckets.set(key, bucket);
  return { ok: true, retryAfter: 0 };
}

export function tooMany(retryAfter: number): Response {
  return Response.json(
    { error: 'rateLimited' },
    { status: 429, headers: { 'Retry-After': String(retryAfter), 'Cache-Control': 'private, no-store' } },
  );
}
