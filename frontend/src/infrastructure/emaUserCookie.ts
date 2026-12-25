/**
 * 奉納者を識別する Cookie
 * バックエンドが is_mine 判定に使う。proxy.ts（発行）とリポジトリ（転送）で共有する
 * proxy でも読み込むため server-only は付けない
 */
export const EMA_USER_COOKIE = "ema_user_id";

/** 1 年 */
export const EMA_USER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** バックエンドは UUID として不正な値を受け取ると新しい ID を発行するため、同じ基準で判定する */
export const isValidEmaUserId = (value: string | undefined): value is string =>
  value !== undefined && UUID_PATTERN.test(value);
