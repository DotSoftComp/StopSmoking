"use client";

import { CloudRain, CloudSun, Minus, MoonStar, Plus, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { clockOf, StoreError, useApp } from "@/store";
import type { TodayView } from "@/store";
import { Button3D, Counter, Sheet, TimeField, cn, formatHHMM, glyph, haptics, toast, useConfetti } from "@/ui";
import { suspendCelebrations } from "@/features/celebrations/gate";

type Mood = "good" | "ok" | "hard";

const MOODS: ReadonlyArray<{ id: Mood; label: string; icon: ReactNode }> = [
  { id: "good", label: "Plutôt bien", icon: <Sun size={26} aria-hidden /> },
  { id: "ok", label: "Moyenne", icon: <CloudSun size={26} aria-hidden /> },
  { id: "hard", label: "Difficile", icon: <CloudRain size={26} aria-hidden /> },
];

function plural(n: number, one: string, many: string) {
  return n >= 2 ? many : one; // en français, 1 et 1,5 restent au singulier
}

/**
 * Bilan du soir : confirmer le nombre, ajouter des oubliées (« N entre HH:MM et HH:MM »), humeur facultative,
 * puis clore la journée. Pendant qu'il est ouvert, les célébrations attendent.
 */
export function EveningReview({ open, onClose, today, wakeMin, tz }: { open: boolean; onClose: () => void; today: TodayView; wakeMin: number; tz?: string }) {
  const [mood, setMood] = useState<Mood | null>(null);
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [n, setN] = useState(1);
  const [from, setFrom] = useState(formatHHMM(wakeMin));
  const [to, setTo] = useState("12:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confetti, fire] = useConfetti(70);

  useEffect(() => {
    if (!open) return;
    setMood(null);
    setNote("");
    setAdding(false);
    setN(1);
    setError(null);
    setFrom(formatHHMM(wakeMin));
    setTo(clockOf(Date.now(), tz));
  }, [open, wakeMin, tz]);

  useEffect(() => (open ? suspendCelebrations() : undefined), [open]);

  const addForgotten = () => {
    setError(null);
    try {
      const ids = useApp.getState().addSmokesInRange(today.dayKey, from, to, n);
      haptics.soft();
      toast({ message: `${ids.length} ${plural(ids.length, "cigarette ajoutée", "cigarettes ajoutées")} à ta journée.`, tone: "success", duration: 2400 });
      setAdding(false);
      setN(1);
    } catch (e) {
      setError(e instanceof StoreError ? e.message : "Impossible d'ajouter ces cigarettes.");
    }
  };

  const finish = () => {
    setBusy(true);
    setError(null);
    try {
      useApp.getState().closeDay(today.dayKey, { mood, note: note.trim() || undefined });
      fire();
      haptics.success();
      toast({ message: "Journée bouclée. À demain !", tone: "success" });
      window.setTimeout(onClose, 450);
    } catch (e) {
      setError(e instanceof StoreError ? e.message : "Impossible de terminer la journée.");
    } finally {
      setBusy(false);
    }
  };

  const budget = today.budget;
  return (
    <>
      {confetti}
      <Sheet open={open} onClose={onClose} title="Ton bilan du soir">
        <div className="flex flex-col gap-4 pb-1">
          <div className="rounded-card bg-surface-2 p-4 text-center">
            <p className="text-sm font-bold text-ink-2">Tu as noté</p>
            <p className={cn("font-display text-5xl font-bold leading-tight", today.day.over ? "text-lav-text" : "text-ink")}>
              <Counter value={today.count} format={(v) => glyph(Math.round(v * 4) / 4)} />
              {budget !== null ? <span className="text-2xl font-semibold text-ink-2"> / {budget}</span> : null}
            </p>
            <p className="text-sm font-bold text-ink-2">{plural(today.count, "cigarette", "cigarettes")} aujourd&apos;hui</p>
          </div>

          <div>
            <h3 className="mb-2 font-display text-lg font-semibold">Tout est noté ?</h3>
            {!adding ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button3D variant="ghost" block size="sm" onClick={() => setAdding(true)}>
                  J&apos;en ai oublié
                </Button3D>
              </div>
            ) : (
              <div className="flex flex-col gap-3 rounded-card border-2 border-line p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-base font-semibold">Combien d&apos;oubliées ?</span>
                  <div className="flex items-center gap-2" role="group" aria-label="Nombre d'oubliées">
                    <button
                      type="button"
                      aria-label="Moins"
                      disabled={n <= 1}
                      onClick={() => setN((v) => Math.max(1, v - 1))}
                      className="tap-none flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink disabled:opacity-40"
                    >
                      <Minus size={20} aria-hidden />
                    </button>
                    <span className="w-8 text-center font-display text-2xl font-bold tabular-nums" aria-live="polite">
                      {n}
                    </span>
                    <button
                      type="button"
                      aria-label="Plus"
                      disabled={n >= 30}
                      onClick={() => setN((v) => Math.min(30, v + 1))}
                      className="tap-none flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink disabled:opacity-40"
                    >
                      <Plus size={20} aria-hidden />
                    </button>
                  </div>
                </div>
                <TimeField label="Entre" value={from} onChange={setFrom} minuteStep={5} />
                <TimeField label="et" value={to} onChange={setTo} minuteStep={5} />
                <div className="flex gap-2">
                  <Button3D size="sm" className="flex-1" onClick={addForgotten}>
                    Ajouter
                  </Button3D>
                  <Button3D size="sm" variant="ghost" onClick={() => setAdding(false)}>
                    Non
                  </Button3D>
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-2 font-display text-lg font-semibold">Ta journée, c&apos;était comment ?</h3>
            <div role="radiogroup" aria-label="Humeur du jour" className="grid grid-cols-3 gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mood === m.id}
                  onClick={() => {
                    haptics.select();
                    setMood(mood === m.id ? null : m.id);
                  }}
                  className={cn(
                    "tap-none flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-card border-2 border-b-4 px-1 py-2 text-center font-display text-sm font-semibold transition-colors active:translate-y-0.5",
                    mood === m.id ? "border-lav-text bg-lav-soft text-ink" : "border-line bg-surface text-ink",
                  )}
                >
                  <span className={mood === m.id ? "text-lav-text" : "text-ink-2"}>{m.icon}</span>
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="review-note" className="mb-1.5 block font-display text-base font-semibold">
              Un mot pour toi <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span>
            </label>
            <textarea
              id="review-note"
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 160))}
              rows={2}
              maxLength={160}
              placeholder="Ce qui a été facile, ce qui a été dur…"
              className="w-full resize-none rounded-btn border-2 border-line bg-surface px-3 py-2 font-body text-base font-semibold text-ink placeholder:text-ink-2/70 focus-visible:border-mint-d"
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-2xl bg-lav-soft px-3 py-2 text-sm font-bold text-lav-text">
              {error}
            </p>
          ) : null}

          <Button3D block size="lg" icon={<MoonStar size={22} aria-hidden />} loading={busy} haptic={false} onClick={finish}>
            Terminer ma journée
          </Button3D>
          <Button3D block variant="ghost" onClick={onClose}>
            Pas maintenant
          </Button3D>
        </div>
      </Sheet>
    </>
  );
}
