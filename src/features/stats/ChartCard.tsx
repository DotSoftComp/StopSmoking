"use client";

import type { ReactNode } from "react";
import { Souffle } from "@/art";
import { Card, ProgressDots } from "@/ui";

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  /** Faux : la carte affiche l'état « bientôt » encourageant plutôt qu'un graphique vide. */
  ready: boolean;
  /** Exemple : { have: 1, need: 3, unit: "jour noté" } → trois bulles dont une pleine. */
  progress?: { have: number; need: number };
  /** Phrase d'encouragement affichée tant que la carte n'est pas prête. */
  waiting?: string;
  children?: ReactNode;
}

/** Carte de graphique : titre, graphique ou état d'attente doux (jamais une courbe vide et triste). */
export function ChartCard({ title, subtitle, ready, progress, waiting, children }: ChartCardProps) {
  return (
    <Card as="section" tone="solid" padding="md" aria-label={title}>
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {subtitle ? <p className="mb-2 text-sm font-bold text-ink-2">{subtitle}</p> : null}
      {ready ? (
        children
      ) : (
        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-mist/60 p-3">
          <div className="w-16 shrink-0">
            <Souffle mood="sleepy" animated={false} label={false} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink-2">{waiting}</p>
            {progress ? (
              <div className="mt-2">
                <ProgressDots total={progress.need} used={Math.min(progress.have, progress.need)} size="sm" showNext={false} className="!justify-start" label={`${Math.min(progress.have, progress.need)} sur ${progress.need}`} />
              </div>
            ) : null}
          </div>
        </div>
      )}
    </Card>
  );
}
