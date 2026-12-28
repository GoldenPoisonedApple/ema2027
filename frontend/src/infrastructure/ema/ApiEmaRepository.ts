import "server-only";

import type { components } from "@/src/api/schema";
import { BestBuy } from "@/src/domain/ema/BestBuy";
import { BestBuyDescription } from "@/src/domain/ema/BestBuyDescription";
import { BestBuyUrl } from "@/src/domain/ema/BestBuyUrl";
import { Ema } from "@/src/domain/ema/Ema";
import { EmaCollection } from "@/src/domain/ema/EmaCollection";
import { EmaContent } from "@/src/domain/ema/EmaContent";
import type { EmaRepository } from "@/src/domain/ema/EmaRepository";
import { UserName } from "@/src/domain/ema/UserName";
import {
  EmaNotFoundError,
  EmaRepositoryError,
  EmaValidationError,
  RateLimitedError,
} from "@/src/domain/ema/errors";
import type { BackendClient } from "../api/backendClient";
import { EMA_USER_COOKIE } from "../emaUserCookie";

type EmaResponse = components["schemas"]["EmaResponse"];

/** バックエンドへ引き継ぐリクエスト元の情報 */
export type EmaRequestContext = {
  readonly userId: string | undefined;
  /** バックエンドの IP 単位のレート制限を、Next サーバーではなく閲覧者単位で効かせるために転送する */
  readonly forwardedFor: string | undefined;
};

/** バックエンド API を永続化先とするリポジトリ */
export class ApiEmaRepository implements EmaRepository {
  constructor(
    private readonly client: BackendClient,
    private readonly context: EmaRequestContext,
  ) {}

  async list(): Promise<EmaCollection> {
    const { data, error, response } = await this.call(() =>
      this.client.GET("/api/ema", { headers: this.headers() }),
    );
    if (data === undefined) {
      throw toDomainError(response.status, error);
    }
    return EmaCollection.of(data.map(toEma));
  }

  async save(content: EmaContent, author: UserName, bestBuy: BestBuy): Promise<Ema> {
    const { data, error, response } = await this.call(() =>
      this.client.POST("/api/ema", {
        headers: this.headers(),
        body: {
          content: content.value,
          user_name: author.value,
          bestbuy_description: bestBuy.description.value,
          bestbuy_url: bestBuy.url.value,
        },
      }),
    );
    if (data === undefined) {
      throw toDomainError(response.status, error);
    }
    return toEma(data);
  }

  async deleteMine(): Promise<void> {
    const { error, response } = await this.call(() =>
      this.client.DELETE("/api/ema/me", { headers: this.headers() }),
    );
    if (!response.ok) {
      throw toDomainError(response.status, error);
    }
  }

  /** openapi-fetch は Cookie パラメータを送信しないため、ヘッダーとして明示的に付与する */
  private headers(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.context.userId !== undefined) {
      headers.Cookie = `${EMA_USER_COOKIE}=${this.context.userId}`;
    }
    if (this.context.forwardedFor !== undefined) {
      headers["X-Forwarded-For"] = this.context.forwardedFor;
    }
    return headers;
  }

  /** ネットワーク断などで fetch 自体が失敗した場合もドメインの例外に揃える */
  private async call<T>(request: () => Promise<T>): Promise<T> {
    try {
      return await request();
    } catch (cause) {
      throw new EmaRepositoryError("奉納所に接続できませんでした", { cause });
    }
  }
}

const toEma = (dto: EmaResponse): Ema =>
  Ema.restore({
    content: EmaContent.restore(dto.content),
    author: UserName.restore(dto.user_name),
    bestBuy: new BestBuy(
      BestBuyDescription.restore(dto.bestbuy_description),
      BestBuyUrl.restore(dto.bestbuy_url),
    ),
    createdAt: new Date(dto.created_at),
    updatedAt: new Date(dto.updated_at),
    isMine: dto.is_mine,
  });

/** エラーボディは ErrorResponse（JSON）または text/plain のいずれか */
const errorMessageOf = (error: unknown): string | undefined => {
  if (typeof error === "string") {
    return error;
  }
  if (typeof error === "object" && error !== null && "error" in error && typeof error.error === "string") {
    return error.error;
  }
  return undefined;
};

const toDomainError = (status: number, error: unknown): Error => {
  switch (status) {
    case 400:
    case 413:
    case 422:
      return new EmaValidationError(null, errorMessageOf(error) ?? "入力内容を受け付けられませんでした");
    case 404:
      return new EmaNotFoundError();
    case 429:
      return new RateLimitedError();
    default:
      return new EmaRepositoryError(`奉納所が想定外の応答を返しました (status: ${status})`, {
        cause: error,
      });
  }
};
