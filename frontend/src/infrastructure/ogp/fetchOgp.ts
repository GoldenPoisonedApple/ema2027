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

const FETCH_TIMEOUT_MS = 5_000;
/** リダイレクト先も検査するため自前で追う。無限ループを避けるため回数を制限する */
const MAX_REDIRECTS = 3;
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
    const response = await fetchPublic(url);
    if (response === null || !response.ok) {
      return null;
    }
    const meta = extractMetaTags(await readTextUpTo(response, MAX_HTML_BYTES));

    const title = meta.get("og:title") ?? meta.get("twitter:title");
    if (title === undefined) {
      return null;
    }
    const image = meta.get("og:image") ?? meta.get("twitter:image");
    return {
      url,
      title,
      description: meta.get("og:description") ?? meta.get("description") ?? null,
      image: image !== undefined ? resolveUrl(image, url) : null,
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
async function fetchPublic(url: string): Promise<Response | null> {
  const signal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
  let current = new URL(url);
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    if (!ALLOWED_PROTOCOLS.has(current.protocol) || !(await isPublicHost(current))) {
      return null;
    }
    const response = await fetch(current, {
      headers: { Accept: "text/html" },
      redirect: "manual",
      signal,
    });
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || location === null) {
      return response;
    }
    await response.body?.cancel();
    current = new URL(location, current);
  }
  return null;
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
