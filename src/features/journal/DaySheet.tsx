"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarOff, CheckCheck, CirclePlay, History, Info, ListPlus, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Souffle } from "@/art";
import { TRIGGERS, addDays, contextSummary, formatCount, portionLabel } from "@/engine";
import type { Portion, SmokeContext } from "@/engine";
import { StoreError, useApp, useDay } from "@/store";
import type { DayView } from "@/store";
import { Button3D, Pill, ProgressDots, Sheet, cigarettes, glyph, haptics, springSnappy, toast, useConfetti } from "@/ui";
import { AddPanel } from "./AddPanel";
import { ClosePanel } from "./ClosePanel";
import { EditPanel } from "./EditPanel";
import { RangePanel } from "./RangePanel";
import { dayLong, dayShortInline } from "./format";

type Panel = { kind: "day" } | { kind: "add" } | { kind: "range" } | { kind: "close" } | { kind: "edit"; id: string };

const TITLES: Record<Panel["kind"], string | null> = {
  day: null,
  add: "Ajouter une cigarette",
  range: "Plusieurs cigarettes oubliées",
  close: "Bilan de la journée",
  edit: "Modifier la cigarette",
};

const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface DaySheetProps {
  dayKey: string;
  open: boolean;
  onClose: () => void;
}

/** Détail d'un jour logique en feuille : liste, ajout à l'heure, ajout par plage, jour off, bilan. Les sous-écrans restent dans la même feuille. */
export function DaySheet({ dayKey, open, onClose }: DaySheetProps) {
  const [panel, setPanel] = useState<Panel>({ kind: "day" });
  const [confetti, fire] = useConfetti(50);
  const day = useDay(dayKey);

  const close = () => {
    onClose();
    // On revient à la liste une fois la feuille refermée.
    window.setTimeout(() => setPanel({ kind: "day" }), 350);
  };
  const toDay = () => setPanel({ kind: "day" });

  return (
    <>
      {confetti}
      <Sheet open={open} onClose={close} title={TITLES[panel.kind] ?? capFirst(dayLong(dayKey))}>
        {day ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={panel.kind === "edit" ? `edit-${panel.id}` : panel.kind}
              initial={{ opacity: 0, x: panel.kind === "day" ? -16 : 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: panel.kind === "day" ? 16 : -16 }}
              transition={springSnappy}
            >
              {panel.kind === "day" ? <DayPanel day={day} onPanel={setPanel} /> : null}
              {panel.kind === "add" ? <AddPanel day={day} onBack={toDay} /> : null}
              {panel.kind === "range" ? <RangePanel day={day} onBack={toDay} /> : null}
              {panel.kind === "edit" ? <EditPanel day={day} smokeId={panel.id} onBack={toDay} /> : null}
              {panel.kind === "close" ? (
                <ClosePanel
                  day={day}
                  onBack={toDay}
                  onClosed={() => {
                    fire();
                    toDay();
                  }}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        ) : null}
      </Sheet>
    </>
  );
}

function DayPanel({ day, onPanel }: { day: DayView; onPanel: (p: Panel) => void }) {
  const cutoff = useApp((s) => s.profile?.cutoffMin ?? 120);
  const firstDay = useApp((s) => s.profile?.firstDay ?? "");
  const beforeStart = day.dayKey < firstDay;

  const cutoffLabel = `${String(Math.floor(cutoff / 60)).padStart(2, "0")}:${String(cutoff % 60).padStart(2, "0")}`;

  const guard = (fn: () => void) => {
    try {
      fn();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Oups, ça n'a pas marché. Réessaie dans un instant.");
    }
  };

  const remove = (id: string, hhmm: string, trigger: string | undefined, portion: Portion, context: SmokeContext | undefined) => {
    guard(() => {
      useApp.getState().deleteSmoke(id);
      toast({
        message: `Cigarette de ${hhmm} supprimée`,
        action: {
          label: "Annuler",
          onAction: () => guard(() => void useApp.getState().addSmokeAt(day.dayKey, hhmm, trigger, { portion, context })),
        },
      });
    });
  };

  const setOff = () => {
    const wasClosed = day.status === "clos";
    const review = day.review;
    guard(() => {
      useApp.getState().setDayStatus(day.dayKey, "off");
      toast({
        message: "Jour mis de côté. Il ne compte nulle part.",
        action: {
          label: "Annuler",
          onAction: () =>
            guard(() => {
              useApp.getState().setDayStatus(day.dayKey, "suivi");
              if (wasClosed) useApp.getState().closeDay(day.dayKey, { mood: review?.mood ?? null, note: review?.note });
            }),
        },
      });
    });
  };

  const resume = () => {
    guard(() => {
      useApp.getState().setDayStatus(day.dayKey, "suivi");
      toast({
        message: "Suivi repris pour ce jour",
        tone: "success",
        action: { label: "Annuler", onAction: () => guard(() => useApp.getState().setDayStatus(day.dayKey, "off")) },
      });
    });
  };

  const reopen = () => {
    const review = day.review;
    guard(() => {
      useApp.getState().setDayStatus(day.dayKey, "suivi");
      toast({
        message: "Journée rouverte",
        action: {
          label: "Annuler",
          onAction: () => guard(() => void useApp.getState().closeDay(day.dayKey, { mood: review?.mood ?? null, note: review?.note })),
        },
      });
    });
  };

  const canEdit = day.editable && !day.isFuture;
  const triggerLabel = (id?: string) => (id ? (TRIGGERS.find((t) => t.id === id)?.label ?? id) : null);
  const nextDay = addDays(day.dayKey, 1);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {day.isToday ? <Pill tone="ink">Aujourd'hui</Pill> : null}
        {day.status === "off" ? <Pill tone="neutral" icon={<CalendarOff />}>Jour off</Pill> : null}
        {day.status === "clos" ? <Pill tone="mint" icon={<CheckCheck />}>Journée close</Pill> : null}
        {!canEdit && !beforeStart && !day.isFuture ? <Pill tone="neutral">Lecture seule</Pill> : null}
      </div>

      {day.status !== "off" ? (
        <div className="rounded-2xl bg-mist/70 p-4">
          <div className="flex items-end justify-between gap-3">
            <p className="font-display text-4xl font-bold leading-none tabular-nums">
              {formatCount(day.count)}
              <span className="ml-2 text-lg font-semibold text-ink-2">cigarette{day.count >= 2 ? "s" : ""}</span>
            </p>
            {day.budget !== null ? (
              <p className={`text-right text-sm font-extrabold ${day.over ? "text-lav-text" : "text-mint-text"}`}>
                {day.over ? `${formatCount(day.count - day.budget)} de plus que ton budget (${day.budget})` : `Budget : ${day.budget}`}
              </p>
            ) : null}
          </div>
          {day.budget !== null ? (
            <div className="mt-3">
              <ProgressDots total={day.budget} used={day.count} size="sm" label={`${cigarettes(day.count)} sur un budget de ${day.budget}`} showNext={false} />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="rounded-2xl bg-mist/70 p-4 text-base text-ink-2">
          Ce jour est mis de côté : il ne compte ni dans le plan, ni dans les stats, ni dans les séries. Rien n'est cassé, et tu peux le reprendre quand tu veux.
        </div>
      )}

      <p className="flex items-start gap-2 text-sm text-ink-2">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          {cutoff === 0
            ? "Ce jour va de minuit à minuit."
            : `Ce jour va de ${cutoffLabel} le ${dayShortInline(day.dayKey)} à ${cutoffLabel} le ${dayShortInline(nextDay)}. Après minuit, tes cigarettes comptent encore pour lui.`}
        </span>
      </p>

      {day.status !== "off" && day.why ? (
        <div className="rounded-2xl bg-lav-soft/70 p-3 text-sm" aria-label="Le pourquoi de cette journée">
          <p className="font-display text-base font-semibold text-ink">Le pourquoi du jour</p>
          <p className="mt-0.5 font-bold text-ink-2">
            {day.why.parts.join(" · ")}
            {day.why.detailed < day.smokes.length ? ` (${day.why.detailed} sur ${day.smokes.length} détaillées)` : ""}
          </p>
        </div>
      ) : null}

      {day.status !== "off" && day.review ? (
        <div className="rounded-2xl bg-mint-soft p-4 text-sm">
          <p className="font-display text-base font-semibold text-ink">Bilan du soir</p>
          <p className="mt-1 text-ink-2">
            {day.review.mood === "good" ? "Une bonne journée" : day.review.mood === "hard" ? "Une journée difficile" : day.review.mood === "ok" ? "Une journée comme ça" : "Journée bouclée"}
            {day.review.note ? ` : « ${day.review.note} »` : "."}
          </p>
        </div>
      ) : null}

      {day.status !== "off" ? (
        day.smokes.length > 0 ? (
          <ul className="flex flex-col gap-2" aria-label="Cigarettes du jour">
            {day.smokes.map((s) => {
              const after = cutoff > 0 && s.hhmm < cutoffLabel;
              const label = triggerLabel(s.trigger);
              const extra = contextSummary(s.context);
              return (
                <li key={s.id} className="flex items-center gap-1 rounded-2xl bg-surface-2 py-1.5 pl-3 pr-1">
                  <div className="min-w-[4.5rem]">
                    <p className="font-display text-xl font-semibold tabular-nums">
                      {s.hhmm}
                      {s.portion < 1 ? (
                        <span className="ml-1.5 rounded-full bg-lav-soft px-1.5 py-0.5 align-middle text-sm font-bold text-lav-text" aria-label={`portion : ${portionLabel(s.portion)}`}>
                          {glyph(s.portion)}
                        </span>
                      ) : null}
                    </p>
                    {after ? <p className="-mt-0.5 text-[11px] font-extrabold leading-tight text-ink-2">après minuit</p> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-bold ${label ? "text-ink" : "text-ink-2"}`}>{label ?? "Sans déclencheur"}</p>
                    {extra.length > 0 ? <p className="truncate text-xs font-bold text-ink-2">{extra.join(" · ")}</p> : null}
                    {s.source === "rattrapage" ? (
                      <p className="flex items-center gap-1 text-xs font-bold text-lav-text">
                        <History size={12} aria-hidden="true" /> Ajoutée après coup
                      </p>
                    ) : (
                      <p className="text-xs font-bold text-ink-2">Sur le moment</p>
                    )}
                  </div>
                  {canEdit ? (
                    <>
                      <button
                        type="button"
                        aria-label={`Modifier la cigarette de ${s.hhmm}`}
                        onClick={() => {
                          haptics.tap();
                          onPanel({ kind: "edit", id: s.id });
                        }}
                        className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-mist active:scale-90"
                      >
                        <Pencil size={18} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer la cigarette de ${s.hhmm}`}
                        onClick={() => {
                          haptics.soft();
                          remove(s.id, s.hhmm, s.trigger, s.portion, s.context);
                        }}
                        className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-mist active:scale-90"
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-line p-3">
            <div className="w-16 shrink-0">
              <Souffle mood={day.isFuture ? "sleepy" : "calm"} animated={false} label={false} />
            </div>
            <p className="text-sm font-bold text-ink-2">
              {beforeStart
                ? "C'était avant ton premier jour avec Nuageou."
                : day.isFuture
                  ? "Ce jour n'est pas encore arrivé."
                  : day.isToday
                    ? "Rien de noté pour l'instant. Une journée sans cigarette se clôt aussi."
                    : "Rien de noté ce jour-là. Si c'était une journée sans cigarette, clos-la pour la compter."}
            </p>
          </div>
        )
      ) : null}

      {beforeStart || day.isFuture ? null : !day.editable ? (
        <p className="rounded-2xl bg-mist/70 p-3 text-sm font-bold text-ink-2">On peut rattraper les 30 derniers jours seulement. Celui-ci reste consultable.</p>
      ) : (
        <div className="flex flex-col gap-1 pt-1">
          {day.status === "off" ? (
            <Button3D size="lg" block icon={<CirclePlay size={22} />} onClick={resume}>
              Reprendre le suivi
            </Button3D>
          ) : (
            <>
              <Button3D size="lg" block icon={<Plus size={22} />} onClick={() => onPanel({ kind: "add" })}>
                Ajouter une cigarette
              </Button3D>
              <Button3D variant="ghost" block icon={<ListPlus size={20} />} onClick={() => onPanel({ kind: "range" })}>
                Plusieurs oubliées, sur une plage
              </Button3D>
              {day.status === "clos" ? (
                <Button3D variant="ghost" block icon={<RotateCcw size={20} />} onClick={reopen}>
                  Rouvrir la journée
                </Button3D>
              ) : day.canClose ? (
                <Button3D variant="ghost" block icon={<CheckCheck size={20} />} onClick={() => onPanel({ kind: "close" })}>
                  Clore la journée
                </Button3D>
              ) : null}
              <Button3D variant="ghost" block icon={<CalendarOff size={20} />} onClick={setOff}>
                Mettre ce jour en off
              </Button3D>
            </>
          )}
        </div>
      )}
    </div>
  );
}
