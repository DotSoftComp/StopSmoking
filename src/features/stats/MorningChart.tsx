"use client";

import { useId, useMemo, useState } from "react";
import { addDays, diffDays } from "@/engine";
import type { FirstDelay } from "@/engine";
import { DEFAULT_BOX, DataTable, Legend, Readout, Scrub, W, YGrid, dayLabel, dm, labelIndices, plotH, plotW } from "./chart";

const BOX = { ...DEFAULT_BOX, l: 44 };

/** 95 → « 1 h 35 », 40 → « 40 min ». */
export function spokenMinutes(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} h` : `${h} h ${String(r).padStart(2, "0")}`;
}

/** Délai entre le réveil et la première cigarette : plus la ligne monte, plus tu patientes. Les jours sans cigarette du matin n'ont pas de point. */
/** Réponse donnée à l'inscription : phrase et repère (minutes) pour la ligne de départ. */
export const DECLARED_DELAY: Record<FirstDelay, { label: string; minutes: number }> = {
  "5min": { label: "dans les 5 minutes", minutes: 5 },
  "30min": { label: "entre 5 et 30 minutes après", minutes: 18 },
  "60min": { label: "entre 30 et 60 minutes après", minutes: 45 },
  long: { label: "plus d'une heure après", minutes: 75 },
};

export function MorningChart({
  series,
  from,
  to,
  average,
  declared,
}: {
  series: Array<{ dayKey: string; minutes: number }>;
  from: string;
  to: string;
  average: number;
  /** Délai déclaré à l'inscription (facultatif). */
  declared?: FirstDelay;
}) {
  const ref = declared ? DECLARED_DELAY[declared] : null;
  const uid = useId().replace(/:/g, "");
  const [sel, setSel] = useState<number | null>(null);
  const days = Math.max(1, diffDays(from, to) + 1);
  const n = series.length;

  const g = useMemo(() => {
    const maxV = Math.max(...series.map((s) => s.minutes), average, ref?.minutes ?? 0, 10);
    const step = [10, 15, 30, 60, 120, 240, 480].find((st) => maxV / st <= 3.2) ?? 480;
    const max = Math.ceil(maxV / step) * step;
    const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
    const pw = plotW(BOX);
    const ph = plotH(BOX);
    const xd = (k: number) => BOX.l + (days <= 1 ? pw / 2 : (k / (days - 1)) * pw);
    const x = (dayKey: string) => xd(diffDays(from, dayKey));
    const y = (v: number) => BOX.t + ph - (v / max) * ph;
    const line = series.map((s, i) => `${i === 0 ? "M" : "L"}${x(s.dayKey).toFixed(1)},${y(s.minutes).toFixed(1)}`).join(" ");
    return { max, ticks, x, y, xd, line };
  }, [series, average, days, from, ref?.minutes]);

  const idx = sel ?? n - 1;
  const cur = series[idx];
  const readout = cur ? `${dayLabel(cur.dayKey)} · première cigarette ${spokenMinutes(cur.minutes)} après le réveil` : "";

  // Tendance : première moitié contre seconde moitié des points.
  const half = Math.floor(n / 2);
  const avg = (a: Array<{ minutes: number }>) => (a.length ? a.reduce((s, p) => s + p.minutes, 0) / a.length : 0);
  const delta = n >= 6 ? Math.round(avg(series.slice(n - half)) - avg(series.slice(0, half))) : null;
  const trend =
    delta === null
      ? null
      : delta >= 10
        ? `Tu patientes ${spokenMinutes(delta)} de plus qu'au début de cette période. C'est du temps gagné.`
        : delta <= -10
          ? "Un peu plus tôt qu'au début de cette période : ça varie d'une semaine à l'autre, rien de grave."
          : "À peu près stable. Chaque minute de patience au réveil compte.";

  const tickLabel = (v: number) => (v === 0 ? "0" : v >= 60 && v % 60 === 0 ? `${v / 60} h` : v >= 60 ? spokenMinutes(v).replace(" ", "") : `${v} min`);
  const labelIdx = labelIndices(days).map((k) => addDays(from, k));

  return (
    <div>
      <p className="mb-2 text-sm font-bold text-mint-text">En moyenne {spokenMinutes(average)} après le réveil. {trend}</p>
      {ref ? <p className="mb-2 text-sm text-ink-2">À l'inscription, tu disais allumer ta première {ref.label} le réveil.</p> : null}
      <Readout>{readout}</Readout>
      <svg viewBox={`0 0 ${W} ${BOX.h}`} className="block w-full select-none" role="group" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Délai avant la première cigarette</title>
        <desc id={`${uid}d`}>{`Minutes entre le réveil et la première cigarette, ${n} jours. Moyenne ${spokenMinutes(average)}.`}</desc>
        <YGrid box={BOX} ticks={g.ticks} max={g.max} format={tickLabel} />
        <line x1={BOX.l} x2={W - BOX.r} y1={g.y(average)} y2={g.y(average)} className="stroke-ink-2" strokeWidth={1.6} strokeDasharray="5 4" aria-hidden="true" />
        {ref ? <line x1={BOX.l} x2={W - BOX.r} y1={g.y(ref.minutes)} y2={g.y(ref.minutes)} className="stroke-sun-text" strokeWidth={1.6} strokeDasharray="2 4" aria-hidden="true" /> : null}
        {n > 1 ? <path d={g.line} fill="none" className="stroke-mint-d" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {series.map((s) => (
          <circle key={s.dayKey} cx={g.x(s.dayKey)} cy={g.y(s.minutes)} r={3.6} className="fill-mint stroke-mint-d" strokeWidth={2} />
        ))}
        {cur ? (
          <g aria-hidden="true">
            <line x1={g.x(cur.dayKey)} x2={g.x(cur.dayKey)} y1={BOX.t} y2={BOX.t + plotH(BOX)} className="stroke-ink-2/40" strokeWidth={1.2} strokeDasharray="2 3" />
            <circle cx={g.x(cur.dayKey)} cy={g.y(cur.minutes)} r={7} fill="none" className="stroke-ink" strokeWidth={2.5} />
          </g>
        ) : null}
        <g aria-hidden="true">
          {labelIdx.map((dk, k, arr) => (
            <text key={dk} x={g.x(dk)} y={BOX.h - 7} textAnchor={k === 0 && arr.length > 1 ? "start" : k === arr.length - 1 && arr.length > 1 ? "end" : "middle"} className="fill-ink-2 text-[11px] font-bold">
              {dm(dk)}
            </text>
          ))}
        </g>
        <Scrub box={BOX} count={n} mode="point" fractions={series.map((s) => (days <= 1 ? 0.5 : diffDays(from, s.dayKey) / (days - 1)))} onIndex={setSel} current={idx} label={readout} />
      </svg>
      <Legend
        items={[
          { label: "Chaque jour", swatch: <span className="inline-block h-3 w-3 rounded-full border-2 border-mint-d bg-mint" aria-hidden="true" /> },
          { label: "Moyenne", swatch: <span className="inline-block w-5 border-t-2 border-dashed border-ink-2" aria-hidden="true" /> },
          ...(ref ? [{ label: "Au départ", swatch: <span className="inline-block w-5 border-t-2 border-dotted border-sun-text" aria-hidden="true" /> }] : []),
        ]}
      />
      <DataTable caption="Délai avant la première cigarette" head={["Jour", "Après le réveil"]} rows={series.map((s) => [dayLabel(s.dayKey), spokenMinutes(s.minutes)])} />
    </div>
  );
}
