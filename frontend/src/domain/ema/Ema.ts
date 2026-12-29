import type { BestBuy } from "./BestBuy";
import { EmaContent } from "./EmaContent";
import { UserName } from "./UserName";

/**
 * 編集フォームの初期値として Client Component に渡す素の値
 * クラスインスタンスは RSC の境界を越えられないため、プレーンなオブジェクトで表す
 */
export type EmaDraft = {
  readonly content: string;
  readonly userName: string;
  readonly bestBuyDescription: string;
  readonly bestBuyUrl: string;
};

type EmaProps = {
  readonly content: EmaContent;
  readonly author: UserName;
  readonly bestBuy: BestBuy;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly isMine: boolean;
};

/**
 * 奉納された絵馬
 * 1 ユーザーにつき 1 枚で、ID を持たないため「作者 + 奉納日時」で同一性を表す
 */
export class Ema {
  private constructor(private readonly props: EmaProps) {}

  static restore(props: EmaProps): Ema {
    return new Ema(props);
  }

  get content(): EmaContent {
    return this.props.content;
  }

  get author(): UserName {
    return this.props.author;
  }

  get bestBuy(): BestBuy {
    return this.props.bestBuy;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  /** 閲覧者自身が奉納した絵馬か */
  get isMine(): boolean {
    return this.props.isMine;
  }

  get identity(): string {
    return `${this.props.author.value}@${this.props.createdAt.toISOString()}`;
  }

  /** 書き直し・取り消すは奉納者本人のみ可能 */
  canEdit(): boolean {
    return this.props.isMine;
  }

  /** 裏にベストバイが書かれている絵馬だけ裏返して見られる */
  canFlip(): boolean {
    return this.props.bestBuy.hasContent();
  }

  toDraft(): EmaDraft {
    return {
      content: this.props.content.value,
      userName: this.props.author.value,
      bestBuyDescription: this.props.bestBuy.description.value,
      bestBuyUrl: this.props.bestBuy.url.value,
    };
  }
}
