import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export type PillTone = "neutral" | "mint" | "sun" | "lavender" | "ink" | "glass";

export interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: PillTone;
  /** Icône avant le texte (lucide, 16 px). */
  icon?: ReactNode;
  children?: ReactNode;
}

const TONES: Record<PillTone, string> = {
  neutral: "bg-mist text-ink",
  mint: "bg-mint-soft text-mint-text",
  sun: "bg-sun-soft text-sun-text",
  lavender: "bg-lav-soft text-lav-text",
  ink: "bg-ink text-surface",
  glass: "bg-white/85 text-[#1B2B4B]", // sur le ciel : reste clair même en mode nuit (comme dans la planche)
};

/** Pastille d'information en gélule (série, compteur, statut). Non interactive. */
export function Pill({ tone = "neutral", icon, className, children, ...rest }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-sm font-semibold leading-5",
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {icon ? <span className="inline-flex h-4 w-4 items-center justify-center [&>svg]:h-4 [&>svg]:w-4" aria-hidden="true">{icon}</span> : null}
      {children}
    </span>
  );
}
