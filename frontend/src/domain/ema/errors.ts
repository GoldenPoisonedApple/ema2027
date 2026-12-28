/** 入力値の検証に失敗した項目 null はバックエンドが項目を特定せずに拒否した場合 */
export type EmaField = "content" | "userName" | "bestBuyDescription" | "bestBuyUrl";

/** 絵馬の内容・表示名が規則を満たさない */
export class EmaValidationError extends Error {
  override readonly name = "EmaValidationError";

  constructor(
    readonly field: EmaField | null,
    message: string,
  ) {
    super(message);
  }
}

/** 削除・取得対象の自分の絵馬が存在しない */
export class EmaNotFoundError extends Error {
  override readonly name = "EmaNotFoundError";

  constructor() {
    super("絵馬が見つかりません");
  }
}

/** 短時間に操作が集中し、奉納所側で受付を制限された */
export class RateLimitedError extends Error {
  override readonly name = "RateLimitedError";

  constructor() {
    super("操作が集中しています");
  }
}

/** 永続化先との通信に失敗した（障害・想定外の応答） */
export class EmaRepositoryError extends Error {
  override readonly name = "EmaRepositoryError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}
