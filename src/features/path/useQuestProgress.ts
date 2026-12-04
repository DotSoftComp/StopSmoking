"use client";

import { useMemo } from "react";
import { CATALOG } from "@/data";
import { addDays, dayKeyOf, evalCondition, makeEnv } from "@/engine";
import type { Leaf } from "@/engine";
import { useApp, useClock } from "@/store";

/**
 * Progression chiffrée des quêtes (« 2 / 5 jours suivis »), même calcul que le store (plage du jour ou de la semaine).
 * Le store n'expose que le ratio de chaque quête ; ici on relit les feuilles pour afficher les chiffres. Lecture seule.
 */
export function useQuestLeaves(): ReadonlyMap<string, Leaf[]> {
  const rev = useApp((s) => s.rev);
  const now = useClock();
  return useMemo(() => {
    const out = new Map<string, Leaf[]>();
    const st = useApp.getState();
    if (!st.collection || !st.profile) return out;
    const today = dayKeyOf(now, st.profile.cutoffMin, st.profile.tz);
    const env = makeEnv(CATALOG, st.collection, today);
    const weekStart = st.collection.quests.weekStart;
    for (const q of CATALOG.quests) {
      const week = q.cadence === "week";
      const range = week && weekStart ? { from: weekStart, to: addDays(weekStart, 6) } : { from: today, to: today };
      out.set(q.id, evalCondition(q.when, env, { range, adjustForOff: week }).leaves);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev, now]);
}
