import { formatCount, formatGlyph } from "../engine/portion";

/**
 * « 1 cigarette », « 0 cigarette », « 1,5 cigarette », « 2 cigarettes », « 2,5 cigarettes » :
 * en français, le pluriel commence à 2 (0, 1 et 1,5 restent au singulier). Les fractions sont par quarts (0,25 · 0,5 · 0,75).
 */
export function plural(n: number, one: string, many: string): string {
  const text = Number.isInteger(n) ? String(n) : formatCount(Math.abs(n));
  return `${n < 0 && !Number.isInteger(n) ? "-" : ""}${text} ${Math.abs(n) >= 2 ? many : one}`;
}

/** « 1 cigarette », « 1,5 cigarette », « 3 cigarettes ». */
export function cigarettes(n: number): string {
  return plural(n, "cigarette", "cigarettes");
}

/** Nombre compact avec fraction : 6,5 → « 6½ », 2,25 → « 2¼ ». Pour les compteurs, bulles et listes. */
export function glyph(n: number): string {
  return formatGlyph(n);
}
