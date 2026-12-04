"use client";

import { useId, useMemo, useState } from "react";
import { DEFAULT_BOX, DataTable, Readout, Scrub, W, YGrid, dayLabel, dm, fmt0, fmt2, fmtAuto, labelIndices, niceScale, plotH, plotW } from "./chart";

const BOX = { ...DEFAULT_BOX, l: 42 };

export interface SavingsPoint {
  dayKey: string;
  /** Cigarettes évitées cumulées jusqu'à ce jour (jours terminés, hors jours off). */
  cig: number;
  /** Euros cumulés. */
  money: number;
}

/** Cagnotte cumulée (euros, ou cigarettes évitées si aucun prix de paquet) : aire qui ne fait que monter, échelle depuis zéro. */
export function SavingsChart({ points, useMoney }: { points: SavingsPoint[]; useMoney: boolean }) {
  const uid = useId().replace(/:/g, "");
  const [sel, setSel] = useState<number | null>(null);
  const n = points.length;
  const val = (p: SavingsPoint) => (useMoney ? p.money : p.cig);

  const g = useMemo(() => {
    const maxV = Math.max(...points.map(val), 0.0001);
    const { max, ticks } = niceScale(maxV, 3, !useMoney);
    const pw = plotW(BOX);
    const ph = plotH(BOX);
    const x = (i: number) => BOX.l + (n <= 1 ? pw / 2 : (i / (n - 1)) * pw);
    const y = (v: number) => BOX.t + ph - (v / max) * ph;
    const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(val(p)).toFixed(1)}`).join(" ");
    const area = `${line} L${x(n - 1).toFixed(1)},${(BOX.t + ph).toFixed(1)} L${x(0).toFixed(1)},${(BOX.t + ph).toFixed(1)} Z`;
    return { max, ticks, x, y, line, area };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, useMoney, n]);

  const idx = sel ?? n - 1;
  const cur = points[idx];
  const fmtTick = (v: number) => (useMoney ? `${fmt0(v)} €` : fmt0(v));
  const readout = cur
    ? `${dayLabel(cur.dayKey)} · ${fmtAuto(cur.cig)} cigarette${cur.cig >= 2 ? "s" : ""} évitée${cur.cig >= 2 ? "s" : ""}${useMoney ? ` · ${fmt2(cur.money)} €` : ""}`
    : "";
  const last = points[n - 1];
  const desc = `Cumul depuis le début de la période : ${fmtAuto(last.cig)} cigarettes évitées${useMoney ? `, soit ${fmt2(last.money)} euros économisés` : ""}.`;

  return (
    <div>
      <Readout>{readout}</Readout>
      <svg viewBox={`0 0 ${W} ${BOX.h}`} className="block w-full select-none" role="group" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>{useMoney ? "Argent économisé" : "Cigarettes évitées"}</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <defs>
          <linearGradient id={`${uid}g`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" style={{ stopColor: "rgb(var(--sun))", stopOpacity: 0.55 }} />
            <stop offset="100%" style={{ stopColor: "rgb(var(--sun))", stopOpacity: 0.05 }} />
          </linearGradient>
        </defs>
        <YGrid box={BOX} ticks={g.ticks} max={g.max} format={fmtTick} />
        <path d={g.area} fill={`url(#${uid}g)`} />
        <path d={g.line} fill="none" className="stroke-sun-d" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        {cur ? (
          <g aria-hidden="true">
            <line x1={g.x(idx)} x2={g.x(idx)} y1={BOX.t} y2={BOX.t + plotH(BOX)} className="stroke-ink-2/40" strokeWidth={1.2} strokeDasharray="2 3" />
            <circle cx={g.x(idx)} cy={g.y(val(cur))} r={5.5} className="fill-sun stroke-sun-d" strokeWidth={2.5} />
          </g>
        ) : null}
        <g aria-hidden="true">
          {labelIndices(n).map((i, k, arr) => (
            <text key={i} x={g.x(i)} y={BOX.h - 7} textAnchor={k === 0 && arr.length > 1 ? "start" : k === arr.length - 1 && arr.length > 1 ? "end" : "middle"} className="fill-ink-2 text-[11px] font-bold">
              {dm(points[i].dayKey)}
            </text>
          ))}
        </g>
        <Scrub box={BOX} count={n} mode="point" onIndex={setSel} current={idx} label={readout} />
      </svg>
      <p className="mt-1 text-xs font-bold text-ink-2">Cumul sur la période, jours off et jours non notés exclus. Touche le graphique pour lire un jour.</p>
      <DataTable
        caption="Cumul des cigarettes évitées"
        head={useMoney ? ["Jour", "Évitées", "Économisé"] : ["Jour", "Évitées"]}
        rows={points.map((p) => (useMoney ? [dayLabel(p.dayKey), fmt0(p.cig), `${fmt2(p.money)} €`] : [dayLabel(p.dayKey), fmt0(p.cig)]))}
      />
    </div>
  );
}
