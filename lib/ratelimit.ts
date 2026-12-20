/**
 * Fixed-window in-memory rate limiter. Good enough for a single Node process;
 * for multiple instances swap the Map for Redis/Postgres (same signature).
 */
type Bucket = { count: number; reset: number };
const g = globalThis as unknown as { __rl?: Map<string, Bucket> };
const store = (g.__rl ??= new Map<string, Bucket>());

export type RateResult = { ok: boolean; remaining: number; retryAfterSec: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateResult {
  if (store.size > 10_000) for (const [k, b] of store) if (b.reset <= now) store.delete(k);
  let b = store.get(key);
  if (!b || b.reset <= now) { b = { count: 0, reset: now + windowMs }; store.set(key, b); }
  b.count++;
  const ok = b.count <= limit;
  return { ok, remaining: Math.max(0, limit - b.count), retryAfterSec: ok ? 0 : Math.ceil((b.reset - now) / 1000) };
}

export const resetRateLimit = (key: string) => { store.delete(key); };
export const _clearRateLimits = () => store.clear();

export const retryText = (sec: number) => (sec >= 90 ? `${Math.ceil(sec / 60)} minutes` : `${sec} seconds`);
