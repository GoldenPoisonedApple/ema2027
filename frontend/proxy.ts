import { type NextRequest, NextResponse } from "next/server";
import {
  EMA_USER_COOKIE,
  EMA_USER_COOKIE_MAX_AGE,
  isValidEmaUserId,
} from "@/src/infrastructure/emaUserCookie";

/**
 * 奉納者 Cookie を保証する
 * Server Component は Cookie を発行できないため、描画前にここで発行し
 * リクエスト（同一リクエスト内の RSC から読む用）とレスポンス（ブラウザへ保存させる用）の双方に載せる
 * バックエンドは正しい UUID を受け取れば新規発行しないので、以後この ID で is_mine が判定される
 */
export function proxy(request: NextRequest) {
  if (isValidEmaUserId(request.cookies.get(EMA_USER_COOKIE)?.value)) {
    return NextResponse.next();
  }

  const userId = crypto.randomUUID();
  request.cookies.set(EMA_USER_COOKIE, userId);

  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set({
    name: EMA_USER_COOKIE,
    value: userId,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: EMA_USER_COOKIE_MAX_AGE,
  });
  return response;
}

export const config = {
  // 静的アセット・画像最適化・メタデータファイル・public 配下の拡張子付きファイルには不要
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
