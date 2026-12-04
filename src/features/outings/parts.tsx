"use client";

import Link from "next/link";
import { useId } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, Info, Minus, Plus } from "lucide-react";
import { DISCLAIMER } from "@/engine";
import type { Feeling } from "@/engine";
import { Card, cn, haptics } from "@/ui";

/** Champ de texte commun (16 px : iOS ne zoome pas au focus). */
export const inputClass =
  "w-full rounded-2xl border-2 border-line bg-surface px-4 text-base font-bold text-ink outline-none placeholder:font-semibold placeholder:text-ink-2/60 focus:border-lav";

/** Retour vers le hub du module (cible ≥ 44 px). */
export function BackLink({ href = "/outings", label = "Mes sorties", className }: { href?: string; label?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("tap-none -ml-2 mb-1 inline-flex min-h-tap items-center gap-1.5 rounded-2xl px-2 font-display text-base font-semibold text-lav-text no-underline", className)}
    >
      <ArrowLeft size={20} aria-hidden="true" />
      {label}
    </Link>
  );
}

/** Le texte « carnet, pas soin » : visible à la première ouverture et dans l'écran d'aide. */
export function Disclaimer({ className, tone = "mist" }: { className?: string; tone?: "mist" | "lavender" | "solid" }) {
  return (
    <Card tone={tone} padding="md" as="aside" aria-label="À savoir" className={cn("flex items-start gap-3", className)}>
      <Info size={22} className="mt-0.5 shrink-0 text-lav-text" aria-hidden="true" />
      <p className="text-sm font-bold leading-snug text-ink">{DISCLAIMER}</p>
    </Card>
  );
}

/** Titre de bloc (h2) avec icône facultative. */
export function BlockTitle({ children, icon, id, className }: { children: ReactNode; icon?: ReactNode; id?: string; className?: string }) {
  return (
    <h2 id={id} className={cn("flex items-center gap-2 font-display text-xl font-semibold", className)}>
      {icon ? (
        <span aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-lav-soft text-lav-text [&>svg]:h-[18px] [&>svg]:w-[18px]">
          {icon}
        </span>
      ) : null}
      {children}
    </h2>
  );
}

// ───────────── Visages (ressenti de 1 à 5) ─────────────

const FACE_FILL: Record<Feeling, string> = {
  1: "fill-lav-soft",
  2: "fill-lav-soft",
  3: "fill-mist",
  4: "fill-mint-soft",
  5: "fill-sun-soft",
};
/** Courbure de la bouche : de la moue (−) au grand sourire (+). */
const MOUTH: Record<Feeling, string> = {
  1: "M 17 33 Q 24 26 31 33",
  2: "M 18 32 Q 24 28.5 30 32",
  3: "M 18 31 L 30 31",
  4: "M 17.5 29.5 Q 24 35 30.5 29.5",
  5: "M 16.5 28.5 Q 24 38 31.5 28.5",
};

/** Un visage dessiné, sans rouge : du lavande (difficile) au soleil (très bien). */
export function Face({ value, size = 44, className }: { value: Feeling; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className={className}>
      <circle cx="24" cy="24" r="21" className={cn(FACE_FILL[value], "stroke-ink-2/40")} strokeWidth="2" />
      <circle cx="17" cy="20" r="2.2" className="fill-ink" />
      <circle cx="31" cy="20" r="2.2" className="fill-ink" />
      {value === 1 ? <path d="M 13 16.5 L 20 14.5 M 35 16.5 L 28 14.5" className="stroke-ink-2" strokeWidth="1.8" strokeLinecap="round" /> : null}
      <path d={MOUTH[value]} fill="none" className="stroke-ink" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const FEELING_LABELS: Record<Feeling, string> = { 1: "Très difficile", 2: "Plutôt difficile", 3: "Moyen", 4: "Plutôt bien", 5: "Très bien" };
export const feelingLabel = (f: Feeling | null | undefined): string => (f ? FEELING_LABELS[f] : "");

/** Cinq visages en groupe radio (cibles ≥ 56 px). `value` null : rien de choisi. */
export function FaceScale({ value, onChange, label, allowClear = false }: { value: Feeling | null; onChange: (v: Feeling | null) => void; label: string; allowClear?: boolean }) {
  const faces: Feeling[] = [1, 2, 3, 4, 5];
  return (
    <div>
      <div role="radiogroup" aria-label={label} className="flex justify-between gap-1.5">
        {faces.map((f) => {
          const on = value === f;
          return (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={FEELING_LABELS[f]}
              onClick={() => {
                haptics.select();
                onChange(on && allowClear ? null : f);
              }}
              className={cn(
                "tap-none flex min-h-[60px] flex-1 items-center justify-center rounded-2xl border-2 transition-transform duration-200 ease-spring active:scale-90",
                on ? "scale-105 border-lav-d bg-surface shadow-float" : "border-line bg-surface/80",
              )}
            >
              <Face value={f} size={40} />
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-1.5 min-h-[1.25rem] text-center text-sm font-extrabold text-ink-2">
        {value ? FEELING_LABELS[value] : " "}
      </p>
    </div>
  );
}

// ───────────── Curseur 0 à 10 ─────────────

/** Anxiété ou intensité de 0 à 10 : grand nombre, curseur, boutons − / +. Les bornes sont nommées, jamais jugées. */
export function ScalePicker({
  value,
  onChange,
  label,
  low = "Aucune",
  high = "Maximale",
  hint,
}: {
  value: number | null;
  onChange: (v: number) => void;
  label: string;
  low?: string;
  high?: string;
  hint?: ReactNode;
}) {
  const id = useId();
  const v = value ?? 0;
  const set = (n: number) => onChange(Math.min(10, Math.max(0, Math.round(n))));
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="min-w-0 flex-1 font-display text-base font-semibold leading-snug">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Moins : ${label}`}
            onClick={() => {
              haptics.select();
              set(v - 1);
            }}
            className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink active:scale-90"
          >
            <Minus size={20} aria-hidden="true" />
          </button>
          <output htmlFor={id} className={cn("min-w-[3.4rem] text-center font-display text-3xl font-bold tabular-nums", value === null ? "text-ink-2/50" : "text-lav-text")}>
            {value === null ? "–" : `${v}`}
            <span className="text-base font-semibold text-ink-2">/10</span>
          </output>
          <button
            type="button"
            aria-label={`Plus : ${label}`}
            onClick={() => {
              haptics.select();
              set(v + 1);
            }}
            className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink active:scale-90"
          >
            <Plus size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={10}
        step={1}
        value={v}
        onChange={(e) => set(Number(e.target.value))}
        onPointerDown={() => {
          if (value === null) set(v);
        }}
        aria-valuetext={`${v} sur 10`}
        className="nu-range mt-1"
        style={{ ["--pct" as string]: `${v * 10}%` }}
      />
      <div className="flex justify-between text-xs font-extrabold text-ink-2" aria-hidden="true">
        <span>0 · {low}</span>
        <span>10 · {high}</span>
      </div>
      {hint ? <p className="mt-1 text-sm font-semibold text-ink-2">{hint}</p> : null}
    </div>
  );
}

// ───────────── Puces à choix multiples ─────────────

/** Groupe de puces : plusieurs choix possibles, tous facultatifs. */
export function MultiChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ReadonlyArray<{ id: T; label: string }>;
  value: readonly T[];
  onChange: (v: T[]) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              haptics.select();
              onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id]);
            }}
            className={cn(
              "tap-none inline-flex min-h-tap items-center rounded-2xl border-2 px-3.5 font-body text-sm font-extrabold transition-colors duration-150",
              on ? "border-lav-d bg-lav-soft text-ink" : "border-line bg-surface text-ink hover:border-lav/60",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Groupe de puces à choix unique (re-toucher efface si `clearable`). */
export function SingleChips<T extends string>({
  options,
  value,
  onChange,
  label,
  clearable = true,
}: {
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T | null;
  onChange: (v: T | null) => void;
  label: string;
  clearable?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              haptics.select();
              onChange(on && clearable ? null : o.id);
            }}
            className={cn(
              "tap-none inline-flex min-h-tap items-center rounded-2xl border-2 px-3.5 font-body text-sm font-extrabold transition-colors duration-150",
              on ? "border-lav-d bg-lav-soft text-ink" : "border-line bg-surface text-ink hover:border-lav/60",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Petits points de difficulté (10 au plus), pleins jusqu'à `value`. Lavande, jamais rouge. */
export function DifficultyDots({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-[3px]", className)} role="img" aria-label={`Difficulté ${value} sur 10`}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} aria-hidden="true" className={cn("h-2 w-2 rounded-full", i < value ? "bg-lav" : "bg-mist")} />
      ))}
    </span>
  );
}

/** « 12 min », « 1 h 05 » : durée lisible depuis des secondes. */
export function durationLabel(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

/** « 14:32 » depuis un instant (fuseau de l'appareil). */
export function hhmmOf(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const dayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
/** « mercredi 10 juin » depuis une clé de jour. */
export function longDay(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const s = dayFmt.format(new Date(Date.UTC(y, m - 1, d, 12)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
