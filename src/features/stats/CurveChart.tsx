"use client";

import { useId, useMemo, useState } from "react";
import type { CurvePoint } from "@/engine";
import { cigarettes } from "@/ui/plural";
import { DEFAULT_BOX, DataTable, Legend, Readout, Scrub, W, YGrid, dayLabel, dm, fmt1, fmtAuto, labelIndices, niceScale, plotH, plotW } from "./chart";

const BOX = DEFAULT_BOX;

/** Courbe réel contre plan : échelle de zéro au maximum, plan en pointillés, jours au-dessus du plan en lavande, jours off hachurés. */
export function CurveChart({ curve, rangeLabel }: { curve: CurvePoint[]; rangeLabel: string }) {
  const uid = useId().replace(/:/g, "");
  const n = curve.length;
  const [sel, setSel] = useState<number | null>(null);

  const geo = useMemo(() => {
    const maxV = Math.max(1, ...curve.map((c) => Math.max(c.count ?? 0, c.plan ?? 0)));
    const { max, ticks } = niceScale(maxV, 4, true);
    const pw = plotW(BOX);
    const ph = plotH(BOX);
    const x = (i: number) => BOX.l + (n <= 1 ? pw / 2 : (i / (n - 1)) * pw);
    const y = (v: number) => BOX.t + ph - (v / max) * ph;
    const step = n <= 1 ? pw : pw / (n - 1);

    let real = "";
    let pen = false;
    curve.forEach((c, i) => {
      if (c.count === null) {
        pen = false;
        return;
      }
      real += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(c.count).toFixed(1)} `;
      pen = true;
    });

    let plan = "";
    let planPen = false;
    curve.forEach((c, i) => {
      if (c.plan === null) {
        planPen = false;
        return;
      }
      const a = Math.max(BOX.l, x(i) - step / 2);
      const b = Math.min(BOX.l + pw, x(i) + step / 2);
      plan += `${planPen ? "L" : "M"}${a.toFixed(1)},${y(c.plan).toFixed(1)} L${b.toFixed(1)},${y(c.plan).toFixed(1)} `;
      planPen = true;
    });
    return { max, ticks, x, y, step, real, plan };
  }, [curve, n]);

  const lastWithData = useMemo(() => {
    for (let i = n - 1; i >= 0; i--) if (curve[i].count !== null) return i;
    return n - 1;
  }, [curve, n]);
  const idx = sel ?? lastWithData;
  const cur = curve[idx];

  const counts = curve.filter((c) => c.count !== null) as Array<CurvePoint & { count: number }>;
  const avg = counts.length ? counts.reduce((a, c) => a + c.count, 0) / counts.length : 0;
  const plans = counts.filter((c) => c.plan !== null);
  const avgPlan = plans.length ? plans.reduce((a, c) => a + (c.plan ?? 0), 0) / plans.length : null;
  const underPlan = avgPlan !== null && avg <= avgPlan + 0.05;

  const desc = `Cigarettes par jour, ${rangeLabel}. Moyenne ${fmt1(avg)} par jour${avgPlan !== null ? `, plan moyen ${fmt1(avgPlan)}` : ""}. ${counts.length} jours notés sur ${n}.`;
  const readout = cur
    ? cur.off
      ? `${dayLabel(cur.dayKey)} · jour off`
      : cur.count === null
        ? `${dayLabel(cur.dayKey)} · rien de noté`
        : `${dayLabel(cur.dayKey)} · ${cigarettes(cur.count)}${cur.plan !== null ? ` · plan ${cur.plan}` : ""}`
    : "";

  const { x, y, step } = geo;
  const showDots = n <= 31;

  return (
    <div>
      <p className={`mb-2 text-sm font-bold ${underPlan ? "text-mint-text" : "text-lav-text"}`}>
        {fmt1(avg)} par jour en moyenne{avgPlan !== null ? ` (plan : ${fmt1(avgPlan)})` : ""}.{" "}
        {avgPlan === null ? "" : underPlan ? "Tu es dans ton plan, bravo." : "Un peu au-dessus du plan : ça arrive, il t'attend."}
      </p>
      <Readout>{readout}</Readout>
      <svg viewBox={`0 0 ${W} ${BOX.h}`} className="block w-full select-none" role="group" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Réel contre plan</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <defs>
          <pattern id={`${uid}h`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" className="fill-surface" />
            <rect width="3" height="6" className="fill-mist" />
          </pattern>
        </defs>
        <YGrid box={BOX} ticks={geo.ticks} max={geo.max} />
        {curve.map((c, i) =>
          c.off ? <rect key={`off${c.dayKey}`} x={Math.max(BOX.l, x(i) - step / 2)} y={BOX.t} width={Math.min(step, W - BOX.r - Math.max(BOX.l, x(i) - step / 2))} height={plotH(BOX)} fill={`url(#${uid}h)`} opacity={0.9} /> : null,
        )}
        {geo.plan ? <path d={geo.plan} fill="none" className="stroke-ink-2" strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" /> : null}
        {geo.real ? <path d={geo.real} fill="none" className="stroke-mint-d" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {showDots
          ? curve.map((c, i) =>
              c.count === null ? null : (
                <circle key={c.dayKey} cx={x(i)} cy={y(c.count)} r={c.over ? 4.8 : 3.6} className={c.over ? "fill-lav stroke-lav-d" : "fill-mint stroke-mint-d"} strokeWidth={2} />
              ),
            )
          : null}
        {cur && cur.count !== null ? (
          <g aria-hidden="true">
            <line x1={x(idx)} x2={x(idx)} y1={BOX.t} y2={BOX.t + plotH(BOX)} className="stroke-ink-2/40" strokeWidth={1.2} strokeDasharray="2 3" />
            <circle cx={x(idx)} cy={y(cur.count)} r={7} fill="none" className="stroke-ink" strokeWidth={2.5} />
          </g>
        ) : cur ? (
          <line x1={x(idx)} x2={x(idx)} y1={BOX.t} y2={BOX.t + plotH(BOX)} className="stroke-ink-2/40" strokeWidth={1.2} strokeDasharray="2 3" aria-hidden="true" />
        ) : null}
        <g aria-hidden="true">
          {labelIndices(n).map((i, k, arr) => (
            <text key={i} x={x(i)} y={BOX.h - 7} textAnchor={k === 0 && arr.length > 1 ? "start" : k === arr.length - 1 && arr.length > 1 ? "end" : "middle"} className="fill-ink-2 text-[11px] font-bold">
              {dm(curve[i].dayKey)}
            </text>
          ))}
        </g>
        <Scrub box={BOX} count={n} mode="point" onIndex={setSel} current={idx} label={readout} />
      </svg>
      <Legend
        items={[
          { label: "Réel", swatch: <span className="inline-block h-1 w-5 rounded-full bg-mint-d" aria-hidden="true" /> },
          { label: "Plan", swatch: <span className="inline-block w-5 border-t-2 border-dashed border-ink-2" aria-hidden="true" /> },
          { label: "Au-dessus du plan", swatch: <span className="inline-block h-3 w-3 rounded-full border-2 border-lav-d bg-lav" aria-hidden="true" /> },
          { label: "Jour off", swatch: <span className="inline-block h-3 w-3 rounded-[3px] bg-mist" aria-hidden="true" /> },
        ]}
      />
      <p className="mt-1 text-xs font-bold text-ink-2">Touche ou fais glisser le graphique pour lire un jour. L'échelle part toujours de zéro.</p>
      <DataTable
        caption="Cigarettes par jour et plan"
        head={["Jour", "Réel", "Plan"]}
        rows={curve.map((c) => [dayLabel(c.dayKey), c.off ? "off" : c.count === null ? "rien de noté" : fmtAuto(c.count), c.plan === null ? "-" : fmtAuto(c.plan)])}
      />
    </div>
  );
}
