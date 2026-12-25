import type { ReactNode } from "react";
import type { Ema } from "@/src/domain/ema/Ema";
import { classNames } from "../../_lib/classNames";
import { formatDateTime } from "../../_lib/formatDateTime";
import styles from "./EmaCard.module.css";

type Props = {
  readonly ema: Ema;
  /** カード全面に重ねる操作要素（自分の絵馬の書き直しボタンなど） */
  readonly action?: ReactNode;
};

/**
 * 絵馬 1 枚
 * 横幅固定・縦幅は内容に応じて伸び、カード内でスクロールさせない
 */
export function EmaCard({ ema, action }: Props) {
  return (
    <article className={classNames(styles.card, ema.isMine && styles.mine)}>
      <svg className={styles.roof} viewBox="0 0 240 28" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="0,27 120,4 240,27" />
      </svg>
      <span className={styles.hole} aria-hidden="true" />

      {ema.isMine && <p className={styles.badge}>あなたの絵馬</p>}

      <p className={styles.content}>{ema.content.value}</p>

      <footer className={styles.meta}>
        <span className={styles.author}>{ema.author.value}</span>
        <time className={styles.time} dateTime={ema.updatedAt.toISOString()}>
          {formatDateTime(ema.updatedAt)}
          {ema.isEdited() && "（書き直し）"}
        </time>
      </footer>

      {action}
    </article>
  );
}
