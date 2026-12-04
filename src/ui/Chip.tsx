"use client";

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { CATALOG } from "@/data";
import { cn } from "./cn";
import { haptics } from "./haptics";

export type Rarity = "commun" | "rare" | "epique" | "legendaire";

/** Couleurs et libellés des raretés (copie de catalog.json, qui reste la source de vérité des ids). */
export const RARITIES: Record<Rarity, { label: string; color: string }> = {
  commun: { label: "Commun", color: "#2EC4A6" },
  rare: { label: "Rare", color: "#4DA3FF" },
  epique: { label: "Épique", color: "#8E7CFF" },
  legendaire: { label: "Légendaire", color: "#FFC53D" },
};

/** Couleurs des types du Nuagédex, indexées par libellé : lues dans le catalogue (source de vérité), donc toujours à jour. */
export const TYPE_COLORS: Record<string, string> = Object.fromEntries(CATALOG.types.map((t) => [t.label, t.color]));

const BASE =
  "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-ink-2";

function Dot({ color }: { color: string }) {
  return <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />;
}

export interface RarityChipProps extends HTMLAttributes<HTMLSpanElement> {
  rarity: Rarity;
}
/** Étiquette de rareté (point coloré + libellé), pour fiches et grilles du Nuagédex. */
export function RarityChip({ rarity, className, ...rest }: RarityChipProps) {
  const r = RARITIES[rarity] ?? RARITIES.commun;
  return (
    <span className={cn(BASE, className)} {...rest}>
      <Dot color={r.color} />
      {r.label}
    </span>
  );
}

export interface TypeChipProps extends HTMLAttributes<HTMLSpanElement> {
  /** Libellé du type tel qu'au catalogue : « Air », « Brume », « Étoile »… */
  type: string;
}
/** Étiquette de type de créature (point coloré + libellé). */
export function TypeChip({ type, className, ...rest }: TypeChipProps) {
  return (
    <span className={cn(BASE, className)} {...rest}>
      <Dot color={TYPE_COLORS[type] ?? "#B8C4DA"} />
      {type}
    </span>
  );
}

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** État sélectionné (filtre actif, choix courant) : exposé en aria-pressed. */
  selected?: boolean;
  /** Pastille de couleur ou icône avant le libellé. */
  leading?: ReactNode;
  children?: ReactNode;
}
/** Puce sélectionnable (filtre, choix d'une option), cible tactile ≥ 44 px. */
export function Chip({ selected = false, leading, className, children, onClick, type = "button", ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      onClick={(e) => {
        haptics.select();
        onClick?.(e);
      }}
      className={cn(
        "tap-none inline-flex min-h-tap items-center gap-2 rounded-2xl border-2 px-3.5 font-body text-sm font-extrabold transition-colors duration-150",
        selected
          ? "border-mint-d bg-mint-soft text-ink"
          : "border-line bg-surface text-ink hover:border-mint/60",
        className,
      )}
      {...rest}
    >
      {leading}
      {children}
    </button>
  );
}
