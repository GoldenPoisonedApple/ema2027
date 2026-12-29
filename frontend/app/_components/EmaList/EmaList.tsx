import type { EmaCollection } from "@/src/domain/ema/EmaCollection";
import { EmaCard } from "../EmaCard/EmaCard";
import { FlipHint } from "../EmaCard/FlipHint";
import { MyEmaCardTrigger } from "../EmaDialog/MyEmaCardTrigger";
import styles from "./EmaList.module.css";

type Props = {
  readonly emas: EmaCollection;
};

/**
 * 絵馬の一覧
 * CSS マルチカラムで画面幅に応じて列数を変え、各列に隙間なく詰める（並びは列優先）
 */
export function EmaList({ emas }: Props) {
  if (emas.isEmpty()) {
    return (
      <p className={styles.empty}>
        まだ絵馬は奉納されていないようです。
      </p>
    );
  }

  return (
    <FlipHint>
      <ul className={styles.grid}>
        {emas.toArray().map((ema) => (
          <li key={ema.identity} className={styles.item}>
            <EmaCard ema={ema} action={ema.canEdit() ? <MyEmaCardTrigger /> : undefined} />
          </li>
        ))}
      </ul>
    </FlipHint>
  );
}
