import type { BestBuy } from "./BestBuy";
import type { Ema } from "./Ema";
import type { EmaCollection } from "./EmaCollection";
import type { EmaContent } from "./EmaContent";
import type { UserName } from "./UserName";

/**
 * 絵馬の永続化先
 * 「自分」はリクエスト元ユーザーを指し、実装側がリクエストの文脈から特定する
 *
 * 失敗時に投げる例外:
 * - EmaValidationError: 永続化先が入力を拒否した
 * - EmaNotFoundError: 自分の絵馬が存在しない
 * - RateLimitedError: 操作が集中している
 * - EmaRepositoryError: 上記以外の通信失敗・想定外の応答
 */
export interface EmaRepository {
  list(): Promise<EmaCollection>;

  /** 自分の絵馬を奉納する（既にあれば書き直す） */
  save(content: EmaContent, author: UserName, bestBuy: BestBuy): Promise<Ema>;

  deleteMine(): Promise<void>;
}
