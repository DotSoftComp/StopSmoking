"use client";

import { useId } from "react";
import { W, fmtAuto } from "./chart";

export interface TriggerRow {
  id: string;
  label: string;
  count: number;
  share: number;
}

const ROW = 36;
const LABEL_W = 104;
const BAR_X = LABEL_W + 6;
const BAR_MAX = 118;

/** Répartition des déclencheurs : barres horizontales classées, avec le nombre et la part en clair. */
export function TriggersChart({ rows, unknown }: { rows: TriggerRow[]; unknown: number }) {
  const uid = useId().replace(/:/g, "");
  const aggregate = rows.length > 7;
  const top = aggregate ? rows.slice(0, 6) : rows;
  const rest = aggregate ? rows.slice(6) : [];
  const list: TriggerRow[] = rest.length
    ? [...top, { id: "reste", label: "Le reste", count: rest.reduce((a, r) => a + r.count, 0), share: rest.reduce((a, r) => a + r.share, 0) }]
    : top;
  const max = Math.max(...list.map((r) => r.count), 1);
  const h = list.length * ROW + 4;
  const desc = list.map((r) => `${r.label} : ${fmtAuto(r.count)} (${Math.round(r.share * 100)} %)`).join(", ");

  return (
    <div>
      <p className="mb-2 text-sm font-bold text-lav-text">
        {list[0].label} revient le plus : {fmtAuto(list[0].count)} {list[0].count >= 2 ? "cigarettes" : "cigarette"} ({Math.round(list[0].share * 100)} %).
      </p>
      <svg viewBox={`0 0 ${W} ${h}`} className="block w-full" role="img" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Déclencheurs</title>
        <desc id={`${uid}d`}>{desc}</desc>
        {list.map((r, i) => {
          const y = i * ROW + 2;
          const bw = Math.max(6, (r.count / max) * BAR_MAX);
          return (
            <g key={r.id} aria-hidden="true">
              <text x={LABEL_W} y={y + ROW / 2 + 1} textAnchor="end" className="fill-ink text-[12.5px] font-bold">
                {r.label}
              </text>
              <rect x={BAR_X} y={y + 6} width={BAR_MAX} height={ROW - 14} rx={(ROW - 14) / 2} className="fill-mist" />
              <rect x={BAR_X} y={y + 6} width={bw} height={ROW - 14} rx={(ROW - 14) / 2} className={i === 0 ? "fill-lav-d" : "fill-lav"} />
              <text x={BAR_X + BAR_MAX + 8} y={y + ROW / 2 + 1} className="fill-ink-2 text-[12px] font-extrabold">
                {fmtAuto(r.count)} · {Math.round(r.share * 100)} %
              </text>
            </g>
          );
        })}
      </svg>
      {unknown > 0 ? (
        <p className="mt-2 text-xs font-bold text-ink-2">
          {fmtAuto(unknown)} cigarette{unknown >= 2 ? "s" : ""} sans déclencheur noté. Plus tu en notes, plus ce tableau t'en dit sur toi.
        </p>
      ) : null}
    </div>
  );
}
