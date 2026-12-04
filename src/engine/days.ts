/**
 * Jours logiques. Un jour va de l'heure de fin de journée (« cutoff ») à la suivante, en heure locale.
 * Clé de jour = date locale de (instant − cutoff), jamais via toISOString (qui est en UTC).
 */
import type { DayKey, DayRecord, DayStatus, Hhmm } from './types';

const DAY_MS = 86_400_000;

/** Nombre de jours en arrière où le rattrapage est permis. */
export const CATCH_UP_DAYS = 30;

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

// ───────────── Arithmétique de dates calendaires (indépendante du fuseau) ─────────────

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Vrai si la chaîne est une clé de jour valide (date calendaire existante). */
export function isDayKey(s: unknown): s is DayKey {
  if (typeof s !== 'string') return false;
  const m = KEY_RE.exec(s);
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

/** Décompose une clé de jour. */
export function parseDayKey(key: DayKey): { y: number; m: number; d: number } {
  const m = KEY_RE.exec(key);
  if (!m) throw new Error(`Clé de jour invalide : ${key}`);
  return { y: +m[1], m: +m[2], d: +m[3] };
}

/** Compose une clé de jour. */
export function makeDayKey(y: number, m: number, d: number): DayKey {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

function keyToUtc(key: DayKey): number {
  const { y, m, d } = parseDayKey(key);
  return Date.UTC(y, m - 1, d);
}

function utcToKey(ms: number): DayKey {
  const dt = new Date(ms);
  return makeDayKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/** Ajoute n jours calendaires (n peut être négatif). */
export function addDays(key: DayKey, n: number): DayKey {
  return utcToKey(keyToUtc(key) + n * DAY_MS);
}

/** Nombre de jours de `a` à `b` (b − a). */
export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((keyToUtc(b) - keyToUtc(a)) / DAY_MS);
}

/** Liste des jours de `from` à `to` inclus (vide si from > to). */
export function daysBetween(from: DayKey, to: DayKey): DayKey[] {
  const n = diffDays(from, to);
  const out: DayKey[] = [];
  for (let i = 0; i <= n; i++) out.push(addDays(from, i));
  return out;
}

/** Lundi de la semaine contenant le jour. */
export function weekStartOf(key: DayKey): DayKey {
  const dow = new Date(keyToUtc(key)).getUTCDay(); // 0 = dimanche
  return addDays(key, -((dow + 6) % 7));
}

/** Jour de la semaine, 1 = lundi … 7 = dimanche. */
export function isoWeekday(key: DayKey): number {
  const dow = new Date(keyToUtc(key)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

/** Dernier jour du mois contenant `key`. */
export function endOfMonth(key: DayKey): DayKey {
  const { y, m } = parseDayKey(key);
  return makeDayKey(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());
}

// ───────────── Heure locale ─────────────

interface Wall {
  y: number;
  m: number;
  d: number;
  h: number;
  mi: number;
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();

function formatter(tz: string): Intl.DateTimeFormat {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Heure d'horloge locale d'un instant (fuseau de l'appareil si `tz` absent). */
export function wallParts(ts: number, tz?: string): Wall {
  if (!tz) {
    const dt = new Date(ts);
    return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate(), h: dt.getHours(), mi: dt.getMinutes() };
  }
  const o: Record<string, number> = {};
  for (const p of formatter(tz).formatToParts(ts)) if (p.type !== 'literal') o[p.type] = +p.value;
  return { y: o.year, m: o.month, d: o.day, h: o.hour % 24, mi: o.minute };
}

/**
 * Clé du jour logique d'un instant. Le jour change à `cutoffMin` (minutes depuis minuit, local) :
 * une cigarette à 01:30 avec un cutoff à 02:00 appartient à la veille.
 */
export function dayKeyOf(ts: number, cutoffMin: number, tz?: string): DayKey {
  const w = wallParts(ts, tz);
  const key = makeDayKey(w.y, w.m, w.d);
  return w.h * 60 + w.mi < cutoffMin ? addDays(key, -1) : key;
}

/** Instant (ms) d'une heure d'horloge locale (`minutes` depuis minuit du jour calendaire, peut dépasser 1440). */
export function localToTs(key: DayKey, minutes: number, tz?: string): number {
  const { y, m, d } = parseDayKey(key);
  if (!tz) return new Date(y, m - 1, d, 0, minutes, 0, 0).getTime();
  const wall = Date.UTC(y, m - 1, d, 0, minutes, 0, 0);
  // Décalage (heure locale − UTC) à un instant donné.
  const offset = (t: number) => {
    const w = wallParts(t, tz);
    return Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, 0, 0) - t;
  };
  // Deux décalages candidats (avant / après un éventuel changement d'heure dans la journée).
  const c1 = wall - offset(wall - DAY_MS);
  const c2 = wall - offset(wall + DAY_MS);
  const valid = [c1, c2].filter((c) => c + offset(c) === wall);
  // Heure répétée (retour à l'heure d'hiver) : la première occurrence. Heure inexistante : l'instant du saut.
  return valid.length > 0 ? Math.min(...valid) : Math.max(c1, c2);
}

/** Bornes [start, end) d'un jour logique, en ms. Gère les journées de 23 h et 25 h. */
export function dayBounds(key: DayKey, cutoffMin: number, tz?: string): { start: number; end: number } {
  return { start: localToTs(key, cutoffMin, tz), end: localToTs(addDays(key, 1), cutoffMin, tz) };
}

/**
 * Instant d'une heure d'horloge « HH:MM » dans un jour logique : une heure avant le cutoff
 * tombe le lendemain calendaire (01:30 du jour logique D est le lendemain de D).
 */
export function tsAtClock(key: DayKey, hhmm: Hhmm, cutoffMin: number, tz?: string): number {
  const min = hhmmToMin(hhmm);
  const calendar = min < cutoffMin ? addDays(key, 1) : key;
  return localToTs(calendar, min, tz);
}

/** « HH:MM » vers minutes depuis minuit. Lève une erreur si le format est invalide. */
export function hhmmToMin(s: Hhmm): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m || +m[1] > 23 || +m[2] > 59) throw new Error(`Heure invalide : ${s}`);
  return +m[1] * 60 + +m[2];
}

/** Minutes depuis minuit vers « HH:MM ». */
export function minToHhmm(min: number): Hhmm {
  const mm = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(mm / 60))}:${pad(mm % 60)}`;
}

/** « HH:MM » local d'un instant. */
export function clockOf(ts: number, tz?: string): Hhmm {
  const w = wallParts(ts, tz);
  return `${pad(w.h)}:${pad(w.mi)}`;
}

// ───────────── Statuts et rattrapage ─────────────

/** Statut d'un jour à partir de son enregistrement (absent = suivi). */
export function statusOf(rec: DayRecord | undefined): DayStatus {
  return rec?.status ?? 'suivi';
}

/** Un jour est modifiable (rattrapage) s'il n'est pas dans le futur et à 30 jours au plus du jour courant. */
export function isEditableDay(key: DayKey, today: DayKey): boolean {
  const diff = diffDays(key, today);
  return diff >= 0 && diff <= CATCH_UP_DAYS;
}

/** Les jours rattrapables, du plus récent (aujourd'hui) au plus ancien. */
export function catchUpDays(today: DayKey, count = CATCH_UP_DAYS): DayKey[] {
  const out: DayKey[] = [];
  for (let i = 0; i <= count; i++) out.push(addDays(today, -i));
  return out;
}

/**
 * Répartit n instants dans la plage [from, to] d'un jour logique (« N cigarettes entre HH:MM et HH:MM »).
 * Si to < from l'heure de fin est le lendemain calendaire.
 */
export function spreadInRange(key: DayKey, from: Hhmm, to: Hhmm, n: number, cutoffMin: number, tz?: string): number[] {
  if (n <= 0) return [];
  const a = tsAtClock(key, from, cutoffMin, tz);
  let b = tsAtClock(key, to, cutoffMin, tz);
  if (b < a) b += DAY_MS;
  if (n === 1) return [Math.round((a + b) / 2)];
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(Math.round(a + ((b - a) * i) / (n - 1)));
  return out;
}
