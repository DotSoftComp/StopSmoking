"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { cn } from "./cn";

export interface CounterProps {
  value: number;
  /** Décimales affichées (défaut 0). */
  decimals?: number;
  prefix?: string;
  /** Suffixe (« € », « h »…), collé au nombre. */
  suffix?: string;
  /** Durée approximative de la montée en secondes (défaut 0.9). */
  duration?: number;
  /** Mise en forme libre (ex. fractions « 6½ »), à la place du format numérique. `decimals` est alors ignoré. */
  format?: (v: number) => string;
  className?: string;
}

const nf = (decimals: number) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Nombre animé (monte vers sa nouvelle valeur avec un ressort) ; la valeur finale est lue telle quelle par les lecteurs d'écran. */
export function Counter({ value, decimals = 0, prefix = "", suffix = "", duration = 0.9, format, className }: CounterProps) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const fmt = format ? { format } : nf(decimals);
  const text = useTransform(mv, (v) => `${prefix}${fmt.format(v)}${suffix}`);
  const first = useRef(true);

  useEffect(() => {
    if (first.current || reduce) {
      first.current = false;
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { type: "spring", duration, bounce: 0.25 });
    return () => controls.stop();
  }, [value, reduce, duration, mv]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span className="sr-only">{`${prefix}${fmt.format(value)}${suffix}`}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </span>
  );
}
