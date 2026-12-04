"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { clockOf, mergeContext, tsAtClock } from "@/engine";
import type { ContextPatch, Portion, SmokeContext } from "@/engine";
import { StoreError, getNow, useApp } from "@/store";
import type { DayView } from "@/store";
import { Button3D, TimeWheel, toast } from "@/ui";
import { dayLong, isAfterMidnight } from "./format";
import { BackRow, DetailsBlock, PortionPicker, TriggerPicker } from "./parts";

export interface AddPanelProps {
  day: DayView;
  onBack: () => void;
}

/** Ajouter une cigarette à une heure précise du jour logique (entière ou en portion, avec ou sans détails). */
export function AddPanel({ day, onBack }: AddPanelProps) {
  const cutoff = useApp((s) => s.profile?.cutoffMin ?? 120);
  const tz = useApp((s) => s.profile?.tz);
  const [hhmm, setHhmm] = useState(() => (day.isToday ? clockOf(getNow(), tz) : "12:00"));
  const [trigger, setTrigger] = useState<string | null>(null);
  const [portion, setPortion] = useState<Portion>(1);
  const [context, setContext] = useState<SmokeContext>({});

  const afterMidnight = isAfterMidnight(hhmm, cutoff);
  const future = (() => {
    try {
      return tsAtClock(day.dayKey, hhmm, cutoff, tz) > getNow() + 60_000;
    } catch {
      return false;
    }
  })();

  const changeContext = (patch: ContextPatch) => setContext((c) => mergeContext(c, patch) ?? {});

  const submit = () => {
    try {
      const id = useApp.getState().addSmokeAt(day.dayKey, hhmm, trigger ?? undefined, { portion, context });
      toast({
        message: portion === 1 ? `Cigarette ajoutée à ${hhmm}` : `${portion === 0.5 ? "Demi-cigarette" : "Portion"} ajoutée à ${hhmm}`,
        tone: "success",
        action: { label: "Annuler", onAction: () => useApp.getState().deleteSmoke(id) },
      });
      onBack();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible d'ajouter cette cigarette.");
    }
  };

  return (
    <div>
      <BackRow onClick={onBack} />
      <p className="mb-1 text-base text-ink-2">
        {day.isToday ? "À quelle heure l'as-tu fumée ?" : `Pour le ${dayLong(day.dayKey)}, à quelle heure ?`}
      </p>
      <TimeWheel value={hhmm} onChange={setHhmm} className="my-2" />
      <p aria-live="polite" className="min-h-[2.5rem] text-center text-sm font-bold text-ink-2">
        {future
          ? "Cette heure n'est pas encore arrivée : choisis-en une plus tôt."
          : afterMidnight
            ? `Après minuit : elle compte encore pour la journée du ${dayLong(day.dayKey)}.`
            : ""}
      </p>
      <div className="mt-2 flex flex-col gap-4">
        <PortionPicker value={portion} onChange={setPortion} label="Seulement une moitié ?" />
        <TriggerPicker value={trigger} onChange={setTrigger} />
        <DetailsBlock context={context} onChange={changeContext} />
      </div>
      <Button3D size="lg" block className="mt-5" icon={<Plus size={22} />} haptic="soft" disabled={future} onClick={submit}>
        Ajouter à {hhmm}
      </Button3D>
    </div>
  );
}
