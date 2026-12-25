"use client";

import { useEmaDialog } from "./EmaDialogProvider";
import styles from "./MyEmaCardTrigger.module.css";

/**
 * 自分の絵馬のカード全面に重ねる書き直しボタン
 * カード（article）自体をボタンにすると不正な入れ子になるため、重ねて配置する
 */
export function MyEmaCardTrigger() {
  const { openForm } = useEmaDialog();

  return (
    <button type="button" className={styles.trigger} onClick={openForm}>
      <span className="visually-hidden">自分の絵馬を書き直す</span>
    </button>
  );
}
