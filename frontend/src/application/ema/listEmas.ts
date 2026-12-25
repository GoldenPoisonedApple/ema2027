import type { EmaCollection } from "@/src/domain/ema/EmaCollection";
import type { EmaRepository } from "@/src/domain/ema/EmaRepository";

/** 掛所に並ぶ絵馬を取得する */
export async function listEmas(repository: EmaRepository): Promise<EmaCollection> {
  return repository.list();
}
