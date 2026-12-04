import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /** "line" (texte), "block" (carte), "circle" (avatar, Souffle). */
  shape?: "line" | "block" | "circle";
}

const SHAPE = { line: "h-4 w-full rounded-full", block: "h-24 w-full rounded-card", circle: "h-16 w-16 rounded-full" } as const;

/** Emplacement grisé qui scintille pendant un chargement (décoratif : aria-hidden). */
export function Skeleton({ shape = "line", className, ...rest }: SkeletonProps) {
  return <div aria-hidden="true" className={cn("skeleton", SHAPE[shape], className)} {...rest} />;
}
