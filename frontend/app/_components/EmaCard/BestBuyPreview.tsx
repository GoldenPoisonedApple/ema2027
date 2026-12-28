"use client";

import { useEffect, useState } from "react";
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

/**
 * ベストバイの URL を OGP カードで表示する
 * 一覧の全件で取得すると重いため、絵馬を初めて裏返したときにだけ取得する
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
    fetch(`/api/ogp?url=${encodeURIComponent(url)}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<OgpPreview | null>) : null))
      .then((ogp) => setResult({ url, ogp }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ url, ogp: null });
      });
    return () => controller.abort();
  }, [hasFlipped, url]);

  if (result === null || result.url !== url) {
    return (
      <div className={styles.skeleton} role="status">
        <span className="visually-hidden">リンク先を読み込んでいます</span>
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
      {ogp.image !== null && (
        // 任意の外部ホストの画像を表示するため next/image（remotePatterns の列挙が必要）は使わない
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.image} src={ogp.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
      )}
      <span className={styles.body}>
        {ogp.siteName !== null && <span className={styles.siteName}>{ogp.siteName}</span>}
        <span className={styles.title}>{ogp.title}</span>
        {ogp.description !== null && <span className={styles.description}>{ogp.description}</span>}
      </span>
    </ExternalLinkConfirm>
  );
}
