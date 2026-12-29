"use client";

import { type ReactNode, createContext, use, useCallback, useEffect, useRef, useState } from "react";
import { classNames } from "../../_lib/classNames";
import styles from "./EmaCard.module.css";
import { FLIP_HINT_EVENT, HINT_FLIP_MS, HINT_HOLD_MS, settleFlipHint } from "./flipHint";

type EmaFlipContextValue = {
  /** 一度でも裏返したか（裏面の内容を遅延取得するきっかけに使う） */
  readonly hasFlipped: boolean;
};

const EmaFlipContext = createContext<EmaFlipContextValue>({ hasFlipped: false });

export function useEmaFlip(): EmaFlipContextValue {
  return use(EmaFlipContext);
}

type Props = {
  readonly className: string;
  readonly front: ReactNode;
  /** 裏面 未指定なら裏返せない絵馬として表面だけを描画する */
  readonly back?: ReactNode;
};

/**
 * 絵馬の表裏を 3D で回転させて切り替える
 * 面ごとに全面の裏返しボタンを敷き、バッジやリンクはその上に重ねてボタンより優先させる
 * 回転中の要素は重ね合わせの文脈を作るため、ボタンを面の外に置くと面の中の要素より上に来てしまう
 */
export function EmaFlipper({ className, front, back }: Props) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [hasFlipped, setHasFlipped] = useState(false);
  const [isHinting, setIsHinting] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const frontButtonRef = useRef<HTMLButtonElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const hintTimersRef = useRef<number[]>([]);
  const isHintingRef = useRef(false);
  // 操作した面は inert になりフォーカスが失われるため、表示された面のボタンへ移す
  const shouldMoveFocus = useRef(false);

  const clearHintTimers = useCallback(() => {
    for (const timerId of hintTimersRef.current) {
      window.clearTimeout(timerId);
    }
    hintTimersRef.current = [];
  }, []);

  const stopHint = useCallback(() => {
    clearHintTimers();
    isHintingRef.current = false;
    setIsHinting(false);
  }, [clearHintTimers]);

  useEffect(() => {
    if (!shouldMoveFocus.current) return;
    shouldMoveFocus.current = false;
    (isFlipped ? backButtonRef : frontButtonRef).current?.focus({ preventScroll: true });
  }, [isFlipped]);

  const canFlip = back !== undefined;

  useEffect(() => {
    const article = articleRef.current;
    if (article === null || !canFlip) return;

    const playHint = () => {
      stopHint();
      isHintingRef.current = true;
      setIsHinting(true);
      // 案内の回転ではフォーカスを奪わない
      shouldMoveFocus.current = false;
      setHasFlipped(true);
      setIsFlipped(true);

      const restoreTimer = window.setTimeout(() => {
        setIsFlipped(false);
        const finishTimer = window.setTimeout(() => {
          stopHint();
        }, HINT_FLIP_MS);
        hintTimersRef.current.push(finishTimer);
      }, HINT_FLIP_MS + HINT_HOLD_MS);
      hintTimersRef.current.push(restoreTimer);
    };

    article.addEventListener(FLIP_HINT_EVENT, playHint);
    return () => {
      article.removeEventListener(FLIP_HINT_EVENT, playHint);
      if (isHintingRef.current) {
        stopHint();
        setIsFlipped(false);
      } else {
        clearHintTimers();
      }
    };
  }, [canFlip, clearHintTimers, stopHint]);

  const flip = () => {
    // 自分で裏返したあとは、案内の自動再生をしない
    settleFlipHint();
    // 案内の途中で触られたら、以降は閲覧者の操作に任せる
    if (isHintingRef.current) {
      stopHint();
    }
    shouldMoveFocus.current = true;
    setIsFlipped((current) => !current);
    setHasFlipped(true);
  };

  if (back === undefined) {
    return (
      <article className={className}>
        <div className={styles.inner}>
          <div className={styles.face}>{front}</div>
        </div>
      </article>
    );
  }

  return (
    <EmaFlipContext value={{ hasFlipped }}>
      <article
        ref={articleRef}
        className={classNames(className, styles.flippable, isFlipped && styles.flipped, isHinting && styles.hinting)}
        data-flippable=""
      >
        <div className={styles.inner}>
          <div className={classNames(styles.face, styles.front)} inert={isFlipped}>
            <button ref={frontButtonRef} type="button" className={styles.flipButton} onClick={flip}>
              <span className="visually-hidden">裏返してベストバイを見る</span>
            </button>
            {front}
          </div>
          <div className={classNames(styles.face, styles.back)} inert={!isFlipped}>
            <button ref={backButtonRef} type="button" className={styles.flipButton} onClick={flip}>
              <span className="visually-hidden">表に戻す</span>
            </button>
            {back}
          </div>
        </div>
      </article>
    </EmaFlipContext>
  );
}
