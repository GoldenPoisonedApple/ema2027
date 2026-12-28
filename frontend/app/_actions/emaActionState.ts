import type { EmaField } from "@/src/domain/ema/errors";

/**
 * Server Actions の戻り値（UI に必要な形に絞る）
 * "use server" ファイルからは async 関数しか export できないため、型と初期値はこちらに置く
 */
export type SaveEmaFormState =
  | { readonly status: "idle" }
  | { readonly status: "success" }
  | {
      readonly status: "error";
      readonly message: string | null;
      readonly fieldErrors: SaveEmaFieldErrors;
    };

/** 項目ごとの検証エラー文言 */
export type SaveEmaFieldErrors = { readonly [field in EmaField]?: string };

export const INITIAL_SAVE_EMA_FORM_STATE: SaveEmaFormState = { status: "idle" };

export type DeleteEmaResult = { readonly ok: true } | { readonly ok: false; readonly message: string };
