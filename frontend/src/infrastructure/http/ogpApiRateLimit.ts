import "server-only";

import { clientIpForRateLimit } from "../clientIp";
import { consumeFixedWindowRateLimit } from "./fixedWindowRateLimit";

/** 1 クライアントあたりの OGP 取得回数（外向き fetch が重いため厳しめ） */
const OGP_REQUESTS_PER_WINDOW = 10;
const OGP_WINDOW_MS = 60_000;

/**
 * /api/ogp 用のレート制限。超過時は 429 レスポンスを返す
 */
export function ogpRateLimitResponse(headers: Headers): Response | null {
  const ip = clientIpForRateLimit(headers);
  const key = ip ?? "unknown";
  const result = consumeFixedWindowRateLimit(`ogp:${key}`, OGP_REQUESTS_PER_WINDOW, OGP_WINDOW_MS);
  if (!result.ok) {
    return Response.json(
      { error: "リクエストが多すぎます。しばらくしてからお試しください。" },
      {
        status: 429,
        headers: { "Retry-After": String(result.retryAfterSeconds) },
      },
    );
  }
  return null;
}