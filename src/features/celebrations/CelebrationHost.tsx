"use client";

import { AnimatePresence } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useMemo } from "react";
import type { Celebration } from "@/engine";
import { useApp } from "@/store";
import { useCelebrationsSuspended } from "./gate";
import { exemptFromCap, nextCelebration } from "./queue";
import { CreatureView, EggReadyView, EvolutionView, GoalView, HatchView, OutfitView, QuestView, StepView, WelcomeView } from "./views";

const shown = new Set<string>();

function View({ c, onDone }: { c: Celebration; onDone: () => void }) {
  switch (c.kind) {
    case "egg_ready":
      return <EggReadyView c={c} onDone={onDone} />;
    case "creature":
      return c.via === "egg" ? <HatchView c={c} onDone={onDone} /> : <CreatureView c={c} onDone={onDone} />;
    case "evolution":
      return <EvolutionView c={c} onDone={onDone} />;
    case "outfit":
      return <OutfitView c={c} onDone={onDone} />;
    case "step":
      return <StepView c={c} onDone={onDone} />;
    case "goal":
      return <GoalView c={c} onDone={onDone} />;
    case "quest":
      return <QuestView c={c} onDone={onDone} />;
    case "welcome":
      return <WelcomeView c={c} onDone={onDone} />;
  }
}

/**
 * Lit `pendingCelebrations` du store et joue les séquences plein écran une à une (éclosion, évolution, nouvelle créature,
 * palier, objectif, tenue…). Jamais pendant une envie ni un bilan ; « Génial ! » acquitte et passe à la suivante.
 */
export function CelebrationHost() {
  const pending = useApp((s) => s.pendingCelebrations);
  const activeCraving = useApp((s) => s.activeCraving);
  const eggStatus = useApp((s) => s.collection?.egg?.status);
  const suspended = useCelebrationsSuspended();
  const pathname = usePathname();
  const blocked = suspended || activeCraving !== null || pathname.startsWith("/craving") || pathname.startsWith("/onboarding");

  const current = useMemo(
    () => (blocked ? null : nextCelebration(pending, shown, Date.now())),
    [pending, blocked],
  );

  // Un œuf « prêt » déjà éclos ailleurs (Nuagédex) : on acquitte en silence.
  useEffect(() => {
    if (current?.kind === "egg_ready" && eggStatus !== "ready") useApp.getState().ackCelebration(current.id);
  }, [current, eggStatus]);

  useEffect(() => {
    if (current && !exemptFromCap(current, Date.now())) shown.add(current.id);
  }, [current]);

  const visible = current && !(current.kind === "egg_ready" && eggStatus !== "ready") ? current : null;

  return (
    <AnimatePresence mode="wait">
      {visible ? <View key={visible.id} c={visible} onDone={() => useApp.getState().ackCelebration(visible.id)} /> : null}
    </AnimatePresence>
  );
}
