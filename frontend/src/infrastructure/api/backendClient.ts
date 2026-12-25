import "server-only";

import createClient from "openapi-fetch";
import type { paths } from "@/src/api/schema";

/**
 * バックエンド API クライアント
 * ブラウザからは直接呼ばず、Next サーバー（RSC / Server Actions）からのみ使う
 */
export const backendClient = createClient<paths>({
  baseUrl: process.env.BACKEND_URL ?? "http://backend:8080",
});

export type BackendClient = typeof backendClient;
