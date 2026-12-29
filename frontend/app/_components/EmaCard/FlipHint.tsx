"use client";

import { type ReactNode, useEffect, useRef } from "react";
import {
  FLIP_HINT_EVENT,
  HINT_DELAY_MS,
  HINT_VISIBLE_RATIO,
  isFlipHintSettled,
  settleFlipHint,
} from "./flipHint";

type Props = {
  readonly children: ReactNode;
};

/** オープニングがまだ操作と視界を覆っているか */
function isOpeningVisible(): boolean {
  const opening = document.querySelector("[data-opening]");
  if (!(opening instanceof HTMLElement)) return false;
  const style = getComputedStyle(opening);
  if (style.display === "none" || style.visibility === "hidden") return false;
  return Number(style.opacity) > 0.05;
}

function flippableCards(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-flippable]")];
}

function isHintVisible(entry: IntersectionObserverEntry): boolean {
  return entry.isIntersecting && entry.intersectionRatio >= HINT_VISIBLE_RATIO;
}

/**
 * 初回表示で、見えている裏返せる絵馬を 1 枚だけ裏返して戻す
 * タップで裏が見られることを、操作前に動きで示す
 */
export function FlipHint({ children }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isFlipHintSettled()) return;
    const root = rootRef.current;
    if (root === null) return;

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    let openingTimer: number | undefined;
    let delayTimer: number | undefined;
    let findCardsTimer: number | undefined;
    let findCardsAttempts = 0;

    const stopWatching = () => {
      observer?.disconnect();
      observer = undefined;
      window.clearTimeout(delayTimer);
      delayTimer = undefined;
      window.clearTimeout(findCardsTimer);
      findCardsTimer = undefined;
    };

    const playOn = (card: HTMLElement) => {
      if (cancelled || isFlipHintSettled()) return;
      settleFlipHint();
      stopWatching();
      card.dispatchEvent(new Event(FLIP_HINT_EVENT));
    };

    const watchVisibleCard = () => {
      if (cancelled || isFlipHintSettled()) return;
      const cards = flippableCards(root);
      if (cards.length === 0) {
        // 水和の直後は属性がまだ無いことがあるので、少し待ってから諦める
        if (findCardsAttempts < 10) {
          findCardsAttempts += 1;
          findCardsTimer = window.setTimeout(watchVisibleCard, 50);
          return;
        }
        settleFlipHint();
        stopWatching();
        return;
      }

      // 交差の通知は変化した要素だけなので、見えているカードをこちらで覚えておく
      const visibleCards = new Set<Element>();
      observer = new IntersectionObserver(
        (entries) => {
          if (cancelled || isFlipHintSettled()) return;
          for (const entry of entries) {
            if (isHintVisible(entry)) {
              visibleCards.add(entry.target);
            } else {
              visibleCards.delete(entry.target);
            }
          }
          // 列優先の並びでも、画面上で先に読める 1 枚を選ぶ
          const first = cards.find((card) => visibleCards.has(card));
          if (first === undefined) return;
          observer?.disconnect();
          observer = undefined;
          delayTimer = window.setTimeout(() => playOn(first), HINT_DELAY_MS);
        },
        { threshold: [0, HINT_VISIBLE_RATIO] },
      );

      for (const card of cards) {
        observer.observe(card);
      }
    };

    const waitForOpening = () => {
      if (cancelled || isFlipHintSettled()) return;
      if (!isOpeningVisible()) {
        watchVisibleCard();
        return;
      }
      openingTimer = window.setTimeout(waitForOpening, 80);
    };

    waitForOpening();

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.clearTimeout(openingTimer);
      window.clearTimeout(delayTimer);
      window.clearTimeout(findCardsTimer);
    };
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
