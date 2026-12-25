import "server-only";

import { cacheLife } from "next/cache";

/** リンク先ページの OGP 情報 */
export type Ogp = {
  readonly url: string;
  readonly title: string;
  readonly description: string | null;
  readonly image: string | null;
  readonly siteName: string | null;
};

const FETCH_TIMEOUT_MS = 5_000;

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
    const response = await fetch(url, {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const meta = extractMetaTags(await response.text());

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
    return new URL(target, base).toString();
  } catch {
    return null;
  }
}
