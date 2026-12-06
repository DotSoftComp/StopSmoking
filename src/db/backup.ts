/**
 * Export / import JSON d'une sauvegarde complète.
 * L'import valide tout AVANT d'écrire quoi que ce soit : un fichier invalide ne modifie rien.
 */
import { cleanContext } from '../engine/context';
import { isDayKey } from '../engine/days';
import { isPortion } from '../engine/portion';
import { isProfile } from '../engine/profile';
import type {
  BreathingSession,
  CollectionState,
  Craving,
  DayCredit,
  DayRecord,
  EveningReview,
  Journal,
  Profile,
  Smoke,
} from '../engine/types';
import {
  cleanSettings,
  emptyWellbeing,
  isCarnetEntry,
  isCheckIn,
  isEpisode,
  isLadderItem,
  isOuting,
  mergeWellbeing,
  type Wellbeing,
} from '../engine/wellbeing';
import {
  cleanSugarSettings,
  defaultSugarSettings,
  emptySugar,
  isSugarEntry,
  type Sugar,
  type SugarEntry,
  type SugarSettings,
} from '../engine/sugar';
import { DB_SCHEMA_VERSION, emptySnapshot, sugarOf, wellbeingOf, type Snapshot } from './repo';

/**
 * Version du format de fichier de sauvegarde.
 * 1 : format d'origine (cigarettes sans portion). 2 : `portion` et `context` sur les cigarettes, `context` et
 * `activities` sur les envies, retenues de respiration. Les fichiers de format 1 s'importent toujours
 * (portion manquante = 1).
 * 3 : ajoute `data.wellbeing` (module Sorties : échelle, sorties, épisodes, carnet, check-ins, réglages).
 * Les fichiers de format 1 et 2 s'importent toujours (module vide) ; un export de format 3 sans module est valide.
 * 4 : ajoute `data.sugar` (module Sucre : ajouts et réglages). Les formats 1 à 3 s'importent toujours (module vide).
 */
export const BACKUP_FORMAT = 4;

/** Contenu d'un fichier de sauvegarde. */
export interface BackupFile {
  app: 'nuageou';
  format: number;
  schemaVersion: number;
  exportedAt: string;
  catalogVersion: string;
  data: {
    profile: Profile | null;
    collection: CollectionState | null;
    smokes: Smoke[];
    days: DayRecord[];
    cravings: Craving[];
    breathing: BreathingSession[];
    reviews: EveningReview[];
    /** Module « Sorties » (formats 3 et plus ; toujours rempli après validation, vide pour les anciens fichiers). */
    wellbeing: Wellbeing;
    /** Module « Sucre » (format 4 et plus ; vide pour les anciens fichiers). */
    sugar: Sugar;
  };
}

/** Mode d'import : fusionner avec l'existant ou le remplacer. */
export type ImportMode = 'merge' | 'replace';

/** Construit le fichier de sauvegarde depuis un instantané. */
export function buildBackup(s: Snapshot, now: number, catalogVersion: string): BackupFile {
  return {
    app: 'nuageou',
    format: BACKUP_FORMAT,
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date(now).toISOString(),
    catalogVersion,
    data: {
      profile: s.profile,
      collection: s.collection,
      smokes: s.journal.smokes,
      days: s.journal.days,
      cravings: s.journal.cravings,
      breathing: s.journal.breathing,
      reviews: s.journal.reviews,
      wellbeing: wellbeingOf(s),
      sugar: sugarOf(s),
    },
  };
}

// ───────────── Validation stricte ─────────────

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const optStr = (x: unknown) => x === undefined || typeof x === 'string';

function isSmoke(x: unknown): x is Smoke {
  return (
    isObj(x) &&
    isStr(x.id) &&
    isNum(x.ts) &&
    isDayKey(x.dayKey) &&
    (x.source === 'live' || x.source === 'rattrapage') &&
    optStr(x.trigger) &&
    (x.createdAt === undefined || isNum(x.createdAt)) &&
    (x.portion === undefined || isPortion(x.portion)) &&
    (x.context === undefined || isObj(x.context))
  );
}
const optNum = (x: unknown) => x === undefined || isNum(x);
const optStrList = (x: unknown) => x === undefined || (Array.isArray(x) && x.every((y) => typeof y === 'string'));
function isDayRecord(x: unknown): x is DayRecord {
  return isObj(x) && isDayKey(x.dayKey) && (x.status === 'suivi' || x.status === 'off' || x.status === 'clos') && (x.closedAt === undefined || isNum(x.closedAt));
}
function isCraving(x: unknown): x is Craving {
  return (
    isObj(x) &&
    isStr(x.id) &&
    isDayKey(x.dayKey) &&
    isNum(x.startedAt) &&
    isNum(x.durationSec) &&
    (x.outcome === 'resisted' || x.outcome === 'smoked') &&
    optStr(x.trigger) &&
    (x.context === undefined || isObj(x.context)) &&
    optStrList(x.activities)
  );
}
function isBreathing(x: unknown): x is BreathingSession {
  return (
    isObj(x) &&
    isStr(x.id) &&
    isDayKey(x.dayKey) &&
    isNum(x.ts) &&
    isNum(x.durationSec) &&
    isObj(x.pattern) &&
    isNum(x.pattern.inhale) &&
    isNum(x.pattern.exhale) &&
    optNum(x.pattern.holdIn) &&
    optNum(x.pattern.holdOut)
  );
}
function isReview(x: unknown): x is EveningReview {
  return isObj(x) && isDayKey(x.dayKey) && isNum(x.ts) && isNum(x.count) && (x.mood === null || x.mood === 'good' || x.mood === 'ok' || x.mood === 'hard') && optStr(x.note);
}
function isCredit(x: unknown): x is DayCredit {
  return (
    isObj(x) &&
    ['followed', 'off', 'reviewed', 'underBudget', 'backfilled', 'late', 'corrected'].every((k) => typeof x[k] === 'boolean') &&
    ['avoided', 'cravingsFaced', 'cravingsResisted', 'breathing', 'heat'].every((k) => isNum(x[k]))
  );
}
function isCollection(x: unknown): x is CollectionState {
  if (!isObj(x) || x.schemaVersion !== 1 || !isStr(x.installSalt) || !isDayKey(x.firstDay)) return false;
  if (!isObj(x.prefs) || !isNum(x.prefs.cutoffMin)) return false;
  if (!isObj(x.days) || !Object.entries(x.days).every(([k, v]) => isDayKey(k) && isCredit(v))) return false;
  if (!isNum(x.stepMax) || !isNum(x.eggsHatched) || !isNum(x.heatCarry) || !isNum(x.stepCelebrated)) return false;
  if (!Array.isArray(x.goals) || !x.goals.every((g) => isObj(g) && isDayKey(g.dayKey) && isStr(g.goalId))) return false;
  if (!isObj(x.creatures) || !Object.entries(x.creatures).every(([k, v]) => isObj(v) && v.id === k && isDayKey(v.unlockedOn) && isNum(v.unlockedAt))) return false;
  if (!isObj(x.outfits) || !Object.entries(x.outfits).every(([k, v]) => isObj(v) && v.id === k && isDayKey(v.unlockedOn))) return false;
  if (x.egg !== null && !(isObj(x.egg) && isStr(x.egg.id) && isNum(x.egg.heat) && isNum(x.egg.cost))) return false;
  if (x.eggOffers !== null && !Array.isArray(x.eggOffers)) return false;
  if (!isObj(x.bonuses) || !isObj(x.quests) || !isObj(x.looks) || !Array.isArray(x.celebrations) || !isObj(x.typeNotOffered)) return false;
  if (!isObj(x.correctionsThisWeek)) return false;
  return true;
}

/**
 * Met une cigarette au format courant : portion manquante = 1 (anciennes sauvegardes), contexte nettoyé
 * (champs inconnus ou invalides écartés). Ne touche à rien d'autre.
 */
export function normalizeSmoke(s: Smoke): Smoke {
  const { context, ...rest } = s;
  const clean = cleanContext(context);
  return { ...rest, portion: isPortion(s.portion) ? s.portion : 1, ...(clean ? { context: clean } : {}) };
}

/** Nettoie le contexte d'une envie (les anciennes envies n'en ont pas). */
export function normalizeCraving(c: Craving): Craving {
  const { context, ...rest } = c;
  const clean = cleanContext(context);
  return { ...rest, ...(clean ? { context: clean } : {}) };
}

/** Résultat de la validation. */
export type ValidationResult = { ok: true; backup: BackupFile } | { ok: false; errors: string[] };

/** Valide un contenu JSON (objet ou texte). Ne lève jamais d'exception. */
export function validateBackup(input: unknown, catalogMaxFormat = BACKUP_FORMAT): ValidationResult {
  let v: unknown = input;
  if (typeof input === 'string') {
    try {
      v = JSON.parse(input);
    } catch {
      return { ok: false, errors: ["Ce fichier n'est pas un JSON valide."] };
    }
  }
  const errors: string[] = [];
  if (!isObj(v) || v.app !== 'nuageou') return { ok: false, errors: ["Ce fichier n'est pas une sauvegarde Nuageou."] };
  if (!isNum(v.format) || v.format < 1) return { ok: false, errors: ['Version de sauvegarde illisible.'] };
  if (v.format > catalogMaxFormat) {
    return { ok: false, errors: [`Cette sauvegarde vient d'une version plus récente de Nuageou (format ${v.format}). Mets l'application à jour.`] };
  }
  if (!isObj(v.data)) return { ok: false, errors: ['Sauvegarde sans données.'] };
  const d = v.data;
  const list = <T,>(key: string, guard: (x: unknown) => x is T, idOf: (t: T) => string): T[] => {
    const a = d[key];
    if (!Array.isArray(a)) {
      errors.push(`« ${key} » doit être une liste.`);
      return [];
    }
    const seen = new Set<string>();
    a.forEach((row, i) => {
      if (!guard(row)) errors.push(`${key}[${i}] est invalide.`);
      else {
        const id = idOf(row);
        if (seen.has(id)) errors.push(`${key} : identifiant en double (${id}).`);
        seen.add(id);
      }
    });
    return a as T[];
  };
  const smokes = list('smokes', isSmoke, (s) => s.id).map(normalizeSmoke);
  const days = list('days', isDayRecord, (s) => s.dayKey);
  const cravings = list('cravings', isCraving, (s) => s.id).map(normalizeCraving);
  const breathing = list('breathing', isBreathing, (s) => s.id);
  const reviews = list('reviews', isReview, (s) => s.dayKey);
  // Module Sorties : facultatif (absent des formats 1 et 2). S'il est présent, chaque ligne est validée comme les autres.
  let wellbeing: Wellbeing = emptyWellbeing();
  if (d.wellbeing !== undefined && d.wellbeing !== null) {
    const wb = d.wellbeing;
    if (!isObj(wb)) errors.push('Le module Sorties est invalide.');
    else {
      const wlist = <T,>(key: string, guard: (x: unknown) => x is T, idOf: (t: T) => string): T[] => {
        const a = wb[key];
        if (a === undefined) return [];
        if (!Array.isArray(a)) {
          errors.push(`« wellbeing.${key} » doit être une liste.`);
          return [];
        }
        const seen = new Set<string>();
        a.forEach((row, i) => {
          if (!guard(row)) errors.push(`wellbeing.${key}[${i}] est invalide.`);
          else {
            const id = idOf(row);
            if (seen.has(id)) errors.push(`wellbeing.${key} : identifiant en double (${id}).`);
            seen.add(id);
          }
        });
        return a as T[];
      };
      wellbeing = {
        ladder: wlist('ladder', isLadderItem, (x) => x.id),
        outings: wlist('outings', isOuting, (x) => x.id),
        episodes: wlist('episodes', isEpisode, (x) => x.id),
        carnet: wlist('carnet', isCarnetEntry, (x) => x.id),
        checkins: wlist('checkins', isCheckIn, (x) => x.dayKey),
        settings: cleanSettings(wb.settings),
      };
    }
  }
  // Module Sucre : facultatif (absent des formats 1 à 3). Chaque ajout est validé comme les autres lignes.
  let sugar: Sugar = emptySugar();
  if (d.sugar !== undefined && d.sugar !== null) {
    const sg = d.sugar;
    if (!isObj(sg)) errors.push('Le module Sucre est invalide.');
    else {
      const rows = sg.entries === undefined ? [] : sg.entries;
      if (!Array.isArray(rows)) errors.push('« sugar.entries » doit être une liste.');
      else {
        const seen = new Set<string>();
        rows.forEach((row, i) => {
          if (!isSugarEntry(row)) errors.push(`sugar.entries[${i}] est invalide.`);
          else {
            if (seen.has(row.id)) errors.push(`sugar.entries : identifiant en double (${row.id}).`);
            seen.add(row.id);
          }
        });
        sugar = { entries: rows as SugarEntry[], settings: cleanSugarSettings(sg.settings) };
      }
    }
  }
  if (d.profile !== null && !isProfile(d.profile)) errors.push('Le profil est invalide.');
  if (d.collection !== null && !isCollection(d.collection)) errors.push('La collection est invalide.');
  if (d.collection !== null && d.profile === null) errors.push('Une collection sans profil est incohérente.');
  if (errors.length > 0) return { ok: false, errors: errors.slice(0, 20) };
  return {
    ok: true,
    backup: {
      app: 'nuageou',
      format: v.format,
      schemaVersion: isNum(v.schemaVersion) ? v.schemaVersion : DB_SCHEMA_VERSION,
      exportedAt: typeof v.exportedAt === 'string' ? v.exportedAt : '',
      catalogVersion: typeof v.catalogVersion === 'string' ? v.catalogVersion : '',
      data: { profile: d.profile as Profile | null, collection: d.collection as CollectionState | null, smokes, days, cravings, breathing, reviews, wellbeing, sugar },
    },
  };
}

// ───────────── Lecture défensive ─────────────

/**
 * Écarte (en mémoire seulement, la base n'est pas touchée) les lignes illisibles d'un journal chargé depuis la base :
 * un enregistrement abîmé ne doit jamais empêcher l'app de s'ouvrir. Renvoie le journal propre et le nombre de lignes écartées.
 */
export function sanitizeJournal(j: Journal): { journal: Journal; dropped: number } {
  const keep = <T,>(rows: unknown, guard: (x: unknown) => x is T): T[] => (Array.isArray(rows) ? rows.filter(guard) : []);
  const journal: Journal = {
    smokes: keep(j.smokes, isSmoke).map(normalizeSmoke),
    days: keep(j.days, isDayRecord),
    cravings: keep(j.cravings, isCraving).map(normalizeCraving),
    breathing: keep(j.breathing, isBreathing),
    reviews: keep(j.reviews, isReview),
  };
  const size = (x: { [k in keyof Journal]: unknown }) => [x.smokes, x.days, x.cravings, x.breathing, x.reviews].reduce<number>((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
  return { journal, dropped: Math.max(0, size(j) - size(journal)) };
}

// ───────────── Fusion ─────────────

function mergeById<T>(a: T[], b: T[], key: (t: T) => string, prefer?: (x: T, y: T) => T): T[] {
  const m = new Map<string, T>(a.map((x) => [key(x), x]));
  for (const y of b) {
    const k = key(y);
    const x = m.get(k);
    m.set(k, x && prefer ? prefer(x, y) : (x ?? y));
  }
  return [...m.values()];
}

function mergeCredit(a: DayCredit, b: DayCredit): DayCredit {
  return {
    followed: a.followed || b.followed,
    off: a.off && b.off,
    reviewed: a.reviewed || b.reviewed,
    underBudget: a.underBudget || b.underBudget,
    avoided: Math.max(a.avoided, b.avoided),
    cravingsFaced: Math.max(a.cravingsFaced, b.cravingsFaced),
    cravingsResisted: Math.max(a.cravingsResisted, b.cravingsResisted),
    breathing: Math.max(a.breathing, b.breathing),
    backfilled: a.backfilled || b.backfilled,
    backfilledAt: [a.backfilledAt, b.backfilledAt].filter((x): x is string => !!x).sort()[0],
    late: a.late || b.late,
    corrected: a.corrected || b.corrected,
    heat: Math.max(a.heat, b.heat),
    ...((a.outingsAttempted ?? 0) > 0 || (b.outingsAttempted ?? 0) > 0 ? { outingsAttempted: Math.max(a.outingsAttempted ?? 0, b.outingsAttempted ?? 0) } : {}),
    ...((a.outingsDone ?? 0) > 0 || (b.outingsDone ?? 0) > 0 ? { outingsDone: Math.max(a.outingsDone ?? 0, b.outingsDone ?? 0) } : {}),
  };
}

/** Fusion de deux collections : union des créatures (date la plus ancienne), maximum des crédits, œuf le plus avancé. */
export function mergeCollections(a: CollectionState, b: CollectionState): CollectionState {
  const out: CollectionState = JSON.parse(JSON.stringify(a));
  for (const [k, c] of Object.entries(b.days)) out.days[k] = out.days[k] ? mergeCredit(out.days[k], c) : c;
  for (const [k, c] of Object.entries(b.creatures)) {
    const mine = out.creatures[k];
    if (!mine) out.creatures[k] = c;
    else out.creatures[k] = { ...mine, ...(c.unlockedAt < mine.unlockedAt ? { unlockedOn: c.unlockedOn, unlockedAt: c.unlockedAt, via: c.via, souvenir: c.souvenir ?? mine.souvenir } : {}), companionDays: Math.max(mine.companionDays, c.companionDays), revealedAt: mine.revealedAt ?? c.revealedAt };
  }
  for (const [k, o] of Object.entries(b.outfits)) {
    const mine = out.outfits[k];
    if (!mine || o.unlockedOn < mine.unlockedOn) out.outfits[k] = o;
  }
  out.stepMax = Math.max(a.stepMax, b.stepMax);
  out.stepCelebrated = Math.max(a.stepCelebrated, b.stepCelebrated);
  for (const g of b.goals) if (!out.goals.some((x) => x.goalId === g.goalId)) out.goals.push(g);
  // Œuf : le plus avancé (plus d'œufs éclos, puis plus de chaleur).
  const score = (c: CollectionState) => c.eggsHatched * 10_000 + (c.egg ? c.egg.heat + (c.egg.status === 'ready' ? 5_000 : 0) : 0);
  if (score(b) > score(a)) {
    out.egg = b.egg;
    out.eggOffers = b.eggOffers;
    out.eggsHatched = b.eggsHatched;
  }
  out.heatCarry = Math.max(a.heatCarry, b.heatCarry);
  // Un œuf en cours ne doit pas contenir une créature déjà possédée par l'union.
  out.looks = { ...b.looks, ...a.looks };
  out.favoriteLook = a.favoriteLook ?? b.favoriteLook;
  out.bonuses = { firstDay: a.bonuses.firstDay || b.bonuses.firstDay, welcomeOn: [a.bonuses.welcomeOn, b.bonuses.welcomeOn].filter((x): x is string => !!x).sort().pop() };
  for (const c of b.celebrations) if (!out.celebrations.some((x) => x.id === c.id)) out.celebrations.push(c);
  out.quests.weeklyDone = [...new Set([...a.quests.weeklyDone, ...b.quests.weeklyDone])];
  for (const [t, n] of Object.entries(b.typeNotOffered)) out.typeNotOffered[t] = Math.max(out.typeNotOffered[t] ?? 0, n);
  if (b.firstDay < out.firstDay) out.firstDay = b.firstDay;
  return out;
}

/** Fusionne une sauvegarde validée dans un instantané existant (union des lignes, le plus récent gagne par jour). */
export function mergeSnapshots(local: Snapshot, backup: BackupFile): Snapshot {
  const d = backup.data;
  const base = local ?? emptySnapshot();
  const j = base.journal;
  let collection = base.collection;
  if (d.collection) collection = collection ? mergeCollections(collection, d.collection) : d.collection;
  const profile = base.profile ?? d.profile;
  if (profile && d.profile && d.profile.firstDay < profile.firstDay) profile.firstDay = d.profile.firstDay;
  return {
    profile,
    collection,
    journal: {
      smokes: mergeById(j.smokes, d.smokes, (s) => s.id),
      days: mergeById(j.days, d.days, (s) => s.dayKey, (x, y) => ((y.updatedAt ?? 0) > (x.updatedAt ?? 0) ? y : x)),
      cravings: mergeById(j.cravings, d.cravings, (s) => s.id),
      breathing: mergeById(j.breathing, d.breathing, (s) => s.id),
      reviews: mergeById(j.reviews, d.reviews, (s) => s.dayKey, (x, y) => (y.ts > x.ts ? y : x)),
    },
    wellbeing: mergeWellbeing(wellbeingOf(base), d.wellbeing ?? emptyWellbeing()),
    sugar: mergeSugar(sugarOf(base), d.sugar ?? emptySugar()),
    meta: base.meta,
  };
}

/**
 * Fusion du module Sucre : union des ajouts (par identifiant). Les réglages de cet appareil gagnent s'ils ont été
 * renseignés ; sinon on prend ceux de la sauvegarde.
 */
export function mergeSugar(a: Sugar, b: Sugar): Sugar {
  const touched = (s: SugarSettings) => JSON.stringify(s) !== JSON.stringify(defaultSugarSettings());
  return {
    entries: mergeById(a.entries, b.entries, (e) => e.id),
    settings: touched(a.settings) ? a.settings : b.settings,
  };
}

/** Instantané issu d'une sauvegarde (mode « remplacer »). */
export function snapshotFromBackup(backup: BackupFile): Snapshot {
  const d = backup.data;
  return {
    profile: d.profile,
    collection: d.collection,
    journal: { smokes: d.smokes, days: d.days, cravings: d.cravings, breathing: d.breathing, reviews: d.reviews },
    wellbeing: d.wellbeing ?? emptyWellbeing(),
    sugar: d.sugar ?? emptySugar(),
    meta: {},
  };
}
