"use client";

import { useMemo } from "react";
import type { CheckIn, Outing, OutingPlan, OutingStats, Wellbeing } from "@/engine";
import { selectCheckin, selectLadder, selectOutingPlan, selectOutingStats, useApp, useClock } from "@/store";

/** Tout le module Sorties (échelle, sorties, épisodes, carnet, check-ins, réglages). */
export function useWellbeing(): Wellbeing {
  return useApp((s) => s.wellbeing);
}

/** Propositions du jour (tout doux, un cran au-dessus, à la maison), stables toute la journée. */
export function useOutingPlan(): OutingPlan | null {
  const rev = useApp((s) => s.rev);
  const now = useClock();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => selectOutingPlan(useApp.getState(), now), [rev, now]);
}

/** Check-in d'aujourd'hui. */
export function useCheckin(): CheckIn | null {
  const rev = useApp((s) => s.rev);
  const now = useClock();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => selectCheckin(useApp.getState(), now), [rev, now]);
}

/** L'échelle avec l'état de chaque situation. */
export function useLadder() {
  const w = useWellbeing();
  return useMemo(() => selectLadder(w), [w]);
}

/** Statistiques du module. */
export function useOutingStats(): OutingStats | null {
  const rev = useApp((s) => s.rev);
  const now = useClock();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => selectOutingStats(useApp.getState(), now), [rev, now]);
}

/** Une sortie partie mais pas encore bilanée (moins de 36 h) : on propose de la reprendre, sans insister. */
export function useOngoingOuting(): Outing | null {
  const w = useWellbeing();
  const now = useClock();
  return useMemo(() => {
    const open = w.outings.filter((o) => o.outcome === null && o.startedAt !== undefined && now - o.startedAt < 36 * 3_600_000);
    return open.sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))[0] ?? null;
  }, [w.outings, now]);
}
