"use client";

import { type ReactNode, type Ref, useId } from "react";
import styles from "./Dialog.module.css";

type Props = {
  readonly ref: Ref<HTMLDialogElement>;
  readonly title: string;
  readonly children: ReactNode;
};

/**
 * モーダルダイアログの共通枠
 * ネイティブの <dialog> を showModal() で開く前提で、Esc・フォーカス制御はブラウザに任せる
 */
export function Dialog({ ref, title, children }: Props) {
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onMouseDown={(event) => {
        // 背景（::backdrop）の押下のみで閉じる。パネル内から始まったドラッグでは閉じない
        if (event.target === event.currentTarget) {
          event.currentTarget.close();
        }
      }}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button
            type="button"
            className={styles.close}
            aria-label="閉じる"
            onClick={(event) => event.currentTarget.closest("dialog")?.close()}
          >
            ×
          </button>
        </header>
        <div className={styles.body}>{children}</div>
      </div>
    </dialog>
  );
}
