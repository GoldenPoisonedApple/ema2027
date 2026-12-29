/** 初回案内が、対象の絵馬へ裏返し再生を依頼するイベント */
export const FLIP_HINT_EVENT = "ema-flip-hint";

/**
 * 案内中の回転時間（ms）
 * 通常操作より少しゆっくり回し、裏返ったことを追いやすくする
 * EmaCard.module.css の .hinting .inner と揃える
 */
export const HINT_FLIP_MS = 560;

/** 案内で裏面を見せておく時間（ms） */
export const HINT_HOLD_MS = 2_200;

/** 対象の絵馬が見えてから、表面を見せておく時間（ms） */
export const HINT_DELAY_MS = 800;

/** この割合以上見えている絵馬を、案内の対象にする */
export const HINT_VISIBLE_RATIO = 0.4;

/**
 * この読み込みで案内を済ませたか
 * 自動更新で一覧が作り直されても、同じ閲覧のあいだは繰り返さない
 */
let flipHintSettled = false;

export function isFlipHintSettled(): boolean {
  return flipHintSettled;
}

export function settleFlipHint(): void {
  flipHintSettled = true;
}
