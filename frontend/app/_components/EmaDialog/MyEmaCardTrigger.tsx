"use client";

import { useEmaDialog } from "./EmaDialogProvider";
import styles from "./MyEmaCardTrigger.module.css";

/**
 * 自分の絵馬のカード全面に重ねる書き直しボタン
 * カード（article）自体をボタンにすると不正な入れ子になるため、重ねて配置する
 *
 * カード全面のクリックは裏返しに割り当てたため、現在は「あなたの絵馬」バッジをボタンにしている
 * 裏返しボタンより上に重ね、表裏の両面に置く
 * 文字だけでは押せることが伝わりにくいため、ペンのアイコンとボタンらしい枠で示す
 */
export function MyEmaCardTrigger() {
  const { openForm } = useEmaDialog();

  return (
    <button type="button" className={styles.trigger} onClick={openForm}>
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path
          d="M11.3 1.7a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3l-8 8-3.3.9.9-3.3 7.4-7.6Zm-1 2.4L4.6 9.8l-.4 1.5 1.5-.4 5.7-5.7-1.1-1.1Z"
          fill="currentColor"
        />
      </svg>
      あなたの絵馬
      <span className="visually-hidden">を書き直す</span>
    </button>
  );
}
