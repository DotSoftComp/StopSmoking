"use client";

import { motion } from "motion/react";
import { cn, haptics, springSnappy } from "@/ui";

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (v: T) => void;
}

/** Sélecteur segmenté (période) : groupe de boutons radio, cibles ≥ 44 px, indicateur à ressort. */
export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-2xl bg-mist p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              if (!on) haptics.select();
              onChange(o.value);
            }}
            className={cn(
              "tap-none relative flex-1 rounded-xl px-3 font-display text-base font-semibold transition-colors",
              "min-h-[44px]",
              on ? "text-ink" : "text-ink-2",
            )}
          >
            {on ? <motion.span layoutId="seg-pill" transition={springSnappy} className="absolute inset-0 rounded-xl bg-surface shadow-card" aria-hidden="true" /> : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
