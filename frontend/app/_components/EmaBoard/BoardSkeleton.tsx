import styles from "./EmaBoard.module.css";

/** 高さの異なる仮カードで、段組みの雰囲気を保ったまま読み込みを待つ */
const PLACEHOLDER_HEIGHTS = [168, 212, 150, 190, 236, 172, 204, 158];

export function BoardSkeleton() {
  return (
    <div role="status">
      <span className="visually-hidden">絵馬を読み込んでいます</span>
      <ul className={styles.skeletonGrid} aria-hidden="true">
        {PLACEHOLDER_HEIGHTS.map((height, index) => (
          <li key={index} className={styles.skeletonItem}>
            <div className={styles.skeletonCard} style={{ height }} />
          </li>
        ))}
      </ul>
    </div>
  );
}
