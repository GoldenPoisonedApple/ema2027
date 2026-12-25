import type { EmaRepository } from "@/src/domain/ema/EmaRepository";
import { EmaNotFoundError } from "@/src/domain/ema/errors";

/**
 * 自分の絵馬を取り下げる
 * 既に存在しない場合は目的が達成済みのため成功として扱う（多重送信・別タブでの削除を考慮）
 */
export async function deleteMyEma(repository: EmaRepository): Promise<void> {
  try {
    await repository.deleteMine();
  } catch (error) {
    if (error instanceof EmaNotFoundError) {
      return;
    }
    throw error;
  }
}
