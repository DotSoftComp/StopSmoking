"use client";

import { Check, Flag } from "lucide-react";
import type { PathView } from "@/store";
import { Card, cn } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";
import { frDate, plural } from "@/features/dex/format";

interface Row {
  id: string;
  label: string;
  detail: string;
  ratio: number;
  done: boolean;
}

/** Jalons de l'objectif final (règle de l'app) : palier final + jours à l'objectif cumulés + au moins 40 jours suivis. */
export function GoalCard({ path }: { path: PathView }) {
  const g = path.goal;
  const stop = path.mode === "stop";
  const rows: Row[] = [];
  if (stop) {
    rows.push({
      id: "day-j",
      label: "Le jour J",
      detail: path.stop ? (path.stop.daysUntil > 0 ? `Le ${frDate(path.stop.stopDay, true)}, dans ${plural(path.stop.daysUntil, "jour", "jours")}` : `Passé depuis le ${frDate(path.stop.stopDay, true)}`) : "À choisir dans Moi",
      ratio: path.stop && path.stop.daysUntil <= 0 ? 1 : 0,
      done: !!path.stop && path.stop.daysUntil <= 0,
    });
  } else {
    rows.push({
      id: "last-step",
      label: `Atteindre le palier ${path.steps.length}`,
      detail: `Ton budget descend à ${path.target} par jour`,
      ratio: Math.min(1, path.currentStep / path.steps.length),
      done: path.currentStep >= path.steps.length,
    });
  }
  rows.push({
    id: "goal-days",
    label: stop ? `${g.goalDaysNeeded} jours sans cigarette` : `${g.goalDaysNeeded} jours à ton objectif`,
    detail: `${Math.min(g.goalDays, g.goalDaysNeeded)} / ${g.goalDaysNeeded} jours cumulés, pas forcément d'affilée`,
    ratio: g.goalDaysNeeded > 0 ? Math.min(1, g.goalDays / g.goalDaysNeeded) : 0,
    done: g.goalDays >= g.goalDaysNeeded,
  });
  rows.push({
    id: "followed",
    label: `Au moins ${g.followedDaysNeeded} jours suivis`,
    detail: `${Math.min(g.followedDays, g.followedDaysNeeded)} / ${g.followedDaysNeeded} jours où tu as noté ta journée`,
    ratio: g.followedDaysNeeded > 0 ? Math.min(1, g.followedDays / g.followedDaysNeeded) : 0,
    done: g.followedDays >= g.followedDaysNeeded,
  });

  return (
    <Card tone="glass" padding="lg" as="section" aria-label="Les jalons de ton objectif">
      <div className="mb-3 flex items-center gap-2">
        <Flag size={20} aria-hidden="true" className="text-mint-text" />
        <h2 className="font-display text-xl font-semibold">{g.reachedOn ? "Objectif atteint !" : stop ? "Vers 30 jours sans cigarette" : `Vers ${path.target === 0 ? "zéro cigarette" : `${path.target} par jour`}`}</h2>
      </div>
      {g.reachedOn ? (
        <p className="mb-3 rounded-2xl bg-sun-soft p-3 text-sm font-bold text-sun-text">
          Tu y es depuis le {frDate(g.reachedOn, true)}. Ta créature légendaire est dans ta collection. La suite, c'est de garder ce que tu as construit.
        </p>
      ) : null}
      <ol className="flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.id} className="flex gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2",
                r.done ? "border-mint-d bg-mint text-mint-ink" : "border-line bg-surface-2 text-transparent",
              )}
            >
              <Check size={16} strokeWidth={3.5} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-semibold leading-tight">
                {r.label}
                {r.done ? <span className="sr-only"> : fait</span> : null}
              </p>
              <p className="mb-1.5 text-sm text-ink-2">{r.detail}</p>
              <MeterBar value={r.ratio} tone={r.done ? "mint" : "sun"} height={8} label={`${r.label} : ${Math.round(r.ratio * 100)} pour cent`} />
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-ink-2">
        {stop
          ? "Une cigarette ne remet aucun compteur à zéro : les jours s'additionnent, ton objectif est seulement retardé."
          : "Un jour au-dessus de l'objectif ne remet rien à zéro : il retarde juste un peu. Les jours off ne comptent ni pour ni contre toi."}
      </p>
    </Card>
  );
}
