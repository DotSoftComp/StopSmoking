"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { contextPatchBetween, mergeContext, tsAtClock } from "@/engine";
import type { ContextPatch, Portion, SmokeContext } from "@/engine";
import { StoreError, getNow, useApp } from "@/store";
import type { DayView } from "@/store";
import { Button3D, TimeWheel, toast } from "@/ui";
import { dayLong, isAfterMidnight } from "./format";
import { BackRow, DetailsBlock, PortionPicker, TriggerPicker } from "./parts";

export interface EditPanelProps {
  day: DayView;
  smokeId: string;
  onBack: () => void;
}

/** Modifier l'heure, la portion, le déclencheur ou les détails d'une cigarette. */
export function EditPanel({ day, smokeId, onBack }: EditPanelProps) {
  const cutoff = useApp((s) => s.profile?.cutoffMin ?? 120);
  const tz = useApp((s) => s.profile?.tz);
  const smoke = day.smokes.find((s) => s.id === smokeId);
  const [hhmm, setHhmm] = useState(smoke?.hhmm ?? "12:00");
  const [trigger, setTrigger] = useState<string | null>(smoke?.trigger ?? null);
  const [portion, setPortion] = useState<Portion>(smoke?.portion ?? 1);
  const [context, setContext] = useState<SmokeContext>(smoke?.context ?? {});

  if (!smoke) {
    return (
      <div>
        <BackRow onClick={onBack} />
        <p className="text-base text-ink-2">Cette cigarette n'existe plus.</p>
      </div>
    );
  }

  const afterMidnight = isAfterMidnight(hhmm, cutoff);
  const future = (() => {
    try {
      return tsAtClock(day.dayKey, hhmm, cutoff, tz) > getNow() + 60_000;
    } catch {
      return false;
    }
  })();
  const contextPatch = contextPatchBetween(smoke.context, context);
  const changed =
    hhmm !== smoke.hhmm || (trigger ?? null) !== (smoke.trigger ?? null) || portion !== smoke.portion || Object.keys(contextPatch).length > 0;

  const changeContext = (patch: ContextPatch) => setContext((c) => mergeContext(c, patch) ?? {});

  const submit = () => {
    try {
      const patch: { hhmm?: string; trigger?: string | null; portion?: Portion; context?: ContextPatch } = {};
      if (hhmm !== smoke.hhmm) patch.hhmm = hhmm;
      if ((trigger ?? null) !== (smoke.trigger ?? null)) patch.trigger = trigger;
      if (portion !== smoke.portion) patch.portion = portion;
      if (Object.keys(contextPatch).length > 0) patch.context = contextPatch;
      useApp.getState().editSmoke(smoke.id, patch);
      const before = { hhmm: smoke.hhmm, trigger: smoke.trigger ?? null, portion: smoke.portion, context: contextPatchBetween(context, smoke.context) };
      toast({
        message: "Cigarette modifiée",
        tone: "success",
        action: { label: "Annuler", onAction: () => useApp.getState().editSmoke(smoke.id, before) },
      });
      onBack();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de modifier cette cigarette.");
    }
  };

  return (
    <div>
      <BackRow onClick={onBack} />
      <p className="mb-1 text-base text-ink-2">Elle était notée à {smoke.hhmm}. Tu peux corriger l'heure, la portion ou le pourquoi.</p>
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
      <Button3D size="lg" block className="mt-5" icon={<Check size={22} />} haptic="soft" disabled={future || !changed} onClick={submit}>
        {changed ? `Enregistrer (${hhmm})` : "Rien n'a changé"}
      </Button3D>
    </div>
  );
}
