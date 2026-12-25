/**
 * 値オブジェクトの生成結果
 * 検証エラーは例外ではなく値として返し、呼び出し側に分岐を強制する
 */
export type ParseResult<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export const parsed = <T>(value: T): ParseResult<T, never> => ({ ok: true, value });

export const rejected = <E>(error: E): ParseResult<never, E> => ({ ok: false, error });
