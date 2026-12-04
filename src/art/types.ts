/** Types partagés du dessin de Souffle et des créatures du Nuagédex. */

/** Humeurs de Souffle (expression, bras et petits extras). */
export const MOODS = ["happy", "cheer", "calm", "comfort", "sleepy"] as const;
export type Mood = (typeof MOODS)[number];

/** Emplacements de tenue. */
export type OutfitSlot = "hat" | "face" | "neck" | "held";

/** Dessin d'une créature : corps de nuage fixe + appendices (format de docs/nuagedex/art/CONTRACT.md). */
export interface Form {
  /** [remplissage, contour] du corps. */
  tint: readonly [string, string];
  /** Couleur des joues (défaut rose). */
  cheek?: string;
  /** Échelle du groupe créature (0.78 / 0.9 / 1 selon le niveau). Absente : 1. */
  scale?: number;
  /** Derrière le corps, non contouré (rayons, halo, arc-en-ciel). */
  back?: string;
  /** Appendices du corps (formes seules, colorées par le rendu). */
  part?: string;
  /** Au-dessus du corps, sous le visage. */
  inner?: string;
  /** Au-dessus de tout sauf du chapeau. */
  top?: string;
}

/** Dessin d'une tenue (couleurs explicites, indépendante de la créature). */
export interface Outfit {
  slot: OutfitSlot;
  back?: string;
  front?: string;
}
