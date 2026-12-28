import "server-only";

type Bucket = {
  count: number;
  resetAt: number;
};

/** プロセス内の固定窓レート制限（複数インスタンスでは窓ごとに独立） */
const buckets = new Map<string, Bucket>();

const pruneExpired = (now: number): void => {
  if (buckets.size < 10_000) {
    return;
  }
  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) {
      buckets.delete(key);
    }
  }
};

export type RateLimitResult = { readonly ok: true } | { readonly ok: false; readonly retryAfterSeconds: number };

/**
 * キーごとに windowMs あたり limit 回まで許可する
 */
export function consumeFixedWindowRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  pruneExpired(now);

  let bucket = buckets.get(key);
  if (bucket === undefined || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }

  return { ok: true };
}