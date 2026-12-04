"use client";

import { Flame } from "lucide-react";
import { useCollection, usePath, useToday } from "@/store";
import { Card, Counter, Screen, Skeleton } from "@/ui";
import { GoalCard } from "./GoalCard";
import { PathMap } from "./PathMap";
import { Quests } from "./Quests";
import { StepSummary } from "./StepSummary";
import { useQuestLeaves } from "./useQuestProgress";
import { plural } from "@/features/dex/format";

/** Écran /path : où tu en es, le chemin des paliers, les jalons de l'objectif, les quêtes, la série douce. */
export function PathScreen() {
  const path = usePath();
  const today = useToday();
  const col = useCollection();
  const leaves = useQuestLeaves();

  if (!path || !today) {
    return (
      <Screen title="Parcours">
        <div className="flex flex-col gap-3">
          <Skeleton shape="block" className="h-48" />
          <Skeleton shape="block" className="h-72" />
        </div>
      </Screen>
    );
  }

  // La récompense du bout du chemin : la créature qu'on gagne en atteignant l'objectif.
  const goalCreature = col?.creatures.find((c) => c.creature.acquisition.mode === "milestone" && c.creature.acquisition.unlockWhen.type === "goal_reached");
  const reward = goalCreature ? { id: goalCreature.id, owned: !!goalCreature.owned } : null;

  return (
    <Screen title="Parcours" eyebrow={path.mode === "stop" ? "Arrêt total" : `Plan de ${path.planWeeks} semaines`}>
      <div className="flex flex-col gap-4">
        <StepSummary path={path} today={today} />

        <section aria-label="Le chemin des paliers" className="px-1">
          <h2 className="sr-only">Le chemin des paliers</h2>
          <PathMap path={path} look={today.look} mood={today.mood} reward={reward} />
        </section>

        <GoalCard path={path} />
        <Quests quest={today.quest} leaves={leaves} />

        <Card tone="glass" padding="lg" as="section" aria-label="Ta série douce">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-sun text-sun-ink shadow-edge-sun">
              <Flame size={28} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-semibold leading-tight">
                Série douce : <Counter value={today.streak.current} /> {today.streak.current > 1 ? "jours" : "jour"}
              </h2>
              <p className="text-sm font-bold text-ink-2">Ta meilleure : {plural(today.streak.best, "jour", "jours")}</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-ink-2">
            Deux jours sans rien noter ne cassent rien, et les jours off sont transparents. Même une série terminée reste dans ton record.
          </p>
        </Card>
      </div>
    </Screen>
  );
}
