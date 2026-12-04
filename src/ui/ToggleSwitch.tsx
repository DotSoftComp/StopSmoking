"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { haptics } from "./haptics";

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  /** Phrase d'aide sous le libellé. */
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** Interrupteur (role="switch") avec libellé et aide, ligne entière tactile (≥ 56 px). */
export function ToggleSwitch({ checked, onChange, label, description, disabled, className }: ToggleSwitchProps) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-l`}
      aria-describedby={description ? `${id}-d` : undefined}
      disabled={disabled}
      onClick={() => {
        haptics.select();
        onChange(!checked);
      }}
      className={cn("tap-none flex min-h-[56px] w-full items-center gap-3 rounded-2xl px-1 py-2 text-left disabled:opacity-50", className)}
    >
      <span className="min-w-0 flex-1">
        <span id={`${id}-l`} className="block font-display text-base font-semibold leading-snug">
          {label}
        </span>
        {description ? (
          <span id={`${id}-d`} className="block text-sm leading-snug text-ink-2">
            {description}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border-2 transition-colors duration-200",
          checked ? "border-mint-d bg-mint" : "border-line bg-mist",
        )}
      >
        <span
          className={cn(
            "absolute h-6 w-6 rounded-full bg-white shadow-[0_2px_4px_rgb(var(--shadow)/0.3)] transition-transform duration-300 ease-spring",
            checked ? "translate-x-[22px]" : "translate-x-[2px]",
          )}
        />
      </span>
    </button>
  );
}
