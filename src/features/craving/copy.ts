import { Candy, Footprints, GlassWater } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** Durée indicative d'une envie : on affiche ~5 minutes. */
export const CRAVING_MS = 5 * 60_000;

/** Ce que dit Souffle au fil des minutes (une phrase par minute, tutoiement, jamais de reproche). */
const PHRASES: readonly string[] = [
  "Je suis là. On respire ensemble, rien d'autre à faire.",
  "Une envie, c'est une vague : elle monte, puis elle redescend.",
  "Tu n'as pas à la combattre. Regarde-la passer.",
  "Chaque minute que tu lui donnes compte vraiment.",
  "Tu y es presque. Garde le rythme du cercle.",
  "Tu l'as traversée. Tu peux t'arrêter quand tu veux.",
];

export function phraseAt(elapsedSec: number): string {
  return PHRASES[Math.min(PHRASES.length - 1, Math.max(0, Math.floor(elapsedSec / 60)))];
}

export interface Distraction {
  id: string;
  label: string;
  Icon: LucideIcon;
}

export const DISTRACTIONS: readonly Distraction[] = [
  { id: "water", label: "Boire un verre d'eau", Icon: GlassWater },
  { id: "walk", label: "Marcher 2 minutes", Icon: Footprints },
  { id: "chew", label: "Mâcher quelque chose", Icon: Candy },
];
