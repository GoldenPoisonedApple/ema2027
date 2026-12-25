import Image from "next/image";
import styles from "./CornerIcons.module.css";

/**
 * ページ上端の左右に添える装飾アイコン（左: ヒツジ、右: 鏡餅）
 * ページ上端に絶対配置し、スクロールに合わせて流れる
 * ファーストビューに入るため遅延読み込みは無効にする
 */
export function CornerIcons() {
  return (
    <div className={styles.icons} aria-hidden="true">
      <Image className={styles.left} src="/ヒツジアイコン.svg" alt="" width={512} height={512} loading="eager" />
      <Image
        className={styles.right}
        src="/新年に鏡モチのフリーアイコン.svg"
        alt=""
        width={512}
        height={512}
        loading="eager"
      />
    </div>
  );
}
