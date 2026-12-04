/**
 * Contexte d'une cigarette ou d'une envie : émotion, lieu, compagnie, intensité, réflexe, note.
 * Tout est facultatif. Ce module porte les listes proposées, les libellés, la validation (import de
 * sauvegarde, lecture de la base) et la fusion d'un patch partiel. Fonctions pures.
 */
import type { Company, CravingIntensity, Emotion, Place, SmokeContext } from './types';

export interface Option<T extends string = string> {
  id: T;
  label: string;
}

export const EMOTIONS: ReadonlyArray<Option<Emotion>> = [
  { id: 'stress', label: 'Stress' },
  { id: 'anxiete', label: 'Anxiété' },
  { id: 'ennui', label: 'Ennui' },
  { id: 'tristesse', label: 'Tristesse' },
  { id: 'colere', label: 'Colère' },
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'joie', label: 'Joie' },
  { id: 'calme', label: 'Calme' },
  { id: 'rien', label: 'Rien de particulier' },
];

export const PLACES: ReadonlyArray<Option<Place>> = [
  { id: 'maison', label: 'Chez moi' },
  { id: 'dehors', label: 'Dehors' },
  { id: 'travail', label: 'Travail' },
  { id: 'voiture', label: 'Voiture' },
  { id: 'chez_quelquun', label: "Chez quelqu'un" },
  { id: 'sortie', label: 'En sortie' },
];

export const COMPANIES: ReadonlyArray<Option<Company>> = [
  { id: 'seule', label: 'Seule' },
  { id: 'accompagnee', label: "Avec quelqu'un" },
];

export const INTENSITIES: readonly CravingIntensity[] = [1, 2, 3, 4, 5];

/** Ce qui peut occuper une envie (ids de `DISTRACTIONS` de l'écran d'envie, plus la respiration guidée). */
export const ACTIVITIES: ReadonlyArray<Option> = [
  { id: 'water', label: 'Un verre d\'eau' },
  { id: 'walk', label: 'Marcher' },
  { id: 'chew', label: 'Mâcher quelque chose' },
  { id: 'breath', label: 'Respirer' },
];

export const NOTE_MAX = 140;

const ids = <T extends string>(l: ReadonlyArray<Option<T>>): readonly string[] => l.map((o) => o.id);
const EMOTION_IDS = ids(EMOTIONS);
const PLACE_IDS = ids(PLACES);
const COMPANY_IDS = ids(COMPANIES);

export const isEmotion = (x: unknown): x is Emotion => typeof x === 'string' && EMOTION_IDS.includes(x);
export const isPlace = (x: unknown): x is Place => typeof x === 'string' && PLACE_IDS.includes(x);
export const isCompany = (x: unknown): x is Company => typeof x === 'string' && COMPANY_IDS.includes(x);
export const isIntensity = (x: unknown): x is CravingIntensity => x === 1 || x === 2 || x === 3 || x === 4 || x === 5;

/** Libellé d'une option (l'identifiant lui-même si inconnu, pour ne jamais rien perdre). */
export function labelOf(list: ReadonlyArray<Option>, id: string | undefined): string | null {
  if (!id) return null;
  return list.find((o) => o.id === id)?.label ?? id;
}

/** Contexte vide ? (aucun champ renseigné) */
export function isEmptyContext(c: SmokeContext | undefined | null): boolean {
  return !c || (c.emotion === undefined && c.place === undefined && c.company === undefined && c.intensity === undefined && c.automatic !== true && !c.note);
}

/**
 * Nettoie un contexte venu d'ailleurs (base, fichier importé) : ne garde que les champs valides.
 * Renvoie `undefined` s'il ne reste rien. Ne lève jamais.
 */
export function cleanContext(x: unknown): SmokeContext | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const o = x as Record<string, unknown>;
  const out: SmokeContext = {};
  if (isEmotion(o.emotion)) out.emotion = o.emotion;
  if (isPlace(o.place)) out.place = o.place;
  if (isCompany(o.company)) out.company = o.company;
  if (isIntensity(o.intensity)) out.intensity = o.intensity;
  if (o.automatic === true) out.automatic = true;
  if (typeof o.note === 'string') {
    const note = o.note.replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX);
    if (note) out.note = note;
  }
  return isEmptyContext(out) ? undefined : out;
}

/** Patch partiel d'un contexte : une valeur `null` efface le champ. */
export type ContextPatch = { [K in keyof SmokeContext]?: SmokeContext[K] | null };

/** Applique un patch à un contexte et renvoie le résultat nettoyé (`undefined` si plus rien). */
export function mergeContext(base: SmokeContext | undefined, patch: ContextPatch | null | undefined): SmokeContext | undefined {
  if (patch === null) return undefined;
  const merged: Record<string, unknown> = { ...(base ?? {}) };
  for (const [k, v] of Object.entries(patch ?? {})) {
    if (v === null || v === undefined || v === false) delete merged[k];
    else merged[k] = v;
  }
  return cleanContext(merged);
}

/**
 * Classe des identifiants par fréquence d'usage récente : les choix les plus fréquents passent en premier,
 * l'ordre d'origine départage (et sert quand il n'y a pas d'historique). Les valeurs absentes sont ignorées.
 * `used` est la liste des valeurs choisies, de la plus ancienne à la plus récente : les dernières pèsent un peu plus.
 */
export function rankByUse<T extends string>(options: readonly T[], used: ReadonlyArray<string | undefined>, recent = 60): T[] {
  const tail = used.slice(-recent);
  const score = new Map<string, number>();
  tail.forEach((u, i) => {
    if (!u) return;
    // De 1 (le plus ancien) à 2 (le plus récent) : la fréquence compte, la fraîcheur départage.
    score.set(u, (score.get(u) ?? 0) + 1 + (tail.length > 1 ? i / (tail.length - 1) : 1));
  });
  return options
    .map((o, i) => ({ o, i, s: score.get(o) ?? 0 }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.o);
}

const CONTEXT_KEYS = ['emotion', 'place', 'company', 'intensity', 'automatic', 'note'] as const;

/** Patch qui transforme le contexte `from` en contexte `to` (champs retirés = `null`). Vide si rien ne change. */
export function contextPatchBetween(from: SmokeContext | undefined, to: SmokeContext | undefined): ContextPatch {
  const patch: Record<string, unknown> = {};
  for (const k of CONTEXT_KEYS) {
    const a = from?.[k];
    const b = to?.[k];
    if (a !== b) patch[k] = b === undefined ? null : b;
  }
  return patch as ContextPatch;
}

/** Résumé des détails notés, pour une liste : « Stress · Dehors · Seule · envie 4/5 · automatique ». */
export function contextSummary(c: SmokeContext | undefined): string[] {
  if (!c) return [];
  const out: string[] = [];
  if (c.emotion) out.push(labelOf(EMOTIONS, c.emotion) ?? c.emotion);
  if (c.place) out.push(labelOf(PLACES, c.place) ?? c.place);
  if (c.company) out.push(labelOf(COMPANIES, c.company) ?? c.company);
  if (c.intensity) out.push(`envie ${c.intensity}/5`);
  if (c.automatic) out.push('automatique');
  return out;
}
