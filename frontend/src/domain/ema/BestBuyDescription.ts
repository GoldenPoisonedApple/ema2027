import { type ParseResult, parsed, rejected } from "../shared/ParseResult";
import { countCharacters } from "./characterCount";
import { EmaValidationError } from "./errors";

/**
 * 今年のベストバイの説明
 * 任意入力のため空文字を許容する。改行を許可する複数行テキスト
 */
export class BestBuyDescription {
  static readonly MAX_LENGTH = 140;

  private constructor(readonly value: string) {}

  /**
   * 入力値を検証して生成する
   * フォーム送信時に textarea の改行は CRLF になるため LF に正規化してから数える
   */
  static parse(raw: string): ParseResult<BestBuyDescription, EmaValidationError> {
    const normalized = BestBuyDescription.normalize(raw);
    if (countCharacters(normalized) > BestBuyDescription.MAX_LENGTH) {
      return rejected(
        new EmaValidationError(
          "bestBuyDescription",
          `ベストバイの説明は${BestBuyDescription.MAX_LENGTH}文字以内で書いてください`,
        ),
      );
    }
    return parsed(new BestBuyDescription(normalized));
  }

  /** 永続化済みの値を復元する（検証済みとみなす） */
  static restore(value: string): BestBuyDescription {
    return new BestBuyDescription(value);
  }

  /** 入力途中の値を、検証時と同じ規則で数える（文字数カウンタ用） */
  static countLength(raw: string): number {
    return countCharacters(BestBuyDescription.normalize(raw));
  }

  isEmpty(): boolean {
    return this.value.length === 0;
  }

  private static normalize(raw: string): string {
    return raw.replace(/\r\n?/g, "\n").trim();
  }
}
