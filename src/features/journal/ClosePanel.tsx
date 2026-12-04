"use client";

import { useState } from "react";
import { CloudRain, Meh, Moon, Smile } from "lucide-react";
import type { ReviewMood } from "@/engine";
import { StoreError, useApp } from "@/store";
import type { DayView } from "@/store";
import { Button3D, Chip, ProgressDots, cigarettes, haptics, playSound, toast } from "@/ui";
import { BackRow } from "./parts";

export interface ClosePanelProps {
  day: DayView;
  onBack: () => void;
  onClosed: () => void;
}

const MOODS: ReadonlyArray<{ id: ReviewMood; label: string; Icon: typeof Smile }> = [
  { id: "good", label: "Bonne", Icon: Smile },
  { id: "ok", label: "Moyenne", Icon: Meh },
  { id: "hard", label: "Difficile", Icon: CloudRain },
];

/** Le bilan du soir : confirmer le compte, noter l'humeur, clore la journée. */
export function ClosePanel({ day, onBack, onClosed }: ClosePanelProps) {
  const [mood, setMood] = useState<ReviewMood | null>(null);
  const [note, setNote] = useState("");

  const summary =
    day.count === 0
      ? "Aucune cigarette notée : une journée sans cigarette ?"
      : day.budget === null
        ? `Tu as noté ${cigarettes(day.count)}.`
        : day.over
          ? `${cigarettes(day.count)} pour un budget de ${day.budget}. Une journée plus lourde ne retire rien à ce que tu as construit.`
          : `${cigarettes(day.count)} pour un budget de ${day.budget}. Bien joué.`;

  const submit = () => {
    try {
      useApp.getState().closeDay(day.dayKey, { mood, note: note.trim() || undefined });
      haptics.success();
      playSound("success");
      toast({ message: "Journée bouclée. Dors bien !", tone: "success" });
      onClosed();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de clore cette journée.");
    }
  };

  return (
    <div>
      <BackRow onClick={onBack} />
      <div className="rounded-2xl bg-mist/70 p-4">
        <p className="font-display text-lg font-semibold">Tout est noté ?</p>
        <p className="mt-1 text-base text-ink-2">{summary}</p>
        {day.budget !== null ? (
          <div className="mt-3">
            <ProgressDots total={day.budget} used={day.count} size="sm" label={`${cigarettes(day.count)} sur ${day.budget}`} />
          </div>
        ) : null}
      </div>
      <p className="mt-2 text-sm text-ink-2">Clore la journée, c'est la compter dans ton parcours, même sans cigarette. Tu pourras la rouvrir si tu as oublié quelque chose.</p>

      <p className="mb-2 mt-4 font-display text-base font-semibold" id="humeur">
        Comment était-elle ? <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span>
      </p>
      <div role="group" aria-labelledby="humeur" className="flex flex-wrap gap-2">
        {MOODS.map(({ id, label, Icon }) => (
          <Chip key={id} selected={mood === id} leading={<Icon size={18} aria-hidden="true" />} onClick={() => setMood(mood === id ? null : id)}>
            {label}
          </Chip>
        ))}
      </div>

      <label htmlFor="note" className="mb-2 mt-4 block font-display text-base font-semibold">
        Un mot pour toi <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span>
      </label>
      <textarea
        id="note"
        value={note}
        maxLength={280}
        rows={3}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Ce qui a aidé, ce qui a été dur…"
        className="w-full resize-none rounded-2xl border-2 border-line bg-surface px-4 py-3 font-body text-base text-ink placeholder:text-ink-2/70"
      />

      <Button3D size="lg" block className="mt-4" icon={<Moon size={22} />} haptic="success" onClick={submit}>
        Clore la journée
      </Button3D>
    </div>
  );
}
