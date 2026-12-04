import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export type CardTone = "solid" | "glass" | "mist" | "mint" | "lavender" | "sun";
export type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** solid : carte blanche (nuit : bleu nuit) · glass : translucide sur le ciel · mist : calme · mint/lavender/sun : teintée. */
  tone?: CardTone;
  padding?: CardPadding;
  /** Élément rendu (défaut div ; "section", "article", "li"…). */
  as?: ElementType;
  /** Effet d'appui (cartes cliquables). */
  interactive?: boolean;
  children?: ReactNode;
}

const TONES: Record<CardTone, string> = {
  solid: "bg-surface shadow-card",
  glass: "bg-surface/80 backdrop-blur-md shadow-card",
  mist: "bg-mist/70",
  mint: "bg-mint-soft",
  lavender: "bg-lav-soft",
  sun: "bg-sun-soft",
};
const PADDING: Record<CardPadding, string> = { none: "", sm: "p-3", md: "p-4", lg: "p-5" };

/** Carte arrondie (24 px) : conteneur de base des écrans, 6 teintes, 4 marges internes. */
export function Card({ tone = "solid", padding = "md", as, interactive = false, className, children, ...rest }: CardProps) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag
      className={cn(
        "rounded-card text-ink",
        TONES[tone],
        PADDING[padding],
        interactive &&
          "tap-none cursor-pointer transition-transform duration-200 ease-spring active:scale-[0.98] focus-visible:outline-focus",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
