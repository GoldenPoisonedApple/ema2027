import type { NextRequest } from "next/server";
import { BestBuyUrl } from "@/src/domain/ema/BestBuyUrl";
import { ogpRateLimitResponse } from "@/src/infrastructure/http/ogpApiRateLimit";
import { fetchOgp } from "@/src/infrastructure/ogp/fetchOgp";

/**
 * ベストバイの URL の OGP を返す
 * 絵馬を裏返したときにクライアントから 1 件ずつ取得する（一覧の表示時に全件は取得しない）
 * 取得できなかった場合は null を返し、クライアント側で URL のリンク表示に切り替える
 */
export async function GET(request: NextRequest): Promise<Response> {
  const limited = ogpRateLimitResponse(request.headers);
  if (limited !== null) {
    return limited;
  }

  const raw = request.nextUrl.searchParams.get("url") ?? "";
  const url = BestBuyUrl.parse(raw);
  if (!url.ok || url.value.isEmpty()) {
    return Response.json({ error: "url には http(s) の URL を指定してください" }, { status: 400 });
  }

  const ogp = await fetchOgp(url.value.value);
  return Response.json(ogp, {
    // fetchOgp 側でもキャッシュしているが、同じ閲覧者の再取得はブラウザのキャッシュで済ませる
    headers: { "Cache-Control": `private, max-age=${ogp === null ? 60 : 3600}` },
  });
}
