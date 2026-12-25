"use client";

import { type ReactNode, useRef } from "react";
import { Dialog } from "../Dialog/Dialog";

type Props = {
  readonly triggerClassName?: string;
  /** 本文はサーバー側で描画したものを受け取り、クライアントには開閉だけを持たせる */
  readonly children: ReactNode;
};

export function PrivacyPolicyDialog({ triggerClassName, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => dialogRef.current?.showModal()}>
        プライバシーポリシー
      </button>
      <Dialog ref={dialogRef} title="プライバシーポリシー">
        {children}
      </Dialog>
    </>
  );
}
