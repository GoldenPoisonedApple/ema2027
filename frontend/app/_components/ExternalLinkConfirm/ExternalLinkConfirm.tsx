"use client";

import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "../Dialog/Dialog";
import styles from "./ExternalLinkConfirm.module.css";

type Props = {
  readonly href: string;
  readonly className?: string;
  readonly children: ReactNode;
};

/**
 * 利用者が入力した外部 URL へのリンク
 * 見た目と違う先へ飛ばされるのを防ぐため、クリック時に移動先の URL を見せて確認してから新しいタブで開く
 *
 * ダイアログはリンクの子にするとダイアログ内のクリックがリンクに伝わるため兄弟に置き、
 * 絵馬の 3D 回転の中から出すため body へポータルする
 */
export function ExternalLinkConfirm({ href, className, children }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || dialog === null) return;
    dialog.showModal();
    const handleClose = () => setIsOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [isOpen]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setIsOpen(true);
  };

  const close = () => dialogRef.current?.close();

  return (
    <>
      <a className={className} href={href} target="_blank" rel="noopener noreferrer" onClick={handleClick}>
        {children}
      </a>
      {isOpen &&
        createPortal(
          <Dialog ref={dialogRef} title="外部サイトへ移動します">
            <p className={styles.lead}>次の URL を新しいタブで開きます。よろしいですか。</p>
            <p className={styles.url}>{href}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={close}>
                やめる
              </button>
              <a
                className={styles.primary}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={close}
              >
                開く
              </a>
            </div>
          </Dialog>,
          document.body,
        )}
    </>
  );
}
