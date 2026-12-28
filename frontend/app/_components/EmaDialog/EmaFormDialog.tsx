"use client";

import { type Ref, useActionState, useEffect, useId, useState, useTransition } from "react";
import { deleteEmaAction, saveEmaAction } from "@/app/_actions/ema";
import { INITIAL_SAVE_EMA_FORM_STATE } from "@/app/_actions/emaActionState";
import { BestBuyDescription } from "@/src/domain/ema/BestBuyDescription";
import { BestBuyUrl } from "@/src/domain/ema/BestBuyUrl";
import type { EmaDraft } from "@/src/domain/ema/Ema";
import { EmaContent } from "@/src/domain/ema/EmaContent";
import { UserName } from "@/src/domain/ema/UserName";
import { classNames } from "../../_lib/classNames";
import { Dialog } from "../Dialog/Dialog";
import styles from "./EmaFormDialog.module.css";

type Props = {
  readonly ref: Ref<HTMLDialogElement>;
  /** 開いた回数 フォームの key に使い、開くたびに初期状態へ戻す */
  readonly session: number;
  readonly myDraft: EmaDraft | null;
  readonly onClose: () => void;
};

export function EmaFormDialog({ ref, session, myDraft, onClose }: Props) {
  return (
    <Dialog ref={ref} title={myDraft !== null ? "絵馬を書き直す" : "絵馬を奉納する"}>
      <EmaForm key={session} myDraft={myDraft} onClose={onClose} />
    </Dialog>
  );
}

type EmaFormProps = {
  readonly myDraft: EmaDraft | null;
  readonly onClose: () => void;
};

function EmaForm({ myDraft, onClose }: EmaFormProps) {
  const [state, formAction, isSaving] = useActionState(saveEmaAction, INITIAL_SAVE_EMA_FORM_STATE);
  const [userName, setUserName] = useState(myDraft?.userName ?? "名無し");
  const [content, setContent] = useState(myDraft?.content ?? "");
  const [bestBuyDescription, setBestBuyDescription] = useState(myDraft?.bestBuyDescription ?? "");
  const [bestBuyUrl, setBestBuyUrl] = useState(myDraft?.bestBuyUrl ?? "");
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  const userNameId = useId();
  const contentId = useId();
  const bestBuyDescriptionId = useId();
  const bestBuyUrlId = useId();

  useEffect(() => {
    if (state.status === "success") {
      onClose();
    }
  }, [state, onClose]);

  const isBusy = isSaving || isDeleting;
  const userNameLength = UserName.countLength(userName);
  const contentLength = EmaContent.countLength(content);
  const isUserNameOver = userNameLength > UserName.MAX_LENGTH;
  const isContentOver = contentLength > EmaContent.MAX_LENGTH;
  const bestBuyDescriptionLength = BestBuyDescription.countLength(bestBuyDescription);
  const isBestBuyDescriptionOver = bestBuyDescriptionLength > BestBuyDescription.MAX_LENGTH;
  const isBestBuyUrlOver = bestBuyUrl.trim().length > BestBuyUrl.MAX_LENGTH;
  const canSubmit =
    !isBusy &&
    userNameLength > 0 &&
    contentLength > 0 &&
    !isUserNameOver &&
    !isContentOver &&
    !isBestBuyDescriptionOver &&
    !isBestBuyUrlOver;

  const fieldErrors = state.status === "error" ? state.fieldErrors : {};
  const message = deleteError ?? (state.status === "error" ? state.message : null);

  const handleDelete = () => {
    setDeleteError(null);
    startDeleting(async () => {
      const result = await deleteEmaAction();
      if (result.ok) {
        onClose();
      } else {
        setDeleteError(result.message);
        setIsConfirmingDelete(false);
      }
    });
  };

  return (
    <form action={formAction} className={styles.form}>
      {message !== null && (
        <p className={styles.alert} role="alert">
          {message}
        </p>
      )}

      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label htmlFor={userNameId} className={styles.label}>
            名前
          </label>
          <span className={classNames(styles.counter, isUserNameOver && styles.counterOver)}>
            {userNameLength} / {UserName.MAX_LENGTH}
          </span>
        </div>
        <input
          id={userNameId}
          name="user_name"
          type="text"
          className={styles.input}
          value={userName}
          onChange={(event) => setUserName(event.target.value)}
          autoComplete="nickname"
          required
          disabled={isBusy}
          aria-invalid={isUserNameOver || fieldErrors.userName !== undefined}
          aria-describedby={fieldErrors.userName !== undefined ? `${userNameId}-error` : undefined}
        />
        {fieldErrors.userName !== undefined && (
          <p id={`${userNameId}-error`} className={styles.fieldError}>
            {fieldErrors.userName}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label htmlFor={contentId} className={styles.label}>
            内容
          </label>
          <span className={classNames(styles.counter, isContentOver && styles.counterOver)}>
            {contentLength} / {EmaContent.MAX_LENGTH}
          </span>
        </div>
        <textarea
          id={contentId}
          name="content"
          className={classNames(styles.input, styles.textarea)}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={4}
          required
          disabled={isBusy}
          aria-invalid={isContentOver || fieldErrors.content !== undefined}
          aria-describedby={fieldErrors.content !== undefined ? `${contentId}-error` : undefined}
        />
        {fieldErrors.content !== undefined && (
          <p id={`${contentId}-error`} className={styles.fieldError}>
            {fieldErrors.content}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label htmlFor={bestBuyDescriptionId} className={styles.label}>
            今年のベストバイ
            <span className={styles.optional}>任意</span>
          </label>
          <span className={classNames(styles.counter, isBestBuyDescriptionOver && styles.counterOver)}>
            {bestBuyDescriptionLength} / {BestBuyDescription.MAX_LENGTH}
          </span>
        </div>
        <textarea
          id={bestBuyDescriptionId}
          name="bestbuy_description"
          className={classNames(styles.input, styles.textarea, styles.textareaShort)}
          value={bestBuyDescription}
          onChange={(event) => setBestBuyDescription(event.target.value)}
          rows={2}
          disabled={isBusy}
          aria-invalid={isBestBuyDescriptionOver || fieldErrors.bestBuyDescription !== undefined}
          aria-describedby={
            fieldErrors.bestBuyDescription !== undefined ? `${bestBuyDescriptionId}-error` : undefined
          }
        />
        {fieldErrors.bestBuyDescription !== undefined && (
          <p id={`${bestBuyDescriptionId}-error`} className={styles.fieldError}>
            {fieldErrors.bestBuyDescription}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <div className={styles.labelRow}>
          <label htmlFor={bestBuyUrlId} className={styles.label}>
            URL
            <span className={styles.optional}>任意</span>
          </label>
        </div>
        <input
          id={bestBuyUrlId}
          name="bestbuy_url"
          type="url"
          inputMode="url"
          className={styles.input}
          value={bestBuyUrl}
          onChange={(event) => setBestBuyUrl(event.target.value)}
          placeholder="https://"
          autoComplete="url"
          disabled={isBusy}
          aria-invalid={isBestBuyUrlOver || fieldErrors.bestBuyUrl !== undefined}
          aria-describedby={fieldErrors.bestBuyUrl !== undefined ? `${bestBuyUrlId}-error` : undefined}
        />
        {fieldErrors.bestBuyUrl !== undefined && (
          <p id={`${bestBuyUrlId}-error`} className={styles.fieldError}>
            {fieldErrors.bestBuyUrl}
          </p>
        )}
      </div>

      <p className={styles.caution}>※ 全世界公開なので個人情報は書かない方がいいと思います</p>

      {isConfirmingDelete ? (
        <div className={styles.confirm} role="group" aria-label="取り下げの確認">
          <p className={styles.confirmText}>この絵馬を取り下げます。よろしいですか。</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => setIsConfirmingDelete(false)}
              disabled={isDeleting}
            >
              やめる
            </button>
            <button type="button" className={styles.danger} onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "取り下げ中…" : "取り下げる"}
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          {myDraft !== null && (
            <button
              type="button"
              className={classNames(styles.dangerOutline, styles.pushLeft)}
              onClick={() => setIsConfirmingDelete(true)}
              disabled={isBusy}
            >
              取り下げる
            </button>
          )}
          <button type="button" className={styles.secondary} onClick={onClose} disabled={isBusy}>
            やめる
          </button>
          <button type="submit" className={styles.primary} disabled={!canSubmit}>
            {isSaving ? "奉納中…" : myDraft !== null ? "書き直す" : "奉納する"}
          </button>
        </div>
      )}
    </form>
  );
}
