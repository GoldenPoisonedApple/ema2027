import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
] as const;

const nextConfig: NextConfig = {
  /* デフォルトの設定 キャッシュと最適化らしい */
  cacheComponents: true,
  partialPrefetching: true,
  /* 本番用ビルダーでは standalone モードを使用 */
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: [...securityHeaders] }];
  },
};

export default nextConfig;
