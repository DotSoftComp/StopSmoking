"use client";

import { useId, useState } from "react";
import type { AnticipationPoint, ComfortPoint, CountItem, WeekPoint } from "@/engine";
import { DEFAULT_BOX, DataTable, Legend, Readout, Scrub, W, YGrid, dm, fmt0, fmt1, niceScale, plotH, plotW } from "@/features/stats/chart";
import type { Box } from "@/features/stats/chart";

const SOFT_BOX: Box = { ...DEFAULT_BOX, h: 180 };

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

// ───────────── Sorties par semaine ─────────────

/** Barres par semaine : sorties tentées ou faites (lavande), dont menées à terme ou écourtées (menthe). */
export function WeeksChart({ weeks }: { weeks: WeekPoint[] }) {
  const uid = useId().replace(/:/g, "");
  const box = SOFT_BOX;
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(1, ...weeks.map((w) => w.attempted));
  const { max: top, ticks } = niceScale(max, 4, true);
  const pw = plotW(box);
  const ph = plotH(box);
  const cw = pw / weeks.length;
  const bw = Math.min(26, cw * 0.62);
  const current = sel ?? weeks.length - 1;
  const w = weeks[current];
  const total = weeks.reduce((n, x) => n + x.attempted, 0);
  const desc = `Sorties tentées ou faites par semaine sur ${weeks.length} semaines : ${weeks.map((x) => `semaine du ${dm(x.weekStart)}, ${x.attempted}`).join(" ; ")}. Total : ${total}.`;
  return (
    <div>
      <Readout>
        Semaine du {dm(w.weekStart)} : {plural(w.attempted, "sortie", "sorties")}
        {w.attempted ? `, dont ${w.done} menée${w.done > 1 ? "s" : ""}` : ""}
      </Readout>
      <svg viewBox={`0 0 ${W} ${box.h}`} className="block w-full select-none" role="img" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Sorties par semaine</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <YGrid box={box} ticks={ticks} max={top} />
        <g aria-hidden="true">
          {weeks.map((x, i) => {
            const cx = box.l + i * cw + cw / 2;
            const h1 = (x.attempted / top) * ph;
            const h2 = (x.done / top) * ph;
            const on = i === current;
            return (
              <g key={x.weekStart} opacity={on ? 1 : 0.8}>
                <rect x={cx - bw / 2} y={box.t + ph - h1} width={bw} height={Math.max(h1, x.attempted ? 3 : 0)} rx={6} className="fill-lav" />
                {x.done > 0 ? <rect x={cx - bw / 2 + 5} y={box.t + ph - h2} width={bw - 10} height={Math.max(h2, 3)} rx={4} className="fill-mint" /> : null}
                <text x={cx} y={box.h - 8} textAnchor="middle" className={on ? "fill-ink text-[10.5px] font-extrabold" : "fill-ink-2 text-[10.5px] font-bold"}>
                  {dm(x.weekStart)}
                </text>
              </g>
            );
          })}
        </g>
        <Scrub box={box} count={weeks.length} mode="band" onIndex={setSel} current={sel} label="Choisir une semaine" />
      </svg>
      <Legend
        items={[
          { label: "Tentées ou faites", swatch: <span className="h-2.5 w-2.5 rounded-sm bg-lav" /> },
          { label: "Menées (même écourtées)", swatch: <span className="h-2.5 w-2.5 rounded-sm bg-mint" /> },
        ]}
      />
      <DataTable caption="Sorties par semaine" head={["Semaine du", "Tentées ou faites", "Menées"]} rows={weeks.map((x) => [dm(x.weekStart), x.attempted, x.done])} />
    </div>
  );
}

// ───────────── Niveau confortable dans le temps ─────────────

/** Courbe en marches du niveau confortable (0 à 10) semaine après semaine. Elle ne redescend jamais : une situation apprivoisée le reste. */
export function ComfortChart({ series }: { series: ComfortPoint[] }) {
  const uid = useId().replace(/:/g, "");
  const box = SOFT_BOX;
  const [sel, setSel] = useState<number | null>(null);
  const pw = plotW(box);
  const ph = plotH(box);
  const x = (i: number) => box.l + (series.length === 1 ? pw / 2 : (i * pw) / (series.length - 1));
  const y = (v: number) => box.t + ph - (v / 10) * ph;
  const pts = series.map((p, i) => (p.level === null ? null : { x: x(i), y: y(p.level), v: p.level, i }));
  const real = pts.filter((p): p is { x: number; y: number; v: number; i: number } => p !== null);
  let path = "";
  real.forEach((p, k) => {
    if (k === 0) path = `M ${p.x} ${p.y}`;
    else path += ` H ${p.x} V ${p.y}`;
  });
  const current = sel ?? series.length - 1;
  const cur = series[current];
  const desc = `Niveau confortable par semaine : ${series.map((p) => `semaine du ${dm(p.weekStart)}, ${p.level === null ? "pas encore" : `${p.level} sur 10`}`).join(" ; ")}.`;
  return (
    <div>
      <Readout>
        Semaine du {dm(cur.weekStart)} : {cur.level === null ? "pas encore de situation apprivoisée" : `niveau confortable ${cur.level} sur 10`}
      </Readout>
      <svg viewBox={`0 0 ${W} ${box.h}`} className="block w-full select-none" role="img" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Niveau confortable dans le temps</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <YGrid box={box} ticks={[0, 2, 4, 6, 8, 10]} max={10} />
        <g aria-hidden="true">
          {path ? <path d={path} fill="none" className="stroke-lav" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /> : null}
          {real.map((p) => (
            <circle key={p.i} cx={p.x} cy={p.y} r={p.i === current ? 6 : 4} className={p.i === current ? "fill-lav-d stroke-surface" : "fill-lav stroke-surface"} strokeWidth="2" />
          ))}
          {series.map((p, i) =>
            i % 2 === 0 || i === series.length - 1 ? (
              <text key={p.weekStart} x={i === series.length - 1 ? x(i) + 6 : x(i)} y={box.h - 8} textAnchor={i === series.length - 1 ? "end" : "middle"} className="fill-ink-2 text-[10.5px] font-bold">
                {dm(p.weekStart)}
              </text>
            ) : null,
          )}
        </g>
        <Scrub box={box} count={series.length} mode="point" onIndex={setSel} current={sel} label="Choisir une semaine" />
      </svg>
      <DataTable caption="Niveau confortable par semaine" head={["Semaine du", "Niveau (sur 10)"]} rows={series.map((p) => [dm(p.weekStart), p.level === null ? "pas encore" : p.level])} />
    </div>
  );
}

// ───────────── Prévu contre vécu ─────────────

/** Pour chaque sortie : anxiété prévue (cercle creux) et pic vécu (point plein), reliés par un trait. Les 12 plus récentes. */
export function AnticipationChart({ points, avgBefore, avgPeak }: { points: AnticipationPoint[]; avgBefore: number | null; avgPeak: number | null }) {
  const uid = useId().replace(/:/g, "");
  const box = { ...SOFT_BOX, b: 14 };
  const [sel, setSel] = useState<number | null>(null);
  const list = points.slice(-12);
  const pw = plotW(box);
  const ph = plotH(box);
  const x = (i: number) => box.l + (list.length === 1 ? pw / 2 : (i * pw) / (list.length - 1));
  const y = (v: number) => box.t + ph - (v / 10) * ph;
  const cur = sel === null ? null : list[sel];
  const desc = `Pour chacune de tes ${list.length} dernières sorties, l'anxiété prévue et le pic vécu, sur 10 : ${list.map((p, i) => `sortie ${i + 1}, prévu ${p.before}, vécu ${p.peak}`).join(" ; ")}.`;
  return (
    <div>
      <Readout>
        {cur ? `Prévu ${cur.before} sur 10, pic vécu ${cur.peak} sur 10` : avgBefore !== null && avgPeak !== null ? `En moyenne : ${fmt1(avgBefore)} prévu, ${fmt1(avgPeak)} vécu` : "Touche un point pour le détail"}
      </Readout>
      <svg viewBox={`0 0 ${W} ${box.h}`} className="block w-full select-none" role="img" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Anxiété prévue et pic vécu</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <YGrid box={box} ticks={[0, 2, 4, 6, 8, 10]} max={10} />
        <g aria-hidden="true">
          {list.map((p, i) => (
            <g key={p.id} opacity={sel === null || sel === i ? 1 : 0.55}>
              <line x1={x(i)} x2={x(i)} y1={y(p.before)} y2={y(p.peak)} className="stroke-lav/60" strokeWidth="3" strokeLinecap="round" />
              <circle cx={x(i)} cy={y(p.before)} r={5.5} className="fill-surface stroke-lav" strokeWidth="2.5" />
              <circle cx={x(i)} cy={y(p.peak)} r={5.5} className="fill-lav-d stroke-surface" strokeWidth="2" />
            </g>
          ))}
        </g>
        <Scrub box={box} count={list.length} mode="point" onIndex={setSel} current={sel} label="Choisir une sortie" />
      </svg>
      <Legend
        items={[
          { label: "Prévu avant de partir", swatch: <span className="h-3 w-3 rounded-full border-2 border-lav bg-surface" /> },
          { label: "Pic vécu", swatch: <span className="h-3 w-3 rounded-full bg-lav-d" /> },
        ]}
      />
      <DataTable
        caption="Anxiété prévue et pic vécu"
        head={["Sortie", "Prévu", "Pic vécu", "À la fin"]}
        rows={list.map((p, i) => [`${i + 1}`, fmt0(p.before), fmt0(p.peak), p.end === null ? "–" : fmt0(p.end)])}
      />
    </div>
  );
}

// ───────────── Barres horizontales ─────────────

const ROW = 30;

/** Barres horizontales de dénombrements (ce qui aide, déclencheurs, lieux, moments, cigarettes autour des sorties). */
export function HBars({ items, title, unit = "fois", tone = "lav" }: { items: Array<Pick<CountItem, "id" | "label" | "count">>; title: string; unit?: string; tone?: "lav" | "mint" }) {
  const uid = useId().replace(/:/g, "");
  const shown = items.filter((i) => i.count > 0).slice(0, 8);
  const max = Math.max(1, ...shown.map((i) => i.count));
  const labelW = 124;
  const barW = W - labelW - 36;
  const h = Math.max(ROW, shown.length * ROW) + 4;
  const desc = shown.map((i) => `${i.label} : ${i.count} ${unit}`).join(" ; ");
  if (shown.length === 0) return <p className="rounded-2xl bg-mist/60 p-3 text-sm font-bold text-ink-2">Rien à montrer pour l&apos;instant.</p>;
  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="block w-full select-none" role="img" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
      <title id={`${uid}t`}>{title}</title>
      <desc id={`${uid}d`}>{desc}</desc>
      <g aria-hidden="true">
        {shown.map((it, i) => {
          const y = 2 + i * ROW;
          const w = Math.max(6, (it.count / max) * barW);
          return (
            <g key={it.id}>
              <text x={labelW - 8} y={y + ROW / 2 + 4} textAnchor="end" className="fill-ink text-[12px] font-bold">
                {it.label.length > 19 ? `${it.label.slice(0, 18)}…` : it.label}
              </text>
              <rect x={labelW} y={y + 5} width={barW} height={ROW - 10} rx={8} className="fill-mist" />
              <rect x={labelW} y={y + 5} width={w} height={ROW - 10} rx={8} className={tone === "mint" ? "fill-mint" : "fill-lav"} />
              <text x={labelW + w + 6} y={y + ROW / 2 + 4} className="fill-ink-2 text-[12px] font-extrabold">
                {fmt1(it.count).replace(",0", "")}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
