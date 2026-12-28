import "server-only";

/**
 * バックエンドの IP 単位レート制限に渡すクライアント IP。
 * Cloudflare Tunnel / Proxy 経由のみを想定（オリジン直アクセス不可が前提）。
 */
export function clientIpForRateLimit(headerList: Headers): string | undefined {
  const cf = headerList.get("cf-connecting-ip")?.trim();
  if (cf !== undefined && cf.length > 0) {
    return cf;
  }

  // ローカル開発用フォールバック（本番で CF ヘッダが無い場合は転送しない）
  if (process.env.NODE_ENV !== "production") {
    const xff = headerList.get("x-forwarded-for");
    const first = xff?.split(",")[0]?.trim();
    if (first !== undefined && first.length > 0) {
      return first;
    }
  }

  return undefined;
}