import type { Ema } from "@/src/domain/ema/Ema";
import { EmaContent } from "@/src/domain/ema/EmaContent";
import type { EmaRepository } from "@/src/domain/ema/EmaRepository";
import { UserName } from "@/src/domain/ema/UserName";
import type { EmaValidationError } from "@/src/domain/ema/errors";

export type SaveEmaInput = {
  readonly content: string;
  readonly userName: string;
};

export type SaveEmaResult =
  | { readonly ok: true; readonly ema: Ema }
  | { readonly ok: false; readonly errors: readonly EmaValidationError[] };

/**
 * 絵馬を奉納する（既にあれば書き直す）
 * クライアント側の検証は信用せず、値オブジェクトで必ず再検証する
 * 全項目の検証エラーをまとめて返し、フォームに一度で提示できるようにする
 */
export async function saveEma(repository: EmaRepository, input: SaveEmaInput): Promise<SaveEmaResult> {
  const content = EmaContent.parse(input.content);
  const userName = UserName.parse(input.userName);

  if (!content.ok || !userName.ok) {
    const errors: EmaValidationError[] = [];
    if (!userName.ok) errors.push(userName.error);
    if (!content.ok) errors.push(content.error);
    return { ok: false, errors };
  }

  const ema = await repository.save(content.value, userName.value);
  return { ok: true, ema };
}
