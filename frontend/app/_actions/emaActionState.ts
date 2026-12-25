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
      readonly fieldErrors: { readonly content?: string; readonly userName?: string };
    };

export const INITIAL_SAVE_EMA_FORM_STATE: SaveEmaFormState = { status: "idle" };

export type DeleteEmaResult = { readonly ok: true } | { readonly ok: false; readonly message: string };
