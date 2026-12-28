"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { classNames } from "../../_lib/classNames";
import {
  advanceCombo,
  bleatText,
  bubbleDisplayDurationMs,
  IDLE_RESET_MS,
  MAX_BUBBLES,
} from "./sheepCombo";
import styles from "./SheepIcon.module.css";

type Bubble = {
  readonly id: number;
  readonly text: string;
};

type Props = {
  readonly className?: string;
};

/** 上限を超えた古い吹き出しを捨てる */
function appendBubble(current: ReadonlyArray<Bubble>, bubble: Bubble): ReadonlyArray<Bubble> {
  return [...current, bubble].slice(-MAX_BUBBLES);
}

/**
 * 左上のヒツジ。クリックで「メェ」を出し、連打で文言が伸びる
 * 音は出さず、吹き出しだけで反応する
 */
export function SheepIcon({ className }: Props) {
  const [bubbles, setBubbles] = useState<ReadonlyArray<Bubble>>([]);

  const lastClickAtRef = useRef<number | null>(null);
  const comboRef = useRef(0);
  const idleTimerRef = useRef<number | undefined>(undefined);
  const nextIdRef = useRef(1);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== undefined) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  const scheduleIdleReset = () => {
    if (idleTimerRef.current !== undefined) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      comboRef.current = 0;
      idleTimerRef.current = undefined;
    }, IDLE_RESET_MS);
  };

  const handleClick = () => {
    const now = Date.now();

    // 連打中は再描画前の state が古いので、コンボは ref で進める
    const comboNow = advanceCombo(comboRef.current, lastClickAtRef.current, now);
    comboRef.current = comboNow;
    lastClickAtRef.current = now;

    const bubbleId = nextIdRef.current;
    nextIdRef.current += 1;
    setBubbles((current) =>
      appendBubble(current, {
        id: bubbleId,
        text: bleatText(comboNow),
      }),
    );

    scheduleIdleReset();
  };

  const removeBubble = (bubbleId: number) => {
    setBubbles((current) => current.filter((bubble) => bubble.id !== bubbleId));
  };

  return (
    <button
      type="button"
      className={classNames(styles.sheep, className)}
      aria-label="ヒツジ"
      onClick={handleClick}
    >
      <Image
        className={styles.image}
        src="/ヒツジアイコン.svg"
        alt=""
        width={512}
        height={512}
        loading="eager"
      />
      <span className={styles.bubbles} aria-hidden="true">
        {bubbles.map((bubble) => (
          <span
            key={bubble.id}
            className={styles.bubble}
            style={{ animationDuration: `${bubbleDisplayDurationMs(bubble.text)}ms` }}
            onAnimationEnd={() => removeBubble(bubble.id)}
          >
            {bubble.text}
          </span>
        ))}
      </span>
    </button>
  );
}
