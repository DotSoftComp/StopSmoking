import type { CreatureEntry } from "@/store";
import type { Rarity } from "@/ui";
import { fold } from "./format";

export type Status = "all" | "found" | "todo";

export interface DexFilters {
  query: string;
  status: Status;
  rarity: Rarity | null;
  type: string | null;
}

export const NO_FILTERS: DexFilters = { query: "", status: "all", rarity: null, type: null };

/** Nombre de filtres actifs dans la feuille (hors recherche et statut, visibles directement). */
export function sheetFilterCount(f: DexFilters): number {
  return (f.rarity ? 1 : 0) + (f.type ? 1 : 0);
}

/** Une carte passe-t-elle les filtres ? La recherche ne lit que les noms déjà découverts (rien ne fuit). */
export function matches(e: CreatureEntry, f: DexFilters, q: string): boolean {
  const owned = !!e.owned;
  if (f.status === "found" && !owned) return false;
  if (f.status === "todo" && owned) return false;
  if (f.rarity && e.rarity !== f.rarity) return false;
  if (f.type && e.type !== f.type) return false;
  if (q) {
    const num = q.replace(/^#/, "");
    const byName = e.displayName ? fold(e.displayName).includes(q) : false;
    const byNum = /^\d+$/.test(num) && e.num.includes(num.padStart(1, "0"));
    if (!byName && !byNum) return false;
  }
  return true;
}
