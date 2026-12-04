"use client";

import { useId, useState } from "react";
import { emotionPhrase } from "@/engine";
import type { AutomaticBucket, EmotionIntensity, HeatMap } from "@/engine";
import { Segmented } from "./Segmented";
import { DEFAULT_BOX, DataTable, Legend, Readout, Scrub, W, YGrid, fmt0, fmtAuto, fmt1, niceScale, plotH, plotW } from "./chart";

// ───────────── Carte heure × motif (ou heure × émotion) ─────────────

const LABEL_W = 100;
const CELL_H = 30;

/** Valeur dans une case étroite : entière dès 10 (24), sinon au plus deux décimales (4,25) ; le détail exact est dans le tableau. */
const cellText = (v: number) => (v >= 10 ? String(Math.round(v)) : fmtAuto(v));
const HEAD_H = 24;

/** Carte de chaleur : lignes = motifs (ou émotions), colonnes = tranches de 3 h, teinte = nombre de cigarettes. */
export function HeatChart({ trigger, emotion }: { trigger: HeatMap; emotion: HeatMap }) {
  const uid = useId().replace(/:/g, "");
  const [kind, setKind] = useState<"trigger" | "emotion">(trigger.rows.length > 0 || emotion.rows.length === 0 ? "trigger" : "emotion");
  const map = kind === "trigger" ? trigger : emotion;
  const cols = map.cols.length;
  const cw = (W - LABEL_W - 4) / cols;
  const h = HEAD_H + map.rows.length * CELL_H + 6;

  const best = (() => {
    let top = { r: 0, c: 0, v: 0 };
    map.cells.forEach((line, r) => line.forEach((v, c) => v > top.v && (top = { r, c, v })));
    return top.v > 0 ? top : null;
  })();
  const hourLabel = (from: number) => `${from} h`;
  const desc = best
    ? `Carte des cigarettes par ${kind === "trigger" ? "motif" : "émotion"} et par tranche de trois heures. La case la plus chargée : ${map.rows[best.r].label} entre ${hourLabel(map.cols[best.c].from)} et ${hourLabel((map.cols[best.c].from + 3) % 24)}, ${fmtAuto(best.v)} cigarettes.`
    : "Carte vide.";

  return (
    <div>
      <Segmented
        label="Lire la carte par"
        value={kind}
        options={[
          { value: "trigger", label: "Motifs" },
          { value: "emotion", label: "Émotions" },
        ]}
        onChange={setKind}
      />
      {map.rows.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-mist/60 p-3 text-sm font-bold text-ink-2">
          {kind === "trigger" ? "Aucun motif noté pour l'instant." : "Aucune émotion notée pour l'instant : elle se note dans « Plus de détails »."}
        </p>
      ) : (
        <>
          {best ? (
            <p className="mb-1 mt-3 text-sm font-bold text-lav-text">
              Le plus chargé : {map.rows[best.r].label.toLowerCase()}, entre {hourLabel(map.cols[best.c].from)} et {hourLabel((map.cols[best.c].from + 3) % 24)} ({fmtAuto(best.v)}).
            </p>
          ) : null}
          <svg viewBox={`0 0 ${W} ${h}`} className="mt-1 block w-full select-none" role="img" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
            <title id={`${uid}t`}>Carte heure et {kind === "trigger" ? "motif" : "émotion"}</title>
            <desc id={`${uid}d`}>{desc}</desc>
            <g aria-hidden="true">
              {map.cols.map((c, j) => (
                <text key={j} x={LABEL_W + j * cw + cw / 2} y={HEAD_H - 8} textAnchor="middle" className="fill-ink-2 text-[11px] font-bold">
                  {c.from} h
                </text>
              ))}
              {map.rows.map((r, i) => {
                const y = HEAD_H + i * CELL_H;
                return (
                  <g key={r.id}>
                    <text x={LABEL_W - 8} y={y + CELL_H / 2 + 4} textAnchor="end" className="fill-ink text-[12px] font-bold">
                      {r.label.length > 15 ? `${r.label.slice(0, 14)}…` : r.label}
                    </text>
                    {map.cells[i].map((v, j) => {
                      const t = map.max > 0 ? v / map.max : 0;
                      return (
                        <g key={j}>
                          <rect x={LABEL_W + j * cw + 1.5} y={y + 1.5} width={cw - 3} height={CELL_H - 3} rx={7} className="fill-mist" />
                          {v > 0 ? <rect x={LABEL_W + j * cw + 1.5} y={y + 1.5} width={cw - 3} height={CELL_H - 3} rx={7} className="fill-lav-d" opacity={0.18 + 0.82 * t} /> : null}
                          {v > 0 ? (
                            <text x={LABEL_W + j * cw + cw / 2} y={y + CELL_H / 2 + 4} textAnchor="middle" className={`${t > 0.5 ? "fill-white" : "fill-ink"} text-[11.5px] font-extrabold`}>
                              {cellText(v)}
                            </text>
                          ) : null}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </svg>
          <p className="mt-1 text-xs font-bold text-ink-2">Chaque colonne couvre trois heures, à partir de l&apos;heure indiquée. Plus c&apos;est foncé, plus il y a de cigarettes.</p>
          <DataTable
            caption="Cigarettes par tranche de trois heures"
            head={["", ...map.cols.map((c) => `${c.from} h`)]}
            rows={map.rows.map((r, i) => [r.label, ...map.cells[i].map((v) => (v > 0 ? fmtAuto(v) : "·"))])}
          />
        </>
      )}
    </div>
  );
}

// ───────────── Évolution des cigarettes automatiques ─────────────

const ABOX = { ...DEFAULT_BOX, h: 180 };

/** Barres empilées : automatiques, autres détaillées, non détaillées. Par jour (≤ 14 jours) ou par semaine. */
export function AutomaticChart({ buckets, unit }: { buckets: AutomaticBucket[]; unit: "day" | "week" }) {
  const uid = useId().replace(/:/g, "");
  const n = buckets.length;
  const [sel, setSel] = useState<number | null>(null);
  const maxV = Math.max(...buckets.map((b) => b.total), 1);
  const { max, ticks } = niceScale(maxV, 3, true);
  const pw = plotW(ABOX);
  const ph = plotH(ABOX);
  const slot = pw / Math.max(1, n);
  const bw = Math.max(6, Math.min(26, slot - 4));
  const last = n - 1;
  const idx = sel ?? last;
  const b = buckets[idx];
  const what = unit === "day" ? b.label : `semaine du ${b.label}`;
  const sharePct = b.detailed > 0 ? Math.round((b.automatic / b.detailed) * 100) : null;
  const readout = `${what} : ${fmtAuto(b.total)} cigarette${b.total >= 2 ? "s" : ""}, dont ${fmtAuto(b.automatic)} automatique${b.automatic >= 2 ? "s" : ""}${sharePct !== null ? ` (${sharePct} % des détaillées)` : ""}`;
  const totalAuto = buckets.reduce((a, x) => a + x.automatic, 0);
  const totalDetailed = buckets.reduce((a, x) => a + x.detailed, 0);
  const desc = `Cigarettes par ${unit === "day" ? "jour" : "semaine"}, avec la part automatique. Au total ${fmtAuto(totalAuto)} automatiques sur ${fmtAuto(totalDetailed)} cigarettes détaillées.`;
  const labelIdx = n <= 8 ? buckets.map((_, i) => i) : [0, Math.round((n - 1) / 2), n - 1];

  return (
    <div>
      <Readout>{readout}</Readout>
      <svg viewBox={`0 0 ${W} ${ABOX.h}`} className="block w-full select-none" role="group" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Cigarettes automatiques</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <YGrid box={ABOX} ticks={ticks} max={max} />
        {buckets.map((bk, i) => {
          const x = ABOX.l + i * slot + (slot - bw) / 2;
          const base = ABOX.t + ph;
          const hAuto = (bk.automatic / max) * ph;
          const hOther = (Math.max(0, bk.detailed - bk.automatic) / max) * ph;
          const hRest = (Math.max(0, bk.total - bk.detailed) / max) * ph;
          return (
            <g key={bk.key}>
              {hRest > 0 ? <rect x={x} y={base - hAuto - hOther - hRest} width={bw} height={hRest} rx={3} className="fill-mist" /> : null}
              {hOther > 0 ? <rect x={x} y={base - hAuto - hOther} width={bw} height={hOther} rx={hRest > 0 ? 0 : 3} className="fill-lav" /> : null}
              {hAuto > 0 ? <rect x={x} y={base - hAuto} width={bw} height={hAuto} rx={3} className="fill-lav-d" /> : null}
              {bk.total === 0 ? <rect x={x} y={base - 1.5} width={bw} height={1.5} rx={0.75} className="fill-mist" /> : null}
              {i === idx ? <rect x={x - 2} y={ABOX.t - 2} width={bw + 4} height={ph + 2} rx={5} fill="none" className="stroke-ink" strokeWidth={2} aria-hidden="true" /> : null}
            </g>
          );
        })}
        <g aria-hidden="true">
          {labelIdx.map((i) => (
            <text key={i} x={ABOX.l + i * slot + slot / 2} y={ABOX.h - 7} textAnchor="middle" className="fill-ink-2 text-[11px] font-bold">
              {buckets[i].label}
            </text>
          ))}
        </g>
        <Scrub box={ABOX} count={n} mode="band" onIndex={setSel} current={idx} label={readout} />
      </svg>
      <Legend
        items={[
          { label: "Automatiques", swatch: <span className="h-3 w-3 rounded-[4px] bg-lav-d" aria-hidden="true" /> },
          { label: "Autres, détaillées", swatch: <span className="h-3 w-3 rounded-[4px] bg-lav" aria-hidden="true" /> },
          { label: "Sans détail", swatch: <span className="h-3 w-3 rounded-[4px] bg-mist" aria-hidden="true" /> },
        ]}
      />
      <DataTable
        caption="Cigarettes automatiques"
        head={[unit === "day" ? "Jour" : "Semaine du", "Total", "Automatiques", "Détaillées"]}
        rows={buckets.map((x) => [x.label, fmtAuto(x.total), fmtAuto(x.automatic), fmtAuto(x.detailed)])}
      />
    </div>
  );
}

// ───────────── Émotion contre intensité de l'envie ─────────────

const ROW = 38;
const ELABEL_W = 96;
const BAR_X = ELABEL_W + 6;
const BAR_W = 150;

/** Intensité moyenne de l'envie (1 à 5) pour chaque émotion notée, avec le nombre de cigarettes derrière. */
export function EmotionIntensityChart({ rows }: { rows: EmotionIntensity[] }) {
  const uid = useId().replace(/:/g, "");
  const list = rows.slice(0, 8);
  const h = list.length * ROW + 22;
  const desc = list.map((r) => `${r.label} : envie moyenne ${fmt1(r.mean)} sur 5, ${r.n} cigarette${r.n > 1 ? "s" : ""}`).join(". ");
  const top = list[0];
  return (
    <div>
      {top ? (
        <p className="mb-2 text-sm font-bold text-lav-text">
          {top.n >= 3 ? `Avec ${emotionPhrase(top.id)}, l'envie est la plus forte en moyenne (${fmt1(top.mean)} sur 5).` : `Pour l'instant, ${emotionPhrase(top.id)} ressort (${fmt1(top.mean)} sur 5), mais sur peu de cigarettes.`}
        </p>
      ) : null}
      <svg viewBox={`0 0 ${W} ${h}`} className="block w-full" role="img" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Émotion et intensité de l&apos;envie</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <g aria-hidden="true">
          {[1, 2, 3, 4, 5].map((k) => (
            <g key={k}>
              <line x1={BAR_X + (BAR_W * k) / 5} x2={BAR_X + (BAR_W * k) / 5} y1={2} y2={h - 20} className="stroke-line" strokeWidth={1} />
              <text x={BAR_X + (BAR_W * k) / 5} y={h - 6} textAnchor="middle" className="fill-ink-2 text-[11px] font-bold">
                {k}
              </text>
            </g>
          ))}
          {list.map((r, i) => {
            const y = i * ROW + 4;
            const w = Math.max(6, (r.mean / 5) * BAR_W);
            const thin = r.n < 3;
            return (
              <g key={r.id}>
                <text x={ELABEL_W} y={y + ROW / 2 - 1} textAnchor="end" className="fill-ink text-[12.5px] font-bold">
                  {r.label.length > 13 ? `${r.label.slice(0, 12)}…` : r.label}
                </text>
                <rect x={BAR_X} y={y + 8} width={BAR_W} height={ROW - 18} rx={(ROW - 18) / 2} className="fill-mist" />
                <rect x={BAR_X} y={y + 8} width={w} height={ROW - 18} rx={(ROW - 18) / 2} className={i === 0 && !thin ? "fill-lav-d" : "fill-lav"} opacity={thin ? 0.55 : 1} />
                <text x={BAR_X + BAR_W + 8} y={y + ROW / 2 - 1} className="fill-ink-2 text-[12px] font-extrabold">
                  {fmt1(r.mean)} · {fmt0(r.n)} cig.
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <p className="mt-1 text-xs font-bold text-ink-2">Intensité de 1 (légère) à 5 (très forte). Les barres pâles reposent sur moins de 3 cigarettes : à prendre avec prudence.</p>
      <DataTable
        caption="Émotion et intensité de l'envie"
        head={["Émotion", "Moyenne", "Cigarettes"]}
        rows={list.map((r) => [r.label, `${fmt1(r.mean)} / 5`, fmt0(r.n)])}
      />
    </div>
  );
}
