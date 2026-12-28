import { type ParseResult, parsed, rejected } from "../shared/ParseResult";
import { countCharacters } from "./characterCount";
import { EmaValidationError } from "./errors";

/**
 * 絵馬に書く願い事
 * 改行を許可する複数行テキスト
 */
export class EmaContent {
  static readonly MAX_LENGTH = 100;

  private constructor(readonly value: string) {}

  /**
   * 入力値を検証して生成する
   * フォーム送信時に textarea の改行は CRLF になるため LF に正規化してから数える
   */
  static parse(raw: string): ParseResult<EmaContent, EmaValidationError> {
    const normalized = EmaContent.normalize(raw);
    if (normalized.length === 0) {
      return rejected(new EmaValidationError("content", "願い事を書いてください"));
    }
    if (countCharacters(normalized) > EmaContent.MAX_LENGTH) {
      return rejected(
        new EmaValidationError("content", `願い事は${EmaContent.MAX_LENGTH}文字以内で書いてください`),
      );
    }
    return parsed(new EmaContent(normalized));
  }

  /** 永続化済みの値を復元する（検証済みとみなす） */
  static restore(value: string): EmaContent {
    return new EmaContent(value);
  }

  /** 入力途中の値を、検証時と同じ規則で数える（文字数カウンタ用） */
  static countLength(raw: string): number {
    return countCharacters(EmaContent.normalize(raw));
  }

  private static normalize(raw: string): string {
    return raw.replace(/\r\n?/g, "\n").trim();
  }
}
