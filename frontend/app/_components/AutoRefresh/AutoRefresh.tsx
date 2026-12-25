"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Props = {
  readonly intervalMs: number;
};

/**
 * 一定間隔で現在のルートを再描画し、他の人の奉納を反映する
 * タブが非表示の間は止め、不要なリクエストでバックエンドのレート制限を消費しない
 */
export function AutoRefresh({ intervalMs }: Props) {
  const router = useRouter();

  useEffect(() => {
    let timer: number | undefined;

    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };
    const start = () => {
      stop();
      timer = window.setInterval(() => router.refresh(), intervalMs);
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    if (!document.hidden) {
      start();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [router, intervalMs]);

  return null;
}
