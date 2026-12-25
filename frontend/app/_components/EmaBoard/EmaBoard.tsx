import { listEmas } from "@/src/application/ema/listEmas";
import type { EmaCollection } from "@/src/domain/ema/EmaCollection";
import { EmaRepositoryError, RateLimitedError } from "@/src/domain/ema/errors";
import { createEmaRepository } from "@/src/infrastructure/ema/createEmaRepository";
import { AutoRefresh } from "../AutoRefresh/AutoRefresh";
import { EmaDialogProvider } from "../EmaDialog/EmaDialogProvider";
import { PostButton } from "../EmaDialog/PostButton";
import { EmaList } from "../EmaList/EmaList";
import styles from "./EmaBoard.module.css";

/** 一覧の自動更新間隔 */
const REFRESH_INTERVAL_MS = 30_000;

/**
 * 絵馬掛所（一覧・奉納ボタン・奉納フォーム）
 * 閲覧者の Cookie に依存して内容が変わるため、Suspense の内側でリクエスト時に描画する
 */
export async function EmaBoard() {
  const repository = await createEmaRepository();

  let emas: EmaCollection | null = null;
  let failure: string | null = null;
  try {
    emas = await listEmas(repository);
  } catch (error) {
    if (error instanceof RateLimitedError) {
      failure = "ただいま混み合っています。しばらくすると自動で読み込み直します。";
    } else if (error instanceof EmaRepositoryError) {
      console.error(error);
      failure = "絵馬を読み込めませんでした。しばらくすると自動で読み込み直します。";
    } else {
      throw error;
    }
  }

  return (
    <EmaDialogProvider myDraft={emas?.mine()?.toDraft() ?? null}>
      <AutoRefresh intervalMs={REFRESH_INTERVAL_MS} />
      {emas !== null ? (
        <EmaList emas={emas} />
      ) : (
        <p className={styles.failure} role="status">
          {failure}
        </p>
      )}
      <PostButton />
    </EmaDialogProvider>
  );
}
