"use client";

import { useEmaDialog } from "./EmaDialogProvider";
import styles from "./MyEmaCardTrigger.module.css";

/**
 * 自分の絵馬のカード全面に重ねる書き直しボタン
 * カード（article）自体をボタンにすると不正な入れ子になるため、重ねて配置する
 *
 * カード全面のクリックは裏返しに割り当てたため、現在は「あなたの絵馬」バッジをボタンにしている
 * 裏返しボタンより上に重ね、表裏の両面に置く
 */
export function MyEmaCardTrigger() {
  const { openForm } = useEmaDialog();

  return (
    <button type="button" className={styles.trigger} onClick={openForm}>
      あなたの絵馬
      <span className="visually-hidden">を書き直す</span>
    </button>
  );
}
