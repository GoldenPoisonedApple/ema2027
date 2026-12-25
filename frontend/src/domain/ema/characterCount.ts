/**
 * 文字数をコードポイント単位で数える
 * String#length は UTF-16 コードユニット数のため、絵文字やサロゲートペアを 2 文字と数えてしまう
 * バックエンドの文字数制限（Rust の chars().count() 相当）と揃えるため、コードポイントで数える
 */
export const countCharacters = (text: string): number => Array.from(text).length;
