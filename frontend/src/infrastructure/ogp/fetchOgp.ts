import "server-only";

import { cacheLife } from "next/cache";
import { isPublicHost } from "./isPublicHost";

/** リンク先ページの OGP 情報 */
export type Ogp = {
  readonly url: string;
  readonly title: string;
  readonly description: string | null;
  readonly image: string | null;
  readonly siteName: string | null;
};

/** 短縮 URL の多段リダイレクトやレスポンスの遅い EC サイト向け */
const FETCH_TIMEOUT_MS = 15_000;
/** リダイレクト先も検査するため自前で追う。短縮 URL（amzn.asia など）は連鎖が長いことがある */
const MAX_REDIRECTS = 10;
/** ボット扱いで HTML を返さないサイト向け（Amazon など） */
const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";
/**
 * X（Twitter）は通常のブラウザ UA だと JS アプリの殻だけを返し、OGP を出さない
 * クローラ向け UA だと投稿本文と画像のメタタグが載る
 */
const TWITTERBOT_USER_AGENT = "Twitterbot/1.0";
const TWITTER_HOSTS: ReadonlySet<string> = new Set([
  "x.com",
  "www.x.com",
  "mobile.x.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
]);
const FETCH_HEADERS: Readonly<Record<string, string>> = {
  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
  "User-Agent": BROWSER_USER_AGENT,
};
/** OGP は head 内にあるため、巨大なページは先頭だけ読めば足りる */
const MAX_HTML_BYTES = 1024 * 1024;
const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

/**
 * リンク先ページの HTML から OGP 情報を取得する
 * 成功時は日単位でキャッシュし、失敗時は null を短期間だけキャッシュして早めに再取得させる
 */
export async function fetchOgp(url: string): Promise<Ogp | null> {
  "use cache";

  const ogp = await fetchAndParse(url);
  if (ogp === null) {
    cacheLife("minutes");
  } else {
    cacheLife("days");
  }
  return ogp;
}

async function fetchAndParse(url: string): Promise<Ogp | null> {
  try {
    const fetched = await fetchPublic(url);
    if (fetched === null) {
      return null;
    }
    if (!fetched.response.ok) {
      return null;
    }
    const { response, pageUrl } = fetched;
    const html = await readTextUpTo(response, MAX_HTML_BYTES);
    const meta = extractMetaTags(html);

    const title =
      meta.get("og:title") ??
      meta.get("twitter:title") ??
      meta.get("title") ??
      extractDocumentTitle(html);
    if (title === undefined || title.length === 0) {
      return null;
    }
    const image =
      extractTwitterMediaImage(html, pageUrl) ??
      meta.get("og:image") ??
      meta.get("og:image:secure_url") ??
      meta.get("og:image:url") ??
      meta.get("twitter:image") ??
      meta.get("twitter:image:src") ??
      extractFallbackImage(html);
    return {
      url: pageUrl,
      title,
      description:
        emptyToNull(meta.get("og:description")) ??
        emptyToNull(meta.get("twitter:description")) ??
        emptyToNull(meta.get("description")),
      image: image !== undefined ? resolveUrl(image, pageUrl) : null,
      siteName: meta.get("og:site_name") ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * 公開アドレスのホストだけを取得する
 * リダイレクトは自動で追わず、移動先ごとにスキームとホストを検査し直す
 */
async function fetchPublic(url: string): Promise<{ readonly response: Response; readonly pageUrl: string } | null> {
  const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
  let current = new URL(url);
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    if (!ALLOWED_PROTOCOLS.has(current.protocol) || !(await isPublicHost(current))) {
      return null;
    }
    const response = await fetch(current, {
      headers: fetchHeadersFor(current),
      redirect: "manual",
      signal,
    });
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || location === null) {
      return { response, pageUrl: current.toString() };
    }
    await response.body?.cancel();
    current = new URL(location, current);
  }
  return null;
}

/** ホストに応じた取得ヘッダー。X だけクローラ UA にする */
function fetchHeadersFor(url: URL): Readonly<Record<string, string>> {
  if (!TWITTER_HOSTS.has(url.hostname.toLowerCase())) {
    return FETCH_HEADERS;
  }
  return { ...FETCH_HEADERS, "User-Agent": TWITTERBOT_USER_AGENT };
}

/** 空のメタタグは未設定と同じ扱いにする */
function emptyToNull(value: string | undefined): string | null {
  if (value === undefined || value.length === 0) {
    return null;
  }
  return value;
}

/** 本文を上限バイト数まで読み、残りは捨てる */
async function readTextUpTo(response: Response, maxBytes: number): Promise<string> {
  if (response.body === null) {
    return "";
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  while (bytes < maxBytes) {
    const { done, value } = await reader.read();
    if (done) {
      return text + decoder.decode();
    }
    bytes += value.byteLength;
    text += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  return text + decoder.decode();
}

/** <meta property|name="..." content="..."> を属性の順序に依らず抽出する（最初に現れた値を採用） */
function extractMetaTags(html: string): Map<string, string> {
  const result = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const key = attributeOf(tag, "property") ?? attributeOf(tag, "name");
    const content = attributeOf(tag, "content");
    if (key !== null && content !== null && !result.has(key.toLowerCase())) {
      result.set(key.toLowerCase(), decodeEntities(content.trim()));
    }
  }
  return result;
}

function attributeOf(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);
  return match === null ? null : (match[1] ?? match[2] ?? null);
}

/**
 * X の複数画像投稿は og:image が合成プレビューになり、カード枠ではほぼ見えない
 * HTML に含まれる先頭の投稿画像を 1 枚使う
 */
function extractTwitterMediaImage(html: string, pageUrl: string): string | undefined {
  let hostname: string;
  try {
    hostname = new URL(pageUrl).hostname.toLowerCase();
  } catch {
    return undefined;
  }
  if (!TWITTER_HOSTS.has(hostname)) {
    return undefined;
  }
  const match = /https:\/\/pbs\.twimg\.com\/media\/[A-Za-z0-9_-]+(?:\?[^"'\\\s]*)?/i.exec(html);
  if (match === null) {
    return undefined;
  }
  try {
    const imageUrl = new URL(decodeEntities(match[0]));
    if (!imageUrl.searchParams.has("format")) {
      imageUrl.searchParams.set("format", "jpg");
    }
    imageUrl.searchParams.set("name", "large");
    return imageUrl.toString();
  } catch {
    return undefined;
  }
}

/**
 * og:image が無いページ向けの代替画像
 * 1. <link rel="image_src">（古い共有用の慣習）
 * 2. Amazon の商品ページの主画像（og:image を出さず、<img id="landingImage"> に高解像度版を持つ）
 */
function extractFallbackImage(html: string): string | undefined {
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    if (attributeOf(tag, "rel")?.toLowerCase() === "image_src") {
      const href = attributeOf(tag, "href");
      if (href !== null) return decodeEntities(href);
    }
  }

  const landing = /<img\b[^>]*\bid\s*=\s*["']landingImage["'][^>]*>/i.exec(html)?.[0];
  if (landing !== undefined) {
    const hires = attributeOf(landing, "data-old-hires");
    if (hires !== null && hires.length > 0) return decodeEntities(hires);
    // data-a-dynamic-image は {"URL":[幅,高さ], ...} の JSON（属性内なので &quot; でエスケープされている）
    const dynamic = attributeOf(landing, "data-a-dynamic-image");
    const first = dynamic !== null ? /https?:\/\/[^"&]+/.exec(decodeEntities(dynamic))?.[0] : undefined;
    if (first !== undefined) return first;
    const src = attributeOf(landing, "src");
    if (src !== null && !src.startsWith("data:")) return decodeEntities(src);
  }
  return undefined;
}

/** og:title が無いページ向けの最終手段 */
function extractDocumentTitle(html: string): string | undefined {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (match === null) {
    return undefined;
  }
  return decodeEntities(match[1].replace(/<[^>]+>/g, "").trim());
}

function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** og:image が相対パスの場合はページ URL を基準に解決する */
function resolveUrl(target: string, base: string): string | null {
  try {
    const resolved = new URL(target, base);
    // 利用者が入力したページ由来の値のため、data: や javascript: などは捨てる
    if (!ALLOWED_PROTOCOLS.has(resolved.protocol)) {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}
