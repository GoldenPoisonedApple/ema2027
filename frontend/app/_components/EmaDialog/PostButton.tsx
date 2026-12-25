"use client";

import { useEmaDialog } from "./EmaDialogProvider";
import styles from "./PostButton.module.css";

/** 画面右下に固定する奉納ボタン */
export function PostButton() {
  const { hasMine, openForm } = useEmaDialog();

  return (
    <button type="button" className={styles.button} onClick={openForm}>
      <svg className={styles.icon} viewBox="0 0 40 36" aria-hidden="true">
        <path d="M2 12 L20 2 L38 12 V34 H2 Z" />
        <circle cx="20" cy="9" r="1.8" />
        <path d="M10 20 H30 M10 26 H24" />
      </svg>
      <span className={styles.label}>{hasMine ? "書き直す" : "奉納する"}</span>
    </button>
  );
}
