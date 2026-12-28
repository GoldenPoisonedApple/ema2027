import { type ParseResult, parsed, rejected } from "../shared/ParseResult";
import { countCharacters } from "./characterCount";
import { EmaValidationError } from "./errors";

/** リンクとして描画するため、javascript: などのスキームは受け付けない */
const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

/**
 * 今年のベストバイの URL
 * 任意入力のため空文字を許容する
 */
export class BestBuyUrl {
  static readonly MAX_LENGTH = 2048;

  private constructor(readonly value: string) {}

  static parse(raw: string): ParseResult<BestBuyUrl, EmaValidationError> {
    const normalized = raw.trim();
    if (normalized.length === 0) {
      return parsed(new BestBuyUrl(""));
    }
    if (countCharacters(normalized) > BestBuyUrl.MAX_LENGTH) {
      return rejected(
        new EmaValidationError("bestBuyUrl", `URL は${BestBuyUrl.MAX_LENGTH}文字以内で入力してください`),
      );
    }
    if (!BestBuyUrl.isAllowed(normalized)) {
      return rejected(
        new EmaValidationError("bestBuyUrl", "URL は http:// または https:// で始まる形で入力してください"),
      );
    }
    return parsed(new BestBuyUrl(normalized));
  }

  /** 永続化済みの値を復元する（検証済みとみなす） */
  static restore(value: string): BestBuyUrl {
    return new BestBuyUrl(value);
  }

  /** http(s) の絶対 URL か */
  static isAllowed(value: string): boolean {
    try {
      return ALLOWED_PROTOCOLS.has(new URL(value).protocol);
    } catch {
      return false;
    }
  }

  isEmpty(): boolean {
    return this.value.length === 0;
  }

  /**
   * リンクとして描画してよいか
   * restore した値はバックエンドを信用しているが、href に渡すため描画直前にもスキームを確かめる
   */
  isLinkable(): boolean {
    return !this.isEmpty() && BestBuyUrl.isAllowed(this.value);
  }
}
