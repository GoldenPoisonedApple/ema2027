"use client";

import { type ReactNode, createContext, use, useEffect, useRef, useState } from "react";
import { classNames } from "../../_lib/classNames";
import styles from "./EmaCard.module.css";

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
  const frontButtonRef = useRef<HTMLButtonElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  // 操作した面は inert になりフォーカスが失われるため、表示された面のボタンへ移す
  const shouldMoveFocus = useRef(false);

  useEffect(() => {
    if (!shouldMoveFocus.current) return;
    shouldMoveFocus.current = false;
    (isFlipped ? backButtonRef : frontButtonRef).current?.focus({ preventScroll: true });
  }, [isFlipped]);

  const flip = () => {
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
      <article className={classNames(className, styles.flippable, isFlipped && styles.flipped)}>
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
