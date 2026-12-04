"use client";

import { useId, useMemo, useState } from "react";
import { cigarettes } from "@/ui/plural";
import { DEFAULT_BOX, DataTable, Readout, Scrub, W, YGrid, fmt0, fmtAuto, niceScale, plotH, plotW } from "./chart";

const BOX = { ...DEFAULT_BOX, h: 170 };

const hourLabel = (h: number) => `${h} h`;

/**
 * Les 24 heures de la journée logique (la journée commence à l'heure de fin de journée, par exemple 2 h) :
 * hauteur = nombre de cigarettes, teinte lavande plus foncée aux heures les plus chargées.
 */
export function HoursChart({ byHour, startHour, total }: { byHour: number[]; startHour: number; total: number }) {
  const uid = useId().replace(/:/g, "");
  const [sel, setSel] = useState<number | null>(null);

  const order = useMemo(() => Array.from({ length: 24 }, (_, i) => (startHour + i) % 24), [startHour]);
  const values = order.map((h) => byHour[h] ?? 0);
  const maxV = Math.max(...values, 1);
  const { max, ticks } = niceScale(maxV, 3, true);
  const pw = plotW(BOX);
  const ph = plotH(BOX);
  const slot = pw / 24;
  const bw = slot - 3;
  const peak = values.indexOf(Math.max(...values));

  // Fenêtre de 2 heures la plus chargée (circulaire dans la journée logique).
  const bestStart = useMemo(() => {
    let best = 0;
    let bestSum = -1;
    for (let i = 0; i < 23; i++) {
      const s = values[i] + values[i + 1];
      if (s > bestSum) {
        bestSum = s;
        best = i;
      }
    }
    return best;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byHour, startHour]);
  const winFrom = order[bestStart];
  const winTo = (order[bestStart] + 2) % 24;
  const winCount = values[bestStart] + values[bestStart + 1];

  const idx = sel ?? peak;
  const h = order[idx];
  const v = values[idx];
  const share = total > 0 ? Math.round((v / total) * 100) : 0;
  const readout = `${hourLabel(h)} – ${hourLabel((h + 1) % 24)} : ${cigarettes(v)}${total > 0 ? ` (${share} %)` : ""}`;

  const desc = `Cigarettes par heure de la journée. Tu fumes surtout entre ${winFrom} h et ${winTo} h (${cigarettes(winCount)} sur ${fmtAuto(total)}).`;
  const labelHours = [6, 12, 18, 0];

  return (
    <div>
      <p className="mb-2 text-sm font-bold text-lav-text">
        Tu fumes surtout entre {hourLabel(winFrom)} et {hourLabel(winTo)} ({cigarettes(winCount)} sur {fmtAuto(total)}).
      </p>
      <Readout>{readout}</Readout>
      <svg viewBox={`0 0 ${W} ${BOX.h}`} className="block w-full select-none" role="group" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>Heures où tu fumes</title>
        <desc id={`${uid}d`}>{desc}</desc>
        <YGrid box={BOX} ticks={ticks} max={max} />
        {values.map((val, i) => {
          const bh = (val / max) * ph;
          const x = BOX.l + i * slot + 1.5;
          const inten = 0.35 + 0.65 * (val / maxV);
          return (
            <g key={i}>
              <rect x={x} y={BOX.t + ph - Math.max(bh, val > 0 ? 3 : 1.5)} width={bw} height={Math.max(bh, val > 0 ? 3 : 1.5)} rx={3} className={val === 0 ? "fill-mist" : i === peak ? "fill-lav-d" : "fill-lav"} opacity={val === 0 ? 1 : i === peak ? 1 : inten} />
              {i === idx ? <rect x={x - 1.5} y={BOX.t - 2} width={bw + 3} height={ph + 2} rx={5} fill="none" className="stroke-ink" strokeWidth={2} aria-hidden="true" /> : null}
            </g>
          );
        })}
        <g aria-hidden="true">
          {labelHours.map((lh) => {
            const i = order.indexOf(lh);
            const cx = BOX.l + i * slot + slot / 2;
            return (
              <text key={lh} x={cx} y={BOX.h - 7} textAnchor="middle" className="fill-ink-2 text-[11px] font-bold">
                {fmt0(lh)} h
              </text>
            );
          })}
        </g>
        <Scrub box={BOX} count={24} mode="band" onIndex={setSel} current={idx} label={readout} />
      </svg>
      <p className="mt-1 text-xs font-bold text-ink-2">Heures de la journée logique : elle commence à {hourLabel(startHour)} et finit à {hourLabel(startHour)}, donc la nuit est à droite. Touche une barre pour la lire.</p>
      <DataTable caption="Cigarettes par heure" head={["Heure", "Cigarettes"]} rows={order.map((hh, i) => [`${hourLabel(hh)} – ${hourLabel((hh + 1) % 24)}`, fmtAuto(values[i])])} />
    </div>
  );
}
