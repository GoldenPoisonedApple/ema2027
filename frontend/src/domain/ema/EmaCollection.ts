import type { Ema } from "./Ema";

/**
 * 掛所に並ぶ絵馬の一覧（ファーストクラスコレクション）
 * 並び順は奉納所が返した順（新しい順）を保つ
 */
export class EmaCollection {
  private constructor(private readonly items: readonly Ema[]) {}

  static of(items: readonly Ema[]): EmaCollection {
    return new EmaCollection([...items]);
  }

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  /**
   * 閲覧者自身の絵馬
   * 一覧は件数上限付きのため、古い絵馬は含まれず undefined になり得る
   */
  mine(): Ema | undefined {
    return this.items.find((ema) => ema.isMine);
  }

  toArray(): readonly Ema[] {
    return this.items;
  }
}
