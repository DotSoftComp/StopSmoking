"use client";

import { motion } from "motion/react";
import { springSoft } from "@/ui";

/** Anneau d'avancement de l'échelle : situations apprivoisées sur situations choisies. Lavande et menthe, jamais de rouge. */
export function ProgressRing({ acquired, total, size = 92 }: { acquired: number; total: number; size?: number }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? Math.min(1, acquired / total) : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={total > 0 ? `${acquired} situations apprivoisées sur ${total}` : "Échelle vide"}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" className="stroke-mist" strokeWidth="10" strokeDasharray={total === 0 ? "3 8" : undefined} strokeLinecap="round" />
        {total > 0 ? (
          <motion.circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            className="stroke-lav"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={false}
            animate={{ strokeDashoffset: c * (1 - ratio) }}
            transition={springSoft}
          />
        ) : null}
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center font-display leading-none">
        <span className="text-2xl font-bold tabular-nums text-lav-text">{total > 0 ? `${acquired}/${total}` : "·"}</span>
      </span>
    </div>
  );
}
