"use client";

import { motion } from "motion/react";
import type { TodayView } from "@/store";
import { clockOf } from "@/store";
import { cigarettes, cn, springBouncy } from "@/ui";

/** Position en % le long de la frise (jamais collée aux bords : les repères restent entiers). */
const pct = (x: number) => `${Math.min(100, Math.max(0, x * 100))}%`;

/**
 * Frise de la journée : du réveil à la fin de journée. Cigarettes posées (points), créneaux du timer (graduations),
 * prochaine fenêtre (anneau menthe), repère « maintenant ». Un repère visuel, jamais une interdiction.
 */
export function Frise({ today, tz }: { today: TodayView; tz?: string }) {
  const { frise, timer } = today;
  const open = timer.status === "open";
  const nextLabel = frise.nextWindow ? clockOf(frise.nextWindow.at, tz) : null;
  const nowX = frise.nowX;
  const description = [
    `Frise de ta journée, de ${clockOf(frise.startTs, tz)} à ${clockOf(frise.endTs, tz)}.`,
    `${cigarettes(today.count)} posée${today.count >= 2 ? "s" : ""}.`,
    nextLabel ? (open ? `Fenêtre ouverte depuis ${nextLabel}.` : `Prochaine fenêtre à ${nextLabel}.`) : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div role="img" aria-label={description} className="relative">
      <div className="relative mx-5 h-[76px]">
        {/* piste */}
        <div className="absolute inset-x-0 top-[38px] h-3.5 -translate-y-1/2 overflow-hidden rounded-full bg-ink/12 shadow-[inset_0_2px_0_rgb(var(--ink)/0.10)]">
          <motion.div
            className="h-full rounded-full bg-mint/70"
            initial={{ width: 0 }}
            animate={{ width: pct(nowX) }}
            transition={{ type: "spring", stiffness: 90, damping: 18 }}
          />
        </div>

        {/* créneaux du timer */}
        {frise.slots.map((s) => (
          <span
            key={s.at}
            aria-hidden="true"
            className="absolute top-[38px] h-5 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/25"
            style={{ left: pct(s.x) }}
          />
        ))}

        {/* prochaine fenêtre */}
        {frise.nextWindow ? (
          <div className="absolute top-[38px] -translate-x-1/2 -translate-y-1/2" style={{ left: pct(frise.nextWindow.x) }}>
            <span
              aria-hidden="true"
              className={cn(
                "block h-[22px] w-[22px] rounded-full border-[3.5px] border-mint-d bg-surface",
                open && "animate-pulse",
              )}
            />
            <span aria-hidden="true" className="absolute left-1/2 top-[26px] -translate-x-1/2 font-display text-xs font-bold tabular-nums text-onsky">
              {nextLabel}
            </span>
          </div>
        ) : null}

        {/* cigarettes posées */}
        {frise.smokes.map((s) => (
          <motion.span
            key={s.id}
            aria-hidden="true"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={springBouncy}
            className={cn("absolute top-[38px] h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface shadow-card", s.portion === 1 ? "bg-ink" : "bg-surface")}
            // Une portion entamée se lit comme un camembert : ¼, ½ ou ¾ de la pastille est plein.
            style={{ left: pct(s.x), ...(s.portion === 1 ? {} : { backgroundImage: `conic-gradient(rgb(var(--ink)) 0 ${s.portion * 360}deg, transparent ${s.portion * 360}deg 360deg)` }) }}
          />
        ))}

        {/* maintenant */}
        <div className="absolute top-0 -translate-x-1/2" style={{ left: pct(nowX) }} aria-hidden="true">
          <motion.div layout transition={{ type: "spring", stiffness: 90, damping: 18 }} className="flex flex-col items-center">
            <span
              className="whitespace-nowrap rounded-full bg-lav px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-lav-ink"
              style={{ transform: `translateX(${nowX < 0.12 ? 30 : nowX > 0.88 ? -30 : 0}%)` }}
            >
              maintenant
            </span>
            <span className="h-[18px] w-[3px] rounded-full bg-lav" />
          </motion.div>
        </div>
      </div>

      <div aria-hidden="true" className="mx-1 mt-0.5 flex items-center justify-between text-xs font-extrabold text-onsky-2">
        <span>{clockOf(frise.startTs, tz)} · réveil</span>
        <span>fin de journée · {clockOf(frise.endTs, tz)}</span>
      </div>
    </div>
  );
}
