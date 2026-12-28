import { BestBuy } from "@/src/domain/ema/BestBuy";
import { BestBuyDescription } from "@/src/domain/ema/BestBuyDescription";
import { BestBuyUrl } from "@/src/domain/ema/BestBuyUrl";
import type { Ema } from "@/src/domain/ema/Ema";
import { EmaContent } from "@/src/domain/ema/EmaContent";
import type { EmaRepository } from "@/src/domain/ema/EmaRepository";
import { UserName } from "@/src/domain/ema/UserName";
import type { EmaValidationError } from "@/src/domain/ema/errors";

export type SaveEmaInput = {
  readonly content: string;
  readonly userName: string;
  readonly bestBuyDescription: string;
  readonly bestBuyUrl: string;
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
  const bestBuyDescription = BestBuyDescription.parse(input.bestBuyDescription);
  const bestBuyUrl = BestBuyUrl.parse(input.bestBuyUrl);

  if (!content.ok || !userName.ok || !bestBuyDescription.ok || !bestBuyUrl.ok) {
    const errors: EmaValidationError[] = [];
    if (!userName.ok) errors.push(userName.error);
    if (!content.ok) errors.push(content.error);
    if (!bestBuyDescription.ok) errors.push(bestBuyDescription.error);
    if (!bestBuyUrl.ok) errors.push(bestBuyUrl.error);
    return { ok: false, errors };
  }

  const bestBuy = new BestBuy(bestBuyDescription.value, bestBuyUrl.value);
  const ema = await repository.save(content.value, userName.value, bestBuy);
  return { ok: true, ema };
}
