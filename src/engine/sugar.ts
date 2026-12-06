/**
 * Module « Sucre » : ce qu'on ajoute de sucre dans la journée, et un repère indicatif calculé à partir du poids.
 *
 * Ce n'est pas un avis médical. Le repère suit les recommandations de l'OMS sur les sucres libres (moins de 10 % de
 * l'énergie, idéalement 5 %) appliquées à une estimation grossière des besoins : poids × 30 kcal par kilo et par jour
 * (adulte, sans activité particulière). Le repère peut être remplacé par une limite donnée par la personne.
 *
 * Les valeurs des aliments proposés sont des ordres de grandeur arrondis, pas une table officielle : la personne peut
 * toujours saisir ses propres grammes.
 *
 * Fonctions pures (aucun React, Dexie ni navigateur). Les données sont stockées par `src/db` et pilotées par le store.
 */
import { addDays, isDayKey } from './days';
import type { DayKey } from './types';

/** Estimation des besoins énergétiques : kcal par kilo et par jour (adulte, sans activité particulière). */
export const SUGAR_KCAL_PER_KG = 30;
/** Un gramme de sucre apporte 4 kcal. */
export const KCAL_PER_G_SUGAR = 4;
/** Part de l'énergie en sucres libres : 5 % (idéal OMS) ou 10 % (maximum OMS). */
export const SUGAR_RATIOS = [5, 10] as const;
export type SugarRatio = (typeof SUGAR_RATIOS)[number];
export const SUGAR_WEIGHT_MIN = 20;
export const SUGAR_WEIGHT_MAX = 300;
/** Limite manuelle et ajout : bornes en grammes. */
export const SUGAR_GRAMS_MIN = 0.5;
export const SUGAR_GRAMS_MAX = 500;
export const SUGAR_LABEL_MAX = 60;
/** À partir de cette part du repère, la journée est signalée comme « proche ». */
export const SUGAR_NEAR_SHARE = 0.8;
/** Nombre de jours affichés dans l'historique court. */
export const SUGAR_WEEK_DAYS = 7;

/** Un ajout de sucre. `grams` est figé à l'ajout : changer une valeur de la liste ne réécrit pas l'historique. */
export interface SugarEntry {
  id: string;
  /** Instant de l'ajout (ms). */
  ts: number;
  /** Jour logique de l'ajout (`YYYY-MM-DD`, même découpe que le reste de l'app). */
  dayKey: DayKey;
  label: string;
  grams: number;
  /** Identifiant de la liste d'aliments proposée, absent pour un ajout libre. */
  presetId?: string;
}

/** Réglages du module : poids, part de l'énergie retenue, limite donnée à la main. */
export interface SugarSettings {
  /** Poids en kilos (null = non renseigné). */
  weightKg: number | null;
  ratio: SugarRatio;
  /** Limite personnelle en grammes : prime sur le repère calculé (null = aucune). */
  manualLimitG: number | null;
}

/** Ce qui se stocke : les ajouts et les réglages. */
export interface Sugar {
  entries: SugarEntry[];
  settings: SugarSettings;
}

/** Aliment de la liste rapide. Grammes = ordre de grandeur pour la portion indiquée dans le libellé. */
export interface SugarPreset {
  id: string;
  label: string;
  grams: number;
}

/** Liste rapide : tap = un ajout. */
export const SUGAR_PRESETS: readonly SugarPreset[] = [
  { id: 'sucre-cafe', label: 'Sucre dans un café (1 c. à café)', grams: 4 },
  { id: 'miel', label: 'Miel (1 c. à café)', grams: 6 },
  { id: 'confiture', label: 'Confiture (1 c. à soupe)', grams: 9 },
  { id: 'pate-tartiner', label: 'Pâte à tartiner (1 c. à café)', grams: 8 },
  { id: 'chocolat', label: 'Chocolat au lait (2 carrés)', grams: 6 },
  { id: 'bonbon', label: 'Bonbon', grams: 4 },
  { id: 'soda', label: 'Soda (canette 33 cl)', grams: 35 },
  { id: 'jus', label: 'Jus de fruits (20 cl)', grams: 18 },
  { id: 'yaourt-fruits', label: 'Yaourt aux fruits (125 g)', grams: 15 },
  { id: 'yaourt-nature', label: 'Yaourt nature (125 g)', grams: 5 },
  { id: 'glace', label: 'Glace (1 boule)', grams: 13 },
  { id: 'gateau', label: 'Part de gâteau', grams: 20 },
  { id: 'biscuits', label: 'Biscuits sucrés (2 pièces)', grams: 6 },
  { id: 'viennoiserie', label: 'Viennoiserie (1 croissant)', grams: 6 },
  { id: 'cereales', label: 'Céréales sucrées (un bol)', grams: 10 },
  { id: 'compote', label: 'Compote (100 g)', grams: 12 },
  { id: 'fruit', label: 'Fruit frais (une pomme ou une banane)', grams: 15 },
];

export const SUGAR_PRESETS_BY_ID: Readonly<Record<string, SugarPreset>> = Object.fromEntries(SUGAR_PRESETS.map((p) => [p.id, p]));

export function defaultSugarSettings(): SugarSettings {
  return { weightKg: null, ratio: 10, manualLimitG: null };
}

export function emptySugar(): Sugar {
  return { entries: [], settings: defaultSugarSettings() };
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Arrondi au demi-gramme (le repère n'a pas besoin de plus de précision). */
const halfGram = (x: number): number => Math.round(x * 2) / 2;
/** Arrondi au dixième (les totaux). */
const tenth = (x: number): number => Math.round(x * 10) / 10;

/** Grammes lisibles en français : « 22,5 g », « 18 g ». */
export function formatGrams(g: number): string {
  return `${tenth(g).toString().replace('.', ',')} g`;
}

/** Repère de la journée : une limite personnelle, sinon le repère calculé à partir du poids, sinon aucun. */
export type SugarLimit = { grams: number; basis: 'manual' | 'weight' } | { grams: null; basis: 'none' };

export function sugarLimit(s: SugarSettings): SugarLimit {
  if (s.manualLimitG !== null) return { grams: s.manualLimitG, basis: 'manual' };
  if (s.weightKg !== null) {
    const grams = halfGram((s.weightKg * SUGAR_KCAL_PER_KG * (s.ratio / 100)) / KCAL_PER_G_SUGAR);
    return { grams, basis: 'weight' };
  }
  return { grams: null, basis: 'none' };
}

/** Repère calculé à partir du poids seul, pour l'explication (même formule que `sugarLimit`). */
export function weightLimitG(weightKg: number, ratio: SugarRatio): number {
  return halfGram((weightKg * SUGAR_KCAL_PER_KG * (ratio / 100)) / KCAL_PER_G_SUGAR);
}

export type SugarStatus = 'none' | 'free' | 'near' | 'over';

/** Situation d'une journée par rapport au repère. Jamais « rouge » : un dépassement est une information. */
export function sugarStatus(total: number, limit: number | null): SugarStatus {
  if (limit === null) return 'none';
  if (total > limit) return 'over';
  if (total >= limit * SUGAR_NEAR_SHARE) return 'near';
  return 'free';
}

/** Total des grammes d'un jour. */
export function sugarTotal(entries: readonly SugarEntry[], dayKey: DayKey): number {
  return tenth(entries.reduce((n, e) => (e.dayKey === dayKey ? n + e.grams : n), 0));
}

export interface SugarDayView {
  dayKey: DayKey;
  total: number;
  limit: number | null;
  basis: SugarLimit['basis'] | 'none';
  status: SugarStatus;
  /** Grammes restants avant le repère (négatif si dépassé, null sans repère). */
  remaining: number | null;
  /** Entrées du jour, les plus récentes d'abord. */
  entries: SugarEntry[];
}

export function sugarDay(s: Sugar, dayKey: DayKey): SugarDayView {
  const limit = sugarLimit(s.settings);
  const total = sugarTotal(s.entries, dayKey);
  const grams = limit.grams;
  return {
    dayKey,
    total,
    limit: grams,
    basis: limit.basis,
    status: sugarStatus(total, grams),
    remaining: grams === null ? null : tenth(grams - total),
    entries: s.entries.filter((e) => e.dayKey === dayKey).sort((a, b) => b.ts - a.ts),
  };
}

/** Les `days` derniers jours, du plus ancien au plus récent, jour `today` inclus. */
export function sugarWeek(s: Sugar, today: DayKey, days = SUGAR_WEEK_DAYS): Array<{ dayKey: DayKey; total: number; status: SugarStatus }> {
  const limit = sugarLimit(s.settings).grams;
  const out: Array<{ dayKey: DayKey; total: number; status: SugarStatus }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const dayKey = addDays(today, -i);
    const total = sugarTotal(s.entries, dayKey);
    out.push({ dayKey, total, status: sugarStatus(total, limit) });
  }
  return out;
}

/** Phrase d'accompagnement pour la journée affichée. Ton doux, jamais de culpabilité. */
export function sugarMessage(v: Pick<SugarDayView, 'total' | 'limit' | 'remaining' | 'status'>): string {
  if (v.limit === null) return 'Renseigne ton poids, ou une limite à toi, pour voir ton repère du jour.';
  if (v.status === 'over') return `Tu as dépassé le repère de ${formatGrams(v.total - v.limit)} aujourd'hui. Ce n'est pas une faute : c'est une information pour la suite.`;
  if (v.total === 0) return "Rien de noté pour aujourd'hui.";
  if (v.status === 'near') return `Tu approches du repère : il te reste ${formatGrams(v.remaining ?? 0)}. Rien d'obligatoire.`;
  return `Il te reste ${formatGrams(v.remaining ?? 0)} aujourd'hui.`;
}

/** Vrai si un poids saisi est acceptable. */
export function isValidWeight(x: unknown): x is number {
  return isNum(x) && x >= SUGAR_WEIGHT_MIN && x <= SUGAR_WEIGHT_MAX;
}

/** Vrai si une quantité de grammes est acceptable (ajout ou limite). */
export function isValidGrams(x: unknown): x is number {
  return isNum(x) && x >= SUGAR_GRAMS_MIN && x <= SUGAR_GRAMS_MAX;
}

/** Message d'erreur affichable si le poids est invalide, sinon null. */
export function weightError(x: number): string | null {
  return isValidWeight(x) ? null : `Poids : entre ${SUGAR_WEIGHT_MIN} et ${SUGAR_WEIGHT_MAX} kg.`;
}

/** Message d'erreur affichable si les grammes sont invalides, sinon null. */
export function gramsError(x: number): string | null {
  return isValidGrams(x) ? null : `Quantité : entre ${formatGrams(SUGAR_GRAMS_MIN)} et ${formatGrams(SUGAR_GRAMS_MAX)}.`;
}

/** Nettoie un libellé (espaces, longueur). Renvoie '' si rien ne reste. */
export function cleanSugarLabel(x: unknown): string {
  return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, SUGAR_LABEL_MAX) : '';
}

/** Vrai si la valeur ressemble à un ajout de sucre valide (import, lecture de la base). */
export function isSugarEntry(x: unknown): x is SugarEntry {
  return (
    isObj(x) &&
    typeof x.id === 'string' &&
    x.id.length > 0 &&
    isNum(x.ts) &&
    isDayKey(x.dayKey) &&
    typeof x.label === 'string' &&
    isValidGrams(x.grams) &&
    (x.presetId === undefined || typeof x.presetId === 'string')
  );
}

/** Réglages nettoyés : valeurs invalides remplacées par le défaut, rien d'inventé. */
export function cleanSugarSettings(x: unknown): SugarSettings {
  const d = defaultSugarSettings();
  if (!isObj(x)) return d;
  return {
    weightKg: isValidWeight(x.weightKg) ? x.weightKg : null,
    ratio: x.ratio === 5 || x.ratio === 10 ? x.ratio : d.ratio,
    manualLimitG: isValidGrams(x.manualLimitG) ? x.manualLimitG : null,
  };
}

/**
 * Lecture défensive : garde les ajouts valides (les autres sont écartés), nettoie les réglages.
 * `dropped` compte les lignes écartées, pour un avertissement doux.
 */
export function sanitizeSugar(x: unknown): { sugar: Sugar; dropped: number } {
  if (!isObj(x)) return { sugar: emptySugar(), dropped: 0 };
  const rows = Array.isArray(x.entries) ? x.entries : [];
  const seen = new Set<string>();
  const unique: SugarEntry[] = [];
  for (const row of rows) {
    if (!isSugarEntry(row) || seen.has(row.id)) continue;
    seen.add(row.id);
    unique.push(row);
  }
  return { sugar: { entries: unique, settings: cleanSugarSettings(x.settings) }, dropped: rows.length - unique.length };
}
