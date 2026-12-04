"use client";

import { useState } from "react";
import { CalendarClock, Crosshair, PauseCircle, Play } from "lucide-react";
import { Souffle } from "@/art";
import { StoreError, useApp } from "@/store";
import type { PathView, TodayView } from "@/store";
import { Button3D, Card, Chip, Counter, Sheet, toast } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";
import { cap, frDate, frDateLong, plural } from "@/features/dex/format";

interface Props {
  path: PathView;
  today: TodayView;
}

/** Résumé du palier courant : budget, avancement, jours restants, « Rester sur ce palier », ou jour J de l'arrêt total. */
export function StepSummary({ path, today }: Props) {
  const [holdOpen, setHoldOpen] = useState(false);
  const [days, setDays] = useState(7);
  const stop = path.mode === "stop";
  const step = path.steps[path.currentStep - 1];
  const prev = path.currentStep > 1 ? path.steps[path.currentStep - 2].budget : path.baseline;
  const last = path.currentStep >= path.steps.length;

  const hold = () => {
    try {
      useApp.getState().holdPlanStep(days);
      setHoldOpen(false);
      toast({ message: `On reste sur ce palier ${plural(days, "jour suivi", "jours suivis")}. Aucune pression.`, tone: "success" });
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de mettre le plan en pause.");
    }
  };
  const resume = () => {
    useApp.getState().resumePlan();
    toast({ message: "Le plan reprend. Souffle est prêt quand tu l'es.", tone: "success" });
  };

  const dayRatio = step && step.daysTotal > 0 ? step.daysDone / step.daysTotal : 0;

  return (
    <Card tone="glass" padding="lg" as="section" aria-label="Où tu en es">
      <div className="flex items-center gap-3">
        <Souffle form={today.look.form.creatureId} hat={today.look.hat} face={today.look.face} neck={today.look.neck} held={today.look.held} mood={today.mood} size={92} label={false} />
        <div className="min-w-0 flex-1">
          {stop ? (
            <>
              <p className="text-xs font-extrabold uppercase tracking-widest text-ink-2">Arrêt total</p>
              {path.stop && path.stop.daysUntil > 0 ? (
                <>
                  <p className="font-display text-3xl font-bold leading-none">
                    J<span className="text-2xl">−</span>
                    <Counter value={path.stop.daysUntil} />
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink-2">{cap(frDateLong(path.stop.stopDay))}</p>
                </>
              ) : (
                <>
                  <p className="font-display text-3xl font-bold leading-none">
                    <Counter value={path.goal.goalDays} /> <span className="text-xl text-ink-2">/ {path.goal.goalDaysNeeded}</span>
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink-2">jours sans cigarette cumulés</p>
                </>
              )}
            </>
          ) : (
            <>
              <p className="text-xs font-extrabold uppercase tracking-widest text-ink-2">Palier {path.currentStep} sur {path.steps.length}</p>
              <p className="font-display text-4xl font-bold leading-none">
                <Counter value={step?.budget ?? 0} /> <span className="text-xl text-ink-2">par jour</span>
              </p>
              <p className="mt-1 text-sm font-bold text-ink-2">
                {last ? `Dernier palier : ton objectif` : `De ${prev} à ${step?.budget}`}
              </p>
            </>
          )}
        </div>
      </div>

      {!stop && step ? (
        <div className="mt-4">
          <MeterBar
            value={path.currentStep >= path.steps.length ? Math.min(1, path.goal.goalDays / Math.max(1, path.goal.goalDaysNeeded)) : dayRatio}
            tone="sun"
            height={12}
            label="Avancement du palier"
          />
          <p className="mt-2 flex items-start gap-2 text-sm font-bold">
            <CalendarClock size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-sun-text" />
            {path.held ? (
              <span>
                Tu restes ici encore {plural(path.holdRemaining, "jour suivi", "jours suivis")}, par choix. Le reste de ton parcours continue d'avancer.
              </span>
            ) : last ? (
              <span>
                Tiens ton objectif {plural(Math.max(0, path.goal.goalDaysNeeded - path.goal.goalDays), "jour de plus", "jours de plus")} (pas forcément d'affilée) pour finir.
              </span>
            ) : path.daysToNextStep !== null ? (
              <span>Encore {plural(path.daysToNextStep, "jour suivi", "jours suivis")} pour ouvrir le palier suivant.</span>
            ) : null}
          </p>
        </div>
      ) : null}

      {stop && path.stop && path.stop.daysUntil > 0 ? (
        <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">
          D'ici là, pas de budget : note simplement tes cigarettes, ça prépare le terrain. Le {frDate(path.stop.stopDay, true)}, le compteur démarre.
        </p>
      ) : null}
      {stop && path.stop && path.stop.daysUntil <= 0 ? (
        <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">
          Une cigarette ne remet rien à zéro : ce sont des jours cumulés, pas une série. Les étapes s'ouvrent au fil des jours sans cigarette.
        </p>
      ) : null}

      {path.canHold ? (
        <div className="mt-4">
          {path.held ? (
            <Button3D variant="ghost" block icon={<Play size={18} />} onClick={resume}>
              Reprendre le plan
            </Button3D>
          ) : (
            <Button3D variant="ghost" block icon={<PauseCircle size={18} />} onClick={() => setHoldOpen(true)}>
              Rester sur ce palier
            </Button3D>
          )}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => document.getElementById("palier-courant")?.scrollIntoView({ behavior: "smooth", block: "center" })}
        className="tap-none mt-1 inline-flex min-h-[44px] items-center gap-1.5 font-display text-sm font-semibold text-mint-text"
      >
        <Crosshair size={15} aria-hidden="true" />
        Voir où j'en suis sur le chemin
      </button>

      <Sheet open={holdOpen} onClose={() => setHoldOpen(false)} title="Rester sur ce palier">
        <div className="flex flex-col gap-3">
          <p className="text-base text-ink-2">
            Pas envie de descendre tout de suite ? C'est un choix, pas un échec. Ton budget reste à <b className="text-ink">{step?.budget} par jour</b> et tout le reste continue : l'œuf, les créatures, les séries, les quêtes.
          </p>
          <ul className="flex flex-col gap-1.5 rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">
            <li>Seuls les jours suivis comptent, les jours off ne changent rien.</li>
            <li>Tu peux reprendre le plan quand tu veux.</li>
            <li>Rien n'est retiré de ta collection.</li>
          </ul>
          <div role="group" aria-label="Combien de temps rester" className="flex gap-2">
            {[7, 14].map((n) => (
              <Chip key={n} selected={days === n} onClick={() => setDays(n)} className="flex-1 justify-center">
                {n} jours suivis
              </Chip>
            ))}
          </div>
          <Button3D block onClick={hold}>
            Rester {days} jours
          </Button3D>
          <Button3D variant="ghost" size="sm" block onClick={() => setHoldOpen(false)}>
            Finalement non
          </Button3D>
        </div>
      </Sheet>
    </Card>
  );
}
