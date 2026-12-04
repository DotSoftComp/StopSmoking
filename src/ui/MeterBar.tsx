"use client";

import { motion } from "motion/react";
import { cn } from "./cn";
import { springSoft } from "./motion";

export interface MeterBarProps {
  /** Avancement de 0 à 1. */
  value: number;
  tone?: "mint" | "sun" | "lav";
  /** Hauteur de la barre en px (défaut 10). */
  height?: number;
  /** Nom accessible (« 12 sur 30 jours suivis »). Sans nom, la barre est décorative. */
  label?: string;
  className?: string;
}

const FILL = { mint: "bg-mint", sun: "bg-sun", lav: "bg-lav" } as const;

/** Barre de progression arrondie, remplissage à ressort. Jamais de rouge. */
export function MeterBar({ value, tone = "mint", height = 10, label, className }: MeterBarProps) {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <div
      className={cn("w-full overflow-hidden rounded-full bg-mist", className)}
      style={{ height }}
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? Math.round(v * 100) : undefined}
      aria-hidden={label ? undefined : true}
    >
      <motion.div
        className={cn("h-full rounded-full", FILL[tone])}
        initial={false}
        animate={{ width: `${v * 100}%` }}
        transition={springSoft}
        style={{ minWidth: v > 0 ? height : 0 }}
      />
    </div>
  );
}
