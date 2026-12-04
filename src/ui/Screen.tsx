import type { ReactNode } from "react";
import { cn } from "./cn";

export interface ScreenProps {
  /** Grand titre de l'écran (h1). */
  title?: string;
  /** Petit texte au-dessus du titre. */
  eyebrow?: string;
  /** Contenu à droite du titre (bouton, chip…). */
  right?: ReactNode;
  /** sky : le contenu repose sur le ciel · paper : fond opaque clair pour les écrans denses (journal, stats). */
  tone?: "sky" | "paper";
  className?: string;
  children?: ReactNode;
}

/** Conteneur d'écran : marges, zone de sécurité du haut, titre h1, défilement géré par le layout. À utiliser par chaque écran. */
export function Screen({ title, eyebrow, right, tone = "sky", className, children }: ScreenProps) {
  return (
    <div
      className={cn(
        "mx-auto min-h-full w-full max-w-lg px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))]",
        tone === "paper" && "bg-surface-2 text-ink",
        className,
      )}
    >
      {title || right ? (
        <header className="mb-4 flex min-h-[44px] items-end justify-between gap-3">
          <div className="min-w-0">
            {eyebrow ? (
              <p className={cn("text-xs font-extrabold uppercase tracking-widest", tone === "paper" ? "text-mint-text" : "text-onsky-2")}>
                {eyebrow}
              </p>
            ) : null}
            {title ? <h1 className="font-display text-3xl font-bold leading-tight">{title}</h1> : null}
          </div>
          {right}
        </header>
      ) : null}
      {children}
    </div>
  );
}
