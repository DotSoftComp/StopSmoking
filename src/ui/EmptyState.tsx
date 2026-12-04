import type { ReactNode } from "react";
import { Souffle } from "@/art";
import type { Mood } from "@/art";
import { cn } from "./cn";

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  /** Illustration. Défaut : Souffle serein. `null` : aucune. */
  art?: ReactNode;
  /** Humeur du Souffle par défaut. */
  mood?: Mood;
  /** Action (Button3D) sous le texte. */
  action?: ReactNode;
  className?: string;
}

/** État vide chaleureux : Souffle, un titre, une phrase et une action facultative. */
export function EmptyState({ title, description, art, mood = "calm", action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-6 py-8 text-center", className)}>
      {art === undefined ? <Souffle mood={mood} size={140} label={false} /> : art}
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      {description ? <p className="max-w-xs text-base opacity-80">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
