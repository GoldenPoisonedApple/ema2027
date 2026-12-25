"use client";

import {
  type ReactNode,
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { EmaDraft } from "@/src/domain/ema/Ema";
import { EmaFormDialog } from "./EmaFormDialog";

type EmaDialogContextValue = {
  /** 閲覧者が既に奉納済みか（一覧の件数上限外にある場合は false） */
  readonly hasMine: boolean;
  readonly openForm: () => void;
};

const EmaDialogContext = createContext<EmaDialogContextValue | null>(null);

export function useEmaDialog(): EmaDialogContextValue {
  const context = use(EmaDialogContext);
  if (context === null) {
    throw new Error("useEmaDialog は EmaDialogProvider の内側で使ってください");
  }
  return context;
}

type Props = {
  readonly myDraft: EmaDraft | null;
  readonly children: ReactNode;
};

/**
 * 奉納フォームの開閉を共有する
 * 奉納ボタンと自分の絵馬のカードの双方から、同じダイアログを開く
 */
export function EmaDialogProvider({ myDraft, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // 開くたびに増やし、フォームを作り直して入力値とエラー表示を初期化する
  const [session, setSession] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (session > 0 && dialog !== null && !dialog.open) {
      dialog.showModal();
    }
  }, [session]);

  const openForm = useCallback(() => setSession((current) => current + 1), []);
  const closeForm = useCallback(() => dialogRef.current?.close(), []);

  const value = useMemo(() => ({ hasMine: myDraft !== null, openForm }), [myDraft, openForm]);

  return (
    <EmaDialogContext value={value}>
      {children}
      <EmaFormDialog ref={dialogRef} session={session} myDraft={myDraft} onClose={closeForm} />
    </EmaDialogContext>
  );
}
