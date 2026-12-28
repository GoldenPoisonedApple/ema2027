import "server-only";

import { cookies, headers } from "next/headers";
import type { EmaRepository } from "@/src/domain/ema/EmaRepository";
import { backendClient } from "../api/backendClient";
import { clientIpForRateLimit } from "../clientIp";
import { EMA_USER_COOKIE } from "../emaUserCookie";
import { ApiEmaRepository } from "./ApiEmaRepository";

/**
 * 現在のリクエストに紐づくリポジトリを組み立てる
 * next/headers への依存はここに閉じ込め、リポジトリ本体はリクエスト文脈を値として受け取る
 */
export async function createEmaRepository(): Promise<EmaRepository> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  return new ApiEmaRepository(backendClient, {
    userId: cookieStore.get(EMA_USER_COOKIE)?.value,
    forwardedFor: clientIpForRateLimit(headerList),
  });
}
