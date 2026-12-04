import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export interface SpeechBubbleProps extends HTMLAttributes<HTMLDivElement> {
  /** Côté de la queue : "bottom" (Souffle en dessous), "top" (au-dessus), "left", "right" ou "none". */
  tail?: "bottom" | "top" | "left" | "right" | "none";
  /** Position de la queue le long du bord : "start" | "center" | "end". */
  tailAlign?: "start" | "center" | "end";
  /** white : bulle claire · lavender : bulle d'encouragement après un écart (jamais rouge). */
  tone?: "white" | "lavender";
  /** Annonce le texte aux lecteurs d'écran quand il change (role="status"). */
  live?: boolean;
  /** Petite animation d'apparition à ressort. Défaut true. */
  pop?: boolean;
  children?: ReactNode;
}

const TAIL_POS = {
  bottom: "left-1/2 -bottom-[7px] -translate-x-1/2",
  top: "left-1/2 -top-[7px] -translate-x-1/2",
  left: "top-1/2 -left-[7px] -translate-y-1/2",
  right: "top-1/2 -right-[7px] -translate-y-1/2",
} as const;
const ALIGN_H = { start: "left-8 -translate-x-0", center: "left-1/2 -translate-x-1/2", end: "left-auto right-8 translate-x-0" } as const;

/** Bulle de parole de Souffle (messages d'accueil, encouragements) : queue orientable, ton blanc ou lavande. */
export function SpeechBubble({ tail = "bottom", tailAlign = "center", tone = "white", live = false, pop = true, className, children, ...rest }: SpeechBubbleProps) {
  const color = tone === "white" ? "bg-surface" : "bg-lav-soft";
  const horizontal = tail === "bottom" || tail === "top";
  return (
    <div
      role={live ? "status" : undefined}
      className={cn(
        "relative rounded-[22px] px-4 py-3 text-center font-body text-[0.95rem] font-bold leading-snug text-ink shadow-card",
        color,
        pop && "bubble-pop",
        className,
      )}
      {...rest}
    >
      {children}
      {tail !== "none" ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute h-3.5 w-3.5 rotate-45 rounded-[4px]",
            color,
            TAIL_POS[tail],
            horizontal && ALIGN_H[tailAlign],
          )}
        />
      ) : null}
    </div>
  );
}
