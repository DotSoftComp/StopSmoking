"use client";

import { useMemo } from "react";
import { CATALOG } from "@/data";
import { dayKeyOf, evalCondition, makeEnv } from "@/engine";
import type { Leaf } from "@/engine";
import { useApp, useClock } from "@/store";

/**
 * Progression chiffrée de chaque tenue verrouillée (« 12 / 30 jours suivis »).
 * Le store n'expose que le ratio ; on réévalue la condition avec le même moteur, sur l'état déjà chargé (lecture seule).
 */
export function useOutfitLeaves(): ReadonlyMap<string, Leaf[]> {
  const rev = useApp((s) => s.rev);
  const now = useClock();
  return useMemo(() => {
    const st = useApp.getState();
    const out = new Map<string, Leaf[]>();
    if (!st.collection || !st.profile) return out;
    const env = makeEnv(CATALOG, st.collection, dayKeyOf(now, st.profile.cutoffMin, st.profile.tz));
    for (const o of CATALOG.outfits) {
      if (st.collection.outfits[o.id] || o.acquisition.mode !== "milestone") continue;
      env.yearly = o.event?.recurrence === "yearly";
      out.set(o.id, evalCondition(o.acquisition.unlockWhen, env).leaves);
      env.yearly = false;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev, now]);
}
