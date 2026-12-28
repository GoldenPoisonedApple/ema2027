import type { ReactNode } from "react";
import type { Ema } from "@/src/domain/ema/Ema";
import { classNames } from "../../_lib/classNames";
import { formatDateTime } from "../../_lib/formatDateTime";
import { BestBuyPreview } from "./BestBuyPreview";
import styles from "./EmaCard.module.css";
import { EmaFlipper } from "./EmaFlipper";

type Props = {
  readonly ema: Ema;
  /**
   * カード全面に重ねる操作要素（自分の絵馬の書き直しボタンなど）
   * 裏返しをカード全面のクリックに割り当てたため、現在は「あなたの絵馬」バッジの位置に表裏両面で置く
   */
  readonly action?: ReactNode;
};

/**
 * 絵馬 1 枚
 * 上部を三角にした五角形で、横幅固定・縦幅は内容に応じて伸び、カード内でスクロールさせない
 * 裏にベストバイが書かれている絵馬は、クリックで裏返して説明と URL を見られる
 */
export function EmaCard({ ema, action }: Props) {
  const badge = ema.isMine && (action ?? <p className={styles.badge}>あなたの絵馬</p>);
  const meta = (
    <footer className={styles.meta}>
      <span className={styles.author}>{ema.author.value}</span>
      <time className={styles.time} dateTime={ema.updatedAt.toISOString()}>
        {formatDateTime(ema.updatedAt)}
      </time>
    </footer>
  );

  const front = (
    <>
      <span className={styles.hole} aria-hidden="true" />
      <div className={styles.topRow}>
        {badge}
        {ema.canFlip() && (
          <p className={styles.flipHint} aria-hidden="true">
            裏にベストバイあり
          </p>
        )}
      </div>
      <p className={styles.content}>{ema.content.value}</p>
      {meta}
    </>
  );

  const { description, url } = ema.bestBuy;
  const back = ema.canFlip() ? (
    <>
      <span className={styles.hole} aria-hidden="true" />
      {badge}
      <p className={styles.bestBuyHeading}>今年のベストバイ</p>
      {!description.isEmpty() && <p className={styles.bestBuyDescription}>{description.value}</p>}
      {url.isLinkable() && (
        <div className={styles.bestBuyLink}>
          <BestBuyPreview url={url.value} />
        </div>
      )}
      {meta}
    </>
  ) : undefined;

  return (
    <EmaFlipper className={classNames(styles.card, ema.isMine && styles.mine)} front={front} back={back} />
  );
}
