/**
 * 日時を日本時間で表示用に整形する
 * サーバーの実行環境のタイムゾーンに依存しないよう、明示的に Asia/Tokyo を指定する
 */
const formatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDateTime = (date: Date): string => formatter.format(date);
