"use client";

import { Check, Gift, Lock, Pause } from "lucide-react";
import { motion } from "motion/react";
import { Souffle } from "@/art";
import type { PathView, TodayView } from "@/store";
import { cn, springBouncy } from "@/ui";
import { frDate } from "@/features/dex/format";

const ROW = 112;
const XS = [50, 74, 50, 26, 50, 74, 50, 26, 50, 74];
/** Jours sans cigarette qui ouvrent chaque étape de l'arrêt total (1 + floor(7 × jours / 30)). */
export const STOP_DAYS = [0, 5, 9, 13, 18, 22, 26, 30];

interface Props {
  path: PathView;
  look: TodayView["look"];
  mood: TodayView["mood"];
  /** Récompense finale (silhouette ou créature gagnée). */
  reward: { id: string; owned: boolean } | null;
}

/** Espace gagné au-dessus du palier courant pour que Souffle s'y pose sans masquer l'étiquette du palier d'avant. */
const GAP = 60;

function curve(count: number, y: (i: number) => number): string {
  let d = `M ${XS[0]} ${y(0)}`;
  for (let i = 1; i < count; i++) {
    const k = ROW * 0.55;
    d += ` C ${XS[i - 1]} ${y(i - 1) + k}, ${XS[i]} ${y(i) - k}, ${XS[i]} ${y(i)}`;
  }
  return d;
}

/** Le chemin sinueux : les paliers du plan (8 ou 9) puis le coffre final. Nœuds terminés, palier courant avec Souffle, paliers à venir verrouillés. */
export function PathMap({ path, look, mood, reward }: Props) {
  const stop = path.mode === "stop";
  const total = path.steps.length + 1;
  const cur = Math.max(0, path.steps.findIndex((s) => s.status === "current"));
  const y = (i: number) => i * ROW + ROW / 2 + (i >= cur ? GAP : 0);
  const height = total * ROW + GAP;
  const allDone = path.goal.reachedOn !== null;

  return (
    <div className="relative" style={{ height }}>
      <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={curve(total, y)} fill="none" stroke="rgb(var(--surface))" strokeOpacity="0.85" strokeWidth="16" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d={curve(total, y)} fill="none" stroke="rgb(var(--mist))" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 14" vectorEffect="non-scaling-stroke" />
        {cur > 0 || allDone ? (
          <path
            d={curve(allDone ? total : cur + 1, y)}
            fill="none"
            stroke="rgb(var(--mint))"
            strokeWidth="8"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>

      <ol className="absolute inset-0 m-0 list-none p-0">
        {path.steps.map((s, i) => {
          const x = XS[i];
          const left = x < 50 || (x === 50 && i % 4 === 0);
          const done = s.status === "done";
          const current = s.status === "current";
          const budgetText = stop ? (s.n === 1 ? `Jour J : ${path.stop ? frDate(path.stop.stopDay) : ""}` : `${STOP_DAYS[i]} jours sans cigarette`) : `${s.budget} par jour`;
          const aria = `Palier ${s.n}, ${budgetText}, ${done ? "terminé" : current ? (path.held ? "en pause" : "en cours") : "à venir"}`;
          return (
            <motion.li
              key={s.n}
              aria-label={aria}
              aria-current={current ? "step" : undefined}
              id={current ? "palier-courant" : undefined}
              initial={{ opacity: 0, scale: 0.7 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "0px 0px -8% 0px" }}
              transition={{ ...springBouncy, delay: 0.04 }}
              className="absolute"
              style={{ left: `${x}%`, top: y(i), width: 0, height: 0 }}
            >
              {/* nœud centré sur (x, y) */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-display font-bold",
                  done && "h-14 w-14 bg-mint text-mint-ink shadow-edge-mint",
                  current && "h-[70px] w-[70px] bg-sun text-xl text-sun-ink shadow-edge-sun",
                  s.status === "upcoming" && "h-14 w-14 bg-mist text-ink-2 shadow-edge-mist",
                )}
              >
                {done ? <Check size={26} strokeWidth={3.5} /> : current ? (path.held ? <Pause size={26} strokeWidth={3} /> : stop && s.n === 1 ? "J" : s.budget) : <Lock size={20} />}
                {current ? <span className="absolute inset-[-7px] animate-pulse rounded-full border-4 border-sun/50" /> : null}
              </span>

              {current ? (
                <span className="absolute block w-[76px] -translate-x-1/2" style={{ top: -112 }}>
                  <Souffle
                    form={look.form.creatureId}
                    hat={look.hat}
                    face={look.face}
                    neck={look.neck}
                    held={look.held}
                    mood={mood}
                    size={76}
                    label="Souffle, sur ton palier"
                  />
                </span>
              ) : null}

              {/* étiquette du côté libre */}
              <span
                aria-hidden="true"
                className={cn("absolute top-0 flex w-[44vw] max-w-[190px] -translate-y-1/2 flex-col", left ? "items-start text-left" : "items-end text-right")}
                style={left ? { left: current ? 50 : 42 } : { right: current ? 50 : 42 }}
              >
                <span className={cn("rounded-2xl bg-surface/90 px-2.5 py-1 shadow-card", !done && !current && "opacity-80")}>
                  <span className="block font-display text-sm font-bold leading-tight text-ink">Palier {s.n}</span>
                  <span className={cn("block text-xs font-bold leading-tight", current ? "text-sun-text" : "text-ink-2")}>
                    {current && path.held ? "En pause" : budgetText}
                  </span>
                </span>
              </span>
            </motion.li>
          );
        })}

        {/* coffre final */}
        <motion.li
          aria-label={allDone ? "Objectif final atteint" : "Objectif final : une créature légendaire t'attend"}
          initial={{ opacity: 0, scale: 0.7 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "0px 0px -8% 0px" }}
          transition={springBouncy}
          className="absolute"
          style={{ left: `${XS[path.steps.length]}%`, top: y(path.steps.length), width: 0, height: 0 }}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute flex h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[22px]",
              allDone ? "bg-sun text-sun-ink shadow-edge-sun" : "bg-lav-soft text-lav-text shadow-edge-lav",
            )}
          >
            {reward ? (
              <Souffle form={reward.id} locked={!reward.owned} size={58} animated={false} label={false} />
            ) : (
              <Gift size={32} />
            )}
          </span>
          <span aria-hidden="true" className="absolute top-0 flex w-[44vw] max-w-[190px] -translate-y-1/2 flex-col items-start text-left" style={{ left: 50 }}>
            <span className="rounded-2xl bg-surface/90 px-2.5 py-1 shadow-card">
              <span className="block font-display text-sm font-bold leading-tight text-ink">Objectif final</span>
              <span className="block text-xs font-bold leading-tight text-ink-2">{allDone ? "Atteint !" : "Une créature légendaire"}</span>
            </span>
          </span>
        </motion.li>
      </ol>
    </div>
  );
}
