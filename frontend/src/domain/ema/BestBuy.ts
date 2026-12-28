import type { BestBuyDescription } from "./BestBuyDescription";
import type { BestBuyUrl } from "./BestBuyUrl";

/**
 * 絵馬の裏に書く「今年のベストバイ」
 * 説明・URL ともに任意で、どちらも空なら書かれていないものとして扱う
 */
export class BestBuy {
  constructor(
    readonly description: BestBuyDescription,
    readonly url: BestBuyUrl,
  ) {}

  /** 説明か URL のどちらかが書かれているか */
  hasContent(): boolean {
    return !this.description.isEmpty() || !this.url.isEmpty();
  }
}
