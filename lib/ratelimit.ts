// lib/ratelimit.ts
// Best-effort in-memory rate limiter for server actions. Works out of the box
// for a single instance / low traffic. NOTE: serverless functions don't share
// memory, so for durable production limiting swap the store for Upstash Redis
// (seam marked below) — the checkRateLimit() signature stays identical.
import "server-only";

type Hit = number[];
const store = new Map<string, Hit>();

export interface RateResult { ok: boolean; retryAfterMs: number }

// Default budgets per action (per session key).
export const LIMITS = {
  createRoom: { limit: 5, windowMs: 60_000 },      // 5 rooms / min
  submitDrop: { limit: 3, windowMs: 60_000 },      // 3 submit attempts / min
  castVote:   { limit: 30, windowMs: 60_000 },     // 30 votes / min
  report:     { limit: 10, windowMs: 60_000 },
  takedown:   { limit: 5, windowMs: 300_000 },
} as const;

export function checkRateLimit(action: keyof typeof LIMITS, key: string): RateResult {
  const { limit, windowMs } = LIMITS[action];
  const now = Date.now();
  const bucketKey = `${action}:${key}`;
  const hits = (store.get(bucketKey) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    const retryAfterMs = windowMs - (now - hits[0]);
    return { ok: false, retryAfterMs };
  }
  hits.push(now);
  store.set(bucketKey, hits);
  // opportunistic cleanup
  if (store.size > 5000) {
    for (const [k, v] of store) {
      const fresh = v.filter((t) => now - t < 600_000);
      if (fresh.length === 0) store.delete(k); else store.set(k, fresh);
    }
  }
  return { ok: true, retryAfterMs: 0 };
}

/*
 * ── Upstash Redis seam (Phase 1, durable) ────────────────────────────────
 * import { Ratelimit } from "@upstash/ratelimit";
 * import { Redis } from "@upstash/redis";
 * const rl = new Ratelimit({ redis: Redis.fromEnv(), limiter: Ratelimit.slidingWindow(...) });
 * export async function checkRateLimit(action, key) {
 *   const { success, reset } = await rl.limit(`${action}:${key}`);
 *   return { ok: success, retryAfterMs: Math.max(0, reset - Date.now()) };
 * }
 */
