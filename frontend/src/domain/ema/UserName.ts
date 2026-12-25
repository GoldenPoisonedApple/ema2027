import { type ParseResult, parsed, rejected } from "../shared/ParseResult";
import { countCharacters } from "./characterCount";
import { EmaValidationError } from "./errors";

/**
 * 絵馬に添える表示名
 * 単一行テキスト
 */
export class UserName {
  static readonly MAX_LENGTH = 20;

  private constructor(readonly value: string) {}

  static parse(raw: string): ParseResult<UserName, EmaValidationError> {
    const normalized = UserName.normalize(raw);
    if (normalized.length === 0) {
      return rejected(new EmaValidationError("userName", "お名前を書いてください"));
    }
    if (/[\r\n]/.test(normalized)) {
      return rejected(new EmaValidationError("userName", "お名前に改行は使えません"));
    }
    if (countCharacters(normalized) > UserName.MAX_LENGTH) {
      return rejected(
        new EmaValidationError("userName", `お名前は${UserName.MAX_LENGTH}文字以内で書いてください`),
      );
    }
    return parsed(new UserName(normalized));
  }

  /** 永続化済みの値を復元する（検証済みとみなす） */
  static restore(value: string): UserName {
    return new UserName(value);
  }

  /** 入力途中の値を、検証時と同じ規則で数える（文字数カウンタ用） */
  static countLength(raw: string): number {
    return countCharacters(UserName.normalize(raw));
  }

  private static normalize(raw: string): string {
    return raw.trim();
  }
}
