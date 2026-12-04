"use client";

import type { KeyboardEvent, PointerEvent, ReactNode } from "react";

/** Largeur logique commune à tous les graphiques (le SVG s'adapte à l'écran : 340 → ~1:1 sur un iPhone de 375 px). */
export const W = 340;

export interface Box {
  h: number;
  l: number;
  r: number;
  t: number;
  b: number;
}

export const DEFAULT_BOX: Box = { h: 190, l: 32, r: 10, t: 12, b: 26 };

export const plotW = (b: Box) => W - b.l - b.r;
export const plotH = (b: Box) => b.h - b.t - b.b;

const nf = (d: number) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmt0 = (v: number) => nf(0).format(v);
export const fmt1 = (v: number) => nf(1).format(v);
export const fmt2 = (v: number) => nf(2).format(v);
const nfMax2 = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
/** « 12 », « 12,5 » ou « 12,75 » : jusqu'à deux décimales (les cigarettes se comptent par quarts), sans zéros inutiles. */
export const fmtAuto = (v: number) => nfMax2.format(v);

/** Échelle « honnête » : de 0 à un maximum arrondi, quelques graduations rondes. */
export function niceScale(maxValue: number, target = 4, integer = false): { max: number; ticks: number[] } {
  const m = Math.max(maxValue, integer ? 1 : 0.0001);
  const raw = m / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  let step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  if (integer) step = Math.max(1, Math.round(step));
  const top = Math.ceil(m / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return { max: top, ticks };
}

/** « 2026-10-14 » → « 14/10 ». */
export const dm = (dayKey: string) => `${dayKey.slice(8, 10)}/${dayKey.slice(5, 7)}`;

const SHORT = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
/** « 2026-10-14 » → « mer. 14 oct. ». */
export function dayLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  return SHORT.format(new Date(Date.UTC(y, m - 1, d, 12)));
}

/** Indices des étiquettes de l'axe horizontal (toutes si peu de points, sinon 5 réparties). */
export function labelIndices(n: number): number[] {
  if (n <= 0) return [];
  if (n <= 8) return Array.from({ length: n }, (_, i) => i);
  const k = 4;
  return Array.from(new Set(Array.from({ length: k + 1 }, (_, i) => Math.round((i * (n - 1)) / k))));
}

/** Axe vertical : lignes de grille + étiquettes. `format` met en forme chaque graduation. */
export function YGrid({ box, ticks, max, format = fmt0 }: { box: Box; ticks: number[]; max: number; format?: (v: number) => string }) {
  const ph = plotH(box);
  return (
    <g aria-hidden="true">
      {ticks.map((v) => {
        const y = box.t + ph - (v / max) * ph;
        return (
          <g key={v}>
            <line x1={box.l} x2={W - box.r} y1={y} y2={y} className={v === 0 ? "stroke-ink-2/50" : "stroke-line"} strokeWidth={v === 0 ? 1.2 : 1} />
            <text x={box.l - 6} y={y + 4} textAnchor="end" className="fill-ink-2 text-[11px] font-bold">
              {format(v)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Zone transparente qui lit le doigt / la souris / les flèches du clavier et renvoie l'indice visé. */
export function Scrub({
  box,
  count,
  mode,
  onIndex,
  label,
  current,
  fractions,
}: {
  box: Box;
  count: number;
  /** point : n points répartis bord à bord · band : n colonnes. */
  mode: "point" | "band";
  onIndex: (i: number) => void;
  label: string;
  current: number | null;
  /** Positions réelles (0..1 sur la largeur du tracé) quand les points ne sont pas répartis régulièrement. */
  fractions?: number[];
}) {
  const pick = (e: PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width <= 0 || count <= 0) return;
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    let i: number;
    if (fractions && fractions.length) {
      i = 0;
      fractions.forEach((p, k) => {
        if (Math.abs(p - f) < Math.abs(fractions[i] - f)) i = k;
      });
    } else i = mode === "point" ? Math.round(f * (count - 1)) : Math.min(count - 1, Math.floor(f * count));
    onIndex(i);
  };
  const onKey = (e: KeyboardEvent<SVGRectElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const base = current ?? (e.key === "ArrowRight" ? -1 : count);
    onIndex(Math.min(count - 1, Math.max(0, base + (e.key === "ArrowRight" ? 1 : -1))));
  };
  return (
    <rect
      x={box.l}
      y={box.t}
      width={plotW(box)}
      height={plotH(box)}
      fill="transparent"
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, count - 1)}
      aria-valuenow={current ?? 0}
      aria-valuetext={label}
      style={{ touchAction: "pan-y", cursor: "crosshair", outlineOffset: -2 }}
      onPointerDown={pick}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || e.buttons > 0) pick(e);
      }}
      onKeyDown={onKey}
    />
  );
}

/** Ligne de lecture au-dessus d'un graphique : la valeur sélectionnée, en clair. */
export function Readout({ children }: { children: ReactNode }) {
  return <p className="mb-1 min-h-[1.5rem] font-display text-base font-semibold text-ink">{children}</p>;
}

/** Tableau de valeurs pour lecteurs d'écran et curieux (replié par défaut). */
export function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="tap-none flex min-h-tap cursor-pointer items-center font-extrabold text-mint-text">Voir les valeurs en détail</summary>
      <div className="max-h-56 overflow-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-surface-2">
            <tr>
              {head.map((h) => (
                <th key={h} scope="col" className="px-3 py-1.5 font-extrabold text-ink-2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line">
                {r.map((c, j) => (
                  <td key={j} className="px-3 py-1.5 tabular-nums">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Légende : petits échantillons + libellés. */
export function Legend({ items }: { items: Array<{ label: string; swatch: ReactNode }> }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5 text-xs font-bold text-ink-2">
          {it.swatch}
          {it.label}
        </li>
      ))}
    </ul>
  );
}
