/**
 * Portions de cigarette. Une cigarette vaut 1 par défaut ; on peut noter ¼, ½ ou ¾.
 * Tous les totaux se font en quarts entiers : 0,5 + 1 + 1 = 2,5 sans erreur d'arrondi.
 * (Les multiples de 0,25 sont exacts en virgule flottante, mais on passe par des entiers pour rester sûr
 * même si une valeur vient d'un calcul ou d'un fichier importé.)
 */
import type { Portion } from './types';

/** Les portions proposées, de la plus petite à la cigarette entière. */
export const PORTIONS: readonly Portion[] = [0.25, 0.5, 0.75, 1];

/** Quarts d'unité d'un nombre de cigarettes (arrondi au quart le plus proche). */
export function toQuarters(n: number): number {
  return Math.round(n * 4);
}

/** Quarts d'unité vers un nombre de cigarettes (2,25 pour 9). */
export function fromQuarters(q: number): number {
  return q / 4;
}

/** Arrondit au quart le plus proche (stabilise une valeur calculée). */
export function snapQuarter(n: number): number {
  return fromQuarters(toQuarters(n));
}

/** Vrai si la valeur est une portion valide (0,25 / 0,5 / 0,75 / 1). */
export function isPortion(x: unknown): x is Portion {
  return x === 0.25 || x === 0.5 || x === 0.75 || x === 1;
}

/** Portion d'une cigarette : valeur manquante ou invalide = 1 (cigarette entière). */
export function portionOf(s: { portion?: unknown }): Portion {
  return isPortion(s.portion) ? s.portion : 1;
}

/** Quarts d'une cigarette (1 à 4). */
export function quartersOf(s: { portion?: unknown }): number {
  return toQuarters(portionOf(s));
}

/** Somme des portions : le « nombre de cigarettes » d'un jour (0,5 + 1 + 1 = 2,5). */
export function sumPortions(smokes: ReadonlyArray<{ portion?: unknown }>): number {
  let q = 0;
  for (const s of smokes) q += quartersOf(s);
  return fromQuarters(q);
}

const GLYPH: Record<number, string> = { 1: '¼', 2: '½', 3: '¾' };

/**
 * Format compact avec fraction : 6,5 → « 6½ », 2,25 → « 2¼ », 0,5 → « ½ », 3 → « 3 ».
 * Pour les compteurs, listes et bulles. Pour les phrases, voir `formatCount`.
 */
export function formatGlyph(n: number): string {
  const q = Math.max(0, toQuarters(n));
  const whole = Math.floor(q / 4);
  const frac = q % 4;
  if (frac === 0) return String(whole);
  return whole === 0 ? GLYPH[frac] : `${whole}${GLYPH[frac]}`;
}

/** Format décimal français : 1,5 → « 1,5 », 2,25 → « 2,25 », 3 → « 3 ». Pour les phrases. */
export function formatCount(n: number): string {
  const q = Math.max(0, toQuarters(n));
  const whole = Math.floor(q / 4);
  const frac = q % 4;
  return frac === 0 ? String(whole) : `${whole},${frac === 2 ? '5' : frac === 1 ? '25' : '75'}`;
}

/**
 * « 1 cigarette », « 1,5 cigarette », « 2 cigarettes », « 2,5 cigarettes » :
 * en français, le pluriel commence à 2 (0, 1 et 1,5 restent au singulier).
 */
export function formatCigarettes(n: number): string {
  return `${formatCount(n)} ${n >= 2 ? 'cigarettes' : 'cigarette'}`;
}

/** Libellé d'une portion : « ¼ », « ½ », « ¾ », « entière ». */
export function portionLabel(p: Portion): string {
  return p === 1 ? 'entière' : GLYPH[toQuarters(p)];
}

/** Libellé parlé d'une portion : « un quart », « une moitié », « trois quarts », « entière ». */
export function portionSpoken(p: Portion): string {
  return p === 0.25 ? 'un quart' : p === 0.5 ? 'une moitié' : p === 0.75 ? 'trois quarts' : 'entière';
}
