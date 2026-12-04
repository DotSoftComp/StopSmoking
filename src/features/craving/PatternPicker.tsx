"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { BreathingPattern } from "@/engine";
import { cn, haptics } from "@/ui";
import { BREATH_MAX_SEC, BREATH_PRESETS, normalizePattern, presetIdOf, toStoredPattern } from "./breath";

export interface PatternPickerProps {
  value: BreathingPattern;
  /** Appelé à chaque choix : le rythme est mémorisé tout de suite par l'appelant. */
  onChange: (p: BreathingPattern) => void;
  /** Identifiant unique (plusieurs sélecteurs peuvent coexister dans une page). */
  idBase?: string;
}

const FIELDS: ReadonlyArray<{ key: "inhale" | "holdIn" | "exhale" | "holdOut"; label: string; hint: string }> = [
  { key: "inhale", label: "Inspire", hint: "le cercle grandit" },
  { key: "holdIn", label: "Retiens", hint: "poumons pleins" },
  { key: "exhale", label: "Expire", hint: "le cercle rétrécit" },
  { key: "holdOut", label: "Retiens", hint: "poumons vides" },
];

/**
 * Choix du rythme : 5-2-5, 5-5, 4-6, 4-4-4-4 (respiration carrée) ou personnalisé
 * (inspire, retiens après l'inspiration, expire, retiens après l'expiration : 0 à 8 s).
 */
export function PatternPicker({ value, onChange, idBase = "rythme" }: PatternPickerProps) {
  const full = normalizePattern(value);
  const [custom, setCustom] = useState(() => presetIdOf(value) === "custom");
  const selected = custom ? "custom" : presetIdOf(value);

  const set = (key: (typeof FIELDS)[number]["key"], delta: number) => {
    const next = { ...full, [key]: Math.max(0, Math.min(BREATH_MAX_SEC, full[key] + delta)) };
    if (next.inhale + next.holdIn + next.exhale + next.holdOut < 2) return; // un cycle d'au moins 2 s
    haptics.select();
    onChange(toStoredPattern(next));
  };

  return (
    <div>
      <div role="radiogroup" aria-label="Rythme de respiration" className="grid grid-cols-2 gap-2.5">
        {BREATH_PRESETS.map((p) => (
          <Tile
            key={p.id}
            selected={selected === p.id}
            onSelect={() => {
              setCustom(false);
              onChange(toStoredPattern(p.pattern));
            }}
          >
            <span className="font-display text-xl font-bold leading-none">{p.label}</span>
            <span className="text-xs font-extrabold">{p.hint}</span>
          </Tile>
        ))}
        <Tile
          selected={selected === "custom"}
          className="col-span-2"
          onSelect={() => {
            setCustom(true);
          }}
        >
          <span className="font-display text-xl font-bold leading-none">Personnalisé</span>
          <span className="text-xs font-extrabold">Tu règles chaque temps</span>
        </Tile>
      </div>

      {selected === "custom" ? (
        <div className="mt-3 rounded-card bg-surface p-3 text-ink shadow-card" role="group" aria-label="Ton rythme, en secondes">
          {FIELDS.map((f, i) => {
            const v = full[f.key];
            const id = `${idBase}-${f.key}`;
            return (
              <div key={f.key} className={cn("flex items-center justify-between gap-3 py-1.5", i > 0 && "border-t border-line")}>
                <div className="min-w-0">
                  <p id={id} className="font-display text-base font-semibold leading-tight">
                    {f.label}
                    {i === 3 ? <span className="sr-only"> après l&apos;expiration</span> : null}
                    {i === 1 ? <span className="sr-only"> après l&apos;inspiration</span> : null}
                  </p>
                  <p className="text-xs font-bold text-ink-2">{f.hint}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`${f.label} ${f.hint} : une seconde de moins`}
                    disabled={v <= 0}
                    onClick={() => set(f.key, -1)}
                    className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink transition-transform active:scale-90 disabled:opacity-40"
                  >
                    <Minus size={20} aria-hidden="true" />
                  </button>
                  <output aria-labelledby={id} className="min-w-[3.2ch] text-center font-display text-2xl font-bold tabular-nums">
                    {v} s
                  </output>
                  <button
                    type="button"
                    aria-label={`${f.label} ${f.hint} : une seconde de plus`}
                    disabled={v >= BREATH_MAX_SEC}
                    onClick={() => set(f.key, 1)}
                    className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mint text-mint-ink transition-transform active:scale-90 disabled:opacity-40"
                  >
                    <Plus size={20} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
          {full.inhale === 0 || full.exhale === 0 ? (
            <p className="border-t border-line pt-2 text-xs font-bold text-ink-2">Sans inspiration ou sans expiration, le cercle change d&apos;un coup : c&apos;est possible, mais moins doux.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Tile({ selected, onSelect, children, className }: { selected: boolean; onSelect: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => {
        haptics.select();
        onSelect();
      }}
      className={cn(
        "tap-none relative flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-card border-2 px-2 py-2.5 text-ink transition-all duration-200 ease-spring active:scale-95",
        selected ? "border-lav-d bg-surface shadow-float" : "border-white/50 bg-surface/70 hover:bg-surface/85",
        className,
      )}
    >
      {children}
      {selected ? (
        <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-lav text-lav-ink shadow-card">
          <Check size={14} strokeWidth={3} />
        </span>
      ) : null}
    </button>
  );
}
