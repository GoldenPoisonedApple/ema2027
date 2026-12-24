import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* デフォルトの設定 キャッシュと最適化らしい */
  cacheComponents: true,
  partialPrefetching: true,
  /* 本番用ビルダーでは standalone モードを使用 */
  output: "standalone",
};

export default nextConfig;
