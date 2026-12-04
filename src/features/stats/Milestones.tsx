"use client";

import { Check, Flame, Hourglass, Sprout } from "lucide-react";
import type { HealthMilestone } from "@/engine";
import { Pill } from "@/ui";
import { cn } from "@/ui";

function until(ms: number): string {
  const min = Math.ceil(ms / 60_000);
  if (min < 60) return `${min} min`;
  const h = Math.ceil(min / 60);
  if (h < 48) return `${h} h`;
  return `${Math.ceil(h / 24)} jours`;
}

/** Séries (douces) et repères « ton corps récupère », sans aucune promesse médicale. */
export function Milestones({
  streak,
  milestones,
  disclaimer,
}: {
  streak: { current: number; best: number };
  milestones: HealthMilestone[];
  disclaimer: string;
}) {
  const started = milestones.some((m) => m.reached || m.remainingMs < m.afterMs);
  const next = milestones.find((m) => !m.reached);
  const reached = milestones.filter((m) => m.reached);
  const lastReached = reached[reached.length - 1];
  const progress = next ? Math.min(1, Math.max(0, (next.afterMs - next.remainingMs) / next.afterMs)) : 1;

  return (
    <div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Pill tone="sun" icon={<Flame />}>
          Série en cours : {streak.current} jour{streak.current > 1 ? "s" : ""}
        </Pill>
        <Pill tone="neutral">Meilleure série : {streak.best} jour{streak.best > 1 ? "s" : ""}</Pill>
      </div>
      <p className="mt-1 text-xs font-bold text-ink-2">Une série tolère deux jours vides, et les jours off ne la cassent pas.</p>

      <div className="mt-4 rounded-2xl bg-mint-soft p-4">
        <p className="flex items-center gap-2 font-display text-base font-semibold">
          <Sprout size={20} className="text-mint-text" aria-hidden="true" />
          Ton corps récupère à son rythme
        </p>
        {!started ? (
          <p className="mt-1 text-sm text-ink-2">Ces repères se remplissent depuis ta dernière cigarette notée. Le premier arrive après 20 minutes sans fumer.</p>
        ) : next ? (
          <>
            {lastReached ? <p className="mt-1 text-sm text-ink-2">Dernier repère : {lastReached.label}. {lastReached.text}</p> : null}
            <p className="mt-2 flex items-center gap-2 text-sm font-extrabold">
              <Hourglass size={16} aria-hidden="true" /> Prochain : {next.label}, dans {until(next.remainingMs)}
            </p>
            <div
              role="progressbar"
              aria-label={`Vers le repère ${next.label}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              className="mt-2 h-3 overflow-hidden rounded-full bg-surface"
            >
              <div className="h-full rounded-full bg-mint" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </>
        ) : (
          <p className="mt-1 text-sm text-ink-2">Tous les repères sont passés. Souffle est très fier de toi.</p>
        )}
      </div>

      <ol className="mt-3 flex flex-col gap-1.5" aria-label="Tous les repères">
        {milestones.map((m) => (
          <li key={m.id} className={cn("flex items-start gap-3 rounded-xl px-3 py-2", m.reached ? "bg-surface-2" : "")}>
            <span
              aria-hidden="true"
              className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", m.reached ? "bg-mint text-mint-ink" : "border-2 border-line text-transparent")}
            >
              <Check size={14} strokeWidth={3.5} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-base font-semibold leading-tight">
                {m.label} <span className="sr-only">{m.reached ? "(atteint)" : "(à venir)"}</span>
              </p>
              <p className="text-sm text-ink-2">{m.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs font-bold text-ink-2">{disclaimer}</p>
    </div>
  );
}
