import { Suspense } from "react";
import { CornerIcons } from "./_components/CornerIcons/CornerIcons";
import { BoardSkeleton } from "./_components/EmaBoard/BoardSkeleton";
import { EmaBoard } from "./_components/EmaBoard/EmaBoard";
import { Opening } from "./_components/Opening/Opening";
import { SiteFooter } from "./_components/SiteFooter/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader/SiteHeader";
import styles from "./page.module.css";

/**
 * 静的シェル（オープニング・ヘッダー・フッター）は事前描画し、
 * 閲覧者ごとに異なる絵馬一覧だけを Suspense の内側でリクエスト時に流し込む
 */
export default function Home() {
  return (
    <>
      <Opening />
      <CornerIcons />
      <SiteHeader />
      <main className={styles.main}>
        <section aria-labelledby="board-heading">
          <Suspense fallback={<BoardSkeleton />}>
            <EmaBoard />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
