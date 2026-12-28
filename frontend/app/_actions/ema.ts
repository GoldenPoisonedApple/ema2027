"use server";

import { refresh } from "next/cache";
import { deleteMyEma } from "@/src/application/ema/deleteMyEma";
import { saveEma } from "@/src/application/ema/saveEma";
import { EmaValidationError, RateLimitedError } from "@/src/domain/ema/errors";
import { createEmaRepository } from "@/src/infrastructure/ema/createEmaRepository";
import type { DeleteEmaResult, SaveEmaFieldErrors, SaveEmaFormState } from "./emaActionState";

/** 絵馬を奉納する（既にあれば書き直す） */
export async function saveEmaAction(
  _previous: SaveEmaFormState,
  formData: FormData,
): Promise<SaveEmaFormState> {
  const content = formData.get("content");
  const userName = formData.get("user_name");
  // ベストバイは任意入力のため、未送信は空文字として扱う
  const bestBuyDescription = formData.get("bestbuy_description") ?? "";
  const bestBuyUrl = formData.get("bestbuy_url") ?? "";
  if (
    typeof content !== "string" ||
    typeof userName !== "string" ||
    typeof bestBuyDescription !== "string" ||
    typeof bestBuyUrl !== "string"
  ) {
    return { status: "error", message: "入力内容を読み取れませんでした", fieldErrors: {} };
  }

  try {
    const result = await saveEma(await createEmaRepository(), {
      content,
      userName,
      bestBuyDescription,
      bestBuyUrl,
    });
    if (!result.ok) {
      const fieldErrors: { -readonly [field in keyof SaveEmaFieldErrors]?: string } = {};
      for (const error of result.errors) {
        if (error.field !== null) fieldErrors[error.field] = error.message;
      }
      return { status: "error", message: null, fieldErrors };
    }
  } catch (error) {
    return { status: "error", message: describeFailure(error), fieldErrors: {} };
  }

  // 一覧は閲覧者ごとに異なるためキャッシュしていない。現在のルートを再描画して反映する
  refresh();
  return { status: "success" };
}

/** 自分の絵馬を取り下げる */
export async function deleteEmaAction(): Promise<DeleteEmaResult> {
  try {
    await deleteMyEma(await createEmaRepository());
  } catch (error) {
    return { ok: false, message: describeFailure(error) };
  }

  refresh();
  return { ok: true };
}

/** 例外の内部情報はクライアントへ渡さず、利用者向けの文言に変換する */
function describeFailure(error: unknown): string {
  if (error instanceof EmaValidationError) {
    return error.message;
  }
  if (error instanceof RateLimitedError) {
    return "ただいま混み合っています。数秒おいてから、もう一度お試しください。";
  }
  console.error(error);
  return "奉納所との通信に失敗しました。時間をおいて、もう一度お試しください。";
}
