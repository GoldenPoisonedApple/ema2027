"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLinkConfirm } from "../ExternalLinkConfirm/ExternalLinkConfirm";
import styles from "./BestBuyPreview.module.css";
import { useEmaFlip } from "./EmaFlipper";

/** /api/ogp の応答（表示に使う項目のみ） */
type OgpPreview = {
  readonly title: string;
  readonly description: string | null;
  readonly image: string | null;
  readonly siteName: string | null;
};

type Props = {
  readonly url: string;
};

type ImageStatus = "loading" | "loaded" | "error";

/**
 * OGP 画像
 * 外部ホストの画像はメタデータより遅れて届くことがあるため、枠を先に確保して Loading を出す
 * 失敗したら枠ごと消し、画像なしのカードと同じ並びに戻す
 * 裏面を開いた時点で枠は見えている。lazy のままだと読み込み開始まで Loading が残る
 */
/** これより短い待ちでは文字を出さない。キャッシュ済み画像の点滅を避ける */
const IMAGE_LOADING_LABEL_DELAY_MS = 200;

function OgpImage({ src }: { readonly src: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<ImageStatus>("loading");
  const [showLabel, setShowLabel] = useState(false);

  useEffect(() => {
    const image = ref.current;
    // キャッシュ済みは onLoad を付けるより先に complete になる
    if (image?.complete) {
      setStatus(image.naturalWidth > 0 ? "loaded" : "error");
    }
  }, [src]);

  useEffect(() => {
    if (status !== "loading") return;
    const timer = window.setTimeout(() => setShowLabel(true), IMAGE_LOADING_LABEL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  if (status === "error") return null;

  return (
    <span className={styles.imageSlot}>
      {/* 任意の外部ホストの画像を表示するため next/image（remotePatterns の列挙が必要）は使わない */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        className={styles.image}
        src={src}
        alt=""
        loading="eager"
        referrerPolicy="no-referrer"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
      />
      {status === "loading" && showLabel && (
        <span className={styles.imageLoading} role="status">
          Loading
        </span>
      )}
    </span>
  );
}

/** /api/ogp の固定窓（秒）。Retry-After が秒として読めないときの待ちにも使う */
const OGP_RATE_LIMIT_WINDOW_SECONDS = 60;
/** 429 の再取得回数。これを超えて制限が続く場合は URL 表示に切り替える */
const OGP_RATE_LIMIT_MAX_RETRIES = 3;

/**
 * ベストバイの URL を OGP カードで表示する
 * 一覧の全件で取得すると重いため、絵馬を初めて裏返したときにだけ取得する
 * 取得中は枠内に Loading を表示する
 * 画像だけ遅いときは、画像の位置に Loading を出す
 * レート制限（429）のあいだは結果を確定せず、Retry-After のあと再取得する。それまでは Loading のまま
 * 再取得しても制限が続く場合は打ち切り、URL をそのままリンクとして表示する
 * 取得できない場合は URL をそのままリンクとして表示する
 * いずれのリンクも移動先の URL を確認してから開く
 */
export function BestBuyPreview({ url }: Props) {
  const { hasFlipped } = useEmaFlip();
  // 書き直しで URL が変わった場合に古い結果を使わないよう、取得元の URL と組で持つ
  const [result, setResult] = useState<{ readonly url: string; readonly ogp: OgpPreview | null } | null>(
    null,
  );

  useEffect(() => {
    if (!hasFlipped) return;
    const controller = new AbortController();
    let retryTimer: number | undefined;
    let cancelled = false;
    let rateLimitRetries = 0;

    const load = () => {
      fetch(`/api/ogp?url=${encodeURIComponent(url)}`, { signal: controller.signal })
        .then((response) => {
          if (cancelled) return;
          // 429 を OGP 不在として保存すると、窓が空いてもこの表示のあいだ再取得されない
          if (response.status === 429) {
            if (rateLimitRetries >= OGP_RATE_LIMIT_MAX_RETRIES) {
              setResult({ url, ogp: null });
              return;
            }
            rateLimitRetries += 1;
            const header = response.headers.get("Retry-After");
            const seconds = header === null ? Number.NaN : Number(header);
            // 秒として読めない値は窓の長さだけ待つ。短い待ちだと制限中に再送し続ける
            const waitSeconds =
              Number.isFinite(seconds) && seconds >= 1
                ? Math.min(seconds, OGP_RATE_LIMIT_WINDOW_SECONDS)
                : OGP_RATE_LIMIT_WINDOW_SECONDS;
            retryTimer = window.setTimeout(load, waitSeconds * 1000);
            return;
          }
          if (!response.ok) {
            setResult({ url, ogp: null });
            return;
          }
          return (response.json() as Promise<OgpPreview | null>).then((ogp) => {
            if (!cancelled) setResult({ url, ogp });
          });
        })
        .catch(() => {
          if (!cancelled && !controller.signal.aborted) setResult({ url, ogp: null });
        });
    };

    load();
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(retryTimer);
    };
  }, [hasFlipped, url]);

  if (result === null || result.url !== url) {
    return (
      <div className={styles.loading} role="status" aria-live="polite">
        Loading
      </div>
    );
  }

  const { ogp } = result;
  if (ogp === null) {
    return (
      <ExternalLinkConfirm className={styles.fallback} href={url}>
        {url}
      </ExternalLinkConfirm>
    );
  }

  return (
    <ExternalLinkConfirm className={styles.card} href={url}>
      {ogp.image !== null && <OgpImage key={ogp.image} src={ogp.image} />}
      <span className={styles.body}>
        {ogp.siteName !== null && <span className={styles.siteName}>{ogp.siteName}</span>}
        <span className={styles.title}>{ogp.title}</span>
        {ogp.description !== null && <span className={styles.description}>{ogp.description}</span>}
      </span>
    </ExternalLinkConfirm>
  );
}
