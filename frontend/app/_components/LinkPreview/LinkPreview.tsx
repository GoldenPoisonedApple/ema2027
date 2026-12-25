import { fetchOgp } from "@/src/infrastructure/ogp/fetchOgp";
import styles from "./LinkPreview.module.css";

type Props = {
  readonly url: string;
};

/**
 * リンク先の OGP をカードで表示する
 * OGP を取得できない場合は通常のリンクとして表示する
 */
export async function LinkPreview({ url }: Props) {
  const ogp = await fetchOgp(url);

  if (ogp === null) {
    return (
      <a className={styles.fallback} href={url} target="_blank" rel="noopener noreferrer">
        {url}
      </a>
    );
  }

  return (
    <a className={styles.card} href={url} target="_blank" rel="noopener noreferrer">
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
    </a>
  );
}
