/** この間隔以内の再クリックを連打とみなす */
export const COMBO_WINDOW_MS = 800;

/** 最後のクリックからこの時間でコンボを戻す */
export const IDLE_RESET_MS = 1400;

/** 同時に残す吹き出しの上限。重ねすぎると読めなくなる */
export const MAX_BUBBLES = 3;

/** 吹き出しを消すまでの基準時間（ms） */
export const BUBBLE_BASE_DISPLAY_MS = 2_400;

/** この文字数を超えると表示時間を延長する */
const BUBBLE_LONG_TEXT_CHARS = 10;

/** 長文向けの追加表示時間（1 文字あたり ms） */
const BUBBLE_EXTRA_MS_PER_CHAR = 60;

/** 表示時間の上限（ms） */
export const BUBBLE_MAX_DISPLAY_MS = 100_000;

/** 文言の長さに応じて吹き出しの表示時間を決める */
export function bubbleDisplayDurationMs(text: string): number {
  const extra = Math.max(0, text.length - BUBBLE_LONG_TEXT_CHARS) * BUBBLE_EXTRA_MS_PER_CHAR;
  return Math.min(BUBBLE_MAX_DISPLAY_MS, BUBBLE_BASE_DISPLAY_MS + extra);
}

/**
 * 直前クリックからの経過でコンボを更新する
 * 窓を過ぎていれば単発として 1 から数え直す
 */
function nextCombo(previousCombo: number, elapsedMs: number): number {
  if (previousCombo <= 0 || elapsedMs > COMBO_WINDOW_MS) {
    return 1;
  }
  return previousCombo + 1;
}

/**
 * 直前クリック時刻からコンボを進める
 * 初回クリックは単発として扱う
 */
export function advanceCombo(previousCombo: number, lastClickAt: number | null, now: number): number {
  if (lastClickAt === null) {
    return 1;
  }
  return nextCombo(previousCombo, now - lastClickAt);
}

/** 7回以上の連打で、ときどき返す呆れ台詞 */
const ANNOYED_BLEATS = [
  "メェェェェェェェ",
  "メェェェェェェェ",
  "メェェェェェェェ",
  "メェェェェェェェ",
  "メｪっていってますでしょうが",
  "まだメェが足りませんか",
  "ヒツジを数えると眠くなるってのはsleepとsheepが似てたから",
  "ヒツジは人間の顔を識別できる Knolleら(2017)",
  "ヒツジは青系と黄色系を見分けられる Jacobsら(1998)",
  "生後1年未満の肉はラム、それ以外はマトン",
  "ニュージーランドは一人あたり4.5頭の羊がいる。昔は22頭",
  "羊羹は中国の羊料理だったが、精進料理文化魔改造により小豆になった",
  "中国で羊は祭礼にも使われたため、美や善は構成要素に羊を含む"
] as const;

const MANY_BLEATS = [
  "メェェェェ",
  "メェェェェ",
  "baa(バー): 英語",
  "bêê(ベー): フランス語",
  "mäh(メー): ドイツ語",
  "mæh(メー): デンマーク語",
  "bæ(ベー): ノルウェー語",
  "бе-е-е(ビェー): ロシア語",
  "μεε(メエ): ギリシャ語",
  "咩(ミエ): 中国語",
  "매에(メエ): 韓国語",
  "แบะ(ベェ): タイ語",
  "mbek(ンベッ): インドネシア語"
] as const;

/** コンボが進むほど鳴き声の文言を伸ばす */
export function bleatText(combo: number, random: () => number = Math.random): string {
  if (combo >= 7) {
    const index = Math.floor(random() * ANNOYED_BLEATS.length);
	return ANNOYED_BLEATS[index] ?? ANNOYED_BLEATS[0];
  }
  if (combo >= 4) {
    const index = Math.floor(random() * MANY_BLEATS.length);
    return MANY_BLEATS[index] ?? MANY_BLEATS[0];
  }
  if (combo >= 2) {
    return "メェェ";
  }
  return "メェ";
}
