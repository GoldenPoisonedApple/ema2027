import styles from "./Opening.module.css";

/**
 * 読み込み時のオープニング演出
 * CSS アニメーションのみで完結させ、JS を送らない
 * サーバーツリー上で同じ要素として残るため、自動更新や奉納後の再描画では再生されない
 */
export function Opening() {
  return (
    <div className={styles.opening} data-opening="" aria-hidden="true">
      <div className={styles.inner}>
        <span className={styles.rule} />
        <p className={styles.title}>絵馬</p>
        <p className={styles.year}>2027年</p>
        <p className={styles.greeting}>丁未</p>
        <span className={styles.rule} />
      </div>
    </div>
  );
}
