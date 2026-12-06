"use client";

/**
 * Store Zustand de Nuageou. Voir src/store/README.md (seul document que lisent les écrans).
 * Les actions sont synchrones côté état (l'écran se met à jour tout de suite) et persistées en arrière-plan,
 * dans l'ordre, via une file d'écriture unique. `flush()` attend que tout soit écrit.
 */
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { CATALOG } from '../data';
import {
  addDays,
  clockOf,
  cleanContext,
  isFirstDelay,
  isPortion,
  isProfile,
  mergeContext,
  normalizePattern,
  toStoredPattern,
  createCollection,
  dayKeyForProfile,
  emptyJournal,
  isEditableDay,
  newProfile,
  randomId,
  refresh,
  spreadInRange,
  tsAtClock,
  dayBounds,
  withLook,
  emptyWellbeing,
  sanitizeWellbeing,
  BASELINE_LOCK_DAYS,
  diffDays,
  type BreathingPattern,
  type BreathingSession,
  type Celebration,
  type ContextPatch,
  type CollectionState,
  type Craving,
  type CravingOutcome,
  type DayKey,
  type DayRecord,
  type DayStatus,
  type EveningReview,
  type FirstDelay,
  type Hhmm,
  type Journal,
  type OnboardingInput,
  type Portion,
  type Profile,
  type ReviewMood,
  type Smoke,
  type SmokeContext,
  type SouffleLook,
  type InsightsResult,
  type StatsRange,
  type StatsResult,
  type UnlockResult,
  type Wellbeing,
} from '../engine';
import {
  buildBackup,
  mergeSnapshots,
  migrateFromLocalStorage,
  sanitizeJournal,
  openRepo,
  snapshotFromBackup,
  validateBackup,
  wellbeingOf,
  type BackupFile,
  type ImportMode,
  type MigrationStatus,
  type Mutation,
  type Repo,
  type Snapshot,
} from '../db';
import { getNow } from './clock';
import { createWellbeingActions, type CarnetDraft, type WellbeingActions } from './wellbeing';
import { createSugarActions, type SugarActions } from './sugar';
import { sugarOf } from '../db';
import {
  SUGAR_PRESETS,
  emptySugar,
  sanitizeSugar,
  sugarDay,
  sugarMessage,
  sugarWeek,
  type Sugar,
  type SugarDayView,
  type SugarStatus,
} from '../engine';
import {
  evaluator,
  selectCalendar,
  selectCollection,
  selectDay,
  selectInsights,
  selectPath,
  selectSouffleOfTheDay,
  selectStats,
  selectToday,
  timelineAt,
  type CalendarCell,
  type CollectionView,
  type DayView,
  type PathView,
  type SouffleView,
  type TodayView,
} from './selectors';

export * from './selectors';
export * from './outing-selectors';
export type { CarnetDraft, WellbeingActions, LadderItemInput, LadderItemPatch, PrepareOutingInput, OutingPatch, EpisodeInput, CarnetInput } from './wellbeing';
export { setClock, getNow } from './clock';
export type { ImportMode } from '../db';

// ───────────── Erreurs ─────────────

/** Codes d'erreur des actions. Le message est déjà en français et affichable tel quel. */
export type StoreErrorCode =
  | 'no_profile'
  | 'future_day'
  | 'not_editable'
  | 'not_found'
  | 'invalid'
  | 'locked'
  | 'egg'
  | 'quest';

/** Erreur levée par une action quand la demande est impossible ou invalide. */
export class StoreError extends Error {
  constructor(
    public code: StoreErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'StoreError';
  }
}

// ───────────── Types publics ─────────────

export type StorageMode = 'idb' | 'memory';

/** Envie en cours (écran « J'ai envie »). */
export interface ActiveCraving {
  id: string;
  startedAt: number;
  trigger?: string;
}

/** Résultat de la fin d'une envie. */
export interface FinishCravingResult {
  cravingId: string;
  /** Cigarette ajoutée automatiquement si l'issue est « smoked ». */
  smokeId?: string;
  durationSec: number;
}

/** Résultat de l'éclosion. */
export type HatchResult = { kind: 'creature'; creatureId: string } | { kind: 'outfit'; outfitId: string };

/** Compte rendu d'import. */
export interface ImportReport {
  ok: boolean;
  mode: ImportMode;
  errors: string[];
  counts?: { smokes: number; days: number; cravings: number; breathing: number; reviews: number; creatures: number; outings?: number; episodes?: number; carnet?: number; ladder?: number; sugar?: number };
}

/** Compte rendu d'une mise à jour du profil. */
export type UpdateResult = { ok: true } | { ok: false; reason: string };

/** Modifications autorisées du profil. */
export type ProfilePatch = Partial<
  Pick<
    Profile,
    'name' | 'reason' | 'packPrice' | 'packSize' | 'wakeMin' | 'cutoffMin' | 'timerMode' | 'breathingPattern' | 'planWeeks' | 'target' | 'baseline' | 'goalMode' | 'stopDay'
  >
> & {
  /** Délai avant la première cigarette du matin (`null` = effacer la réponse). */
  firstDelay?: FirstDelay | null;
};

/** Fichier de sauvegarde prêt à télécharger. */
export interface ExportedBackup {
  filename: string;
  json: string;
  backup: BackupFile;
}

export interface AppState extends WellbeingActions, SugarActions {
  /** Vrai quand la base est ouverte et l'état calculé. */
  ready: boolean;
  /** Erreur d'ouverture (ready reste faux). */
  error: string | null;
  storageMode: StorageMode;
  /** Avertissement à afficher si le stockage est en mémoire ou si une écriture a échoué. */
  storageWarning: string | null;
  /** null = inscription à faire. */
  profile: Profile | null;
  journal: Journal;
  collection: CollectionState | null;
  /** Module « Sorties » : échelle, sorties, épisodes, carnet, check-ins, réglages. Voir `src/store/README.md`. */
  wellbeing: Wellbeing;
  /** Module « Sucre » : ajouts et réglages. Voir `useSugar()` pour les vues. */
  sugar: Sugar;
  /** Brouillon du carnet libre (conservé jusqu'à l'enregistrement). */
  carnetDraft: CarnetDraft | null;
  /** Horloge unique (ms), rafraîchie à l'ouverture, au retour au premier plan et à la fin de journée. */
  now: number;
  /** Révision des données (change à chaque modification). */
  rev: number;
  /** Événements à célébrer (éclosion, créature, évolution, palier, objectif…), à afficher puis acquitter. */
  pendingCelebrations: Celebration[];
  activeCraving: ActiveCraving | null;
  migration: { status: MigrationStatus; smokes: number } | null;
  /** Date (ms) de la dernière sauvegarde exportée ; null = jamais. Mémorisée en base (meta). */
  lastBackupAt: number | null;
  /** Rappel de sauvegarde mis en veille jusqu'à cette date (ms). */
  backupSnoozeUntil: number | null;
  /** Stockage persistant accordé par le navigateur : true / false, null = inconnu ou non géré. */
  persisted: boolean | null;

  init(): Promise<void>;
  refreshNow(): void;
  flush(): Promise<void>;

  completeOnboarding(input: OnboardingInput): Profile;
  updateProfile(patch: ProfilePatch): UpdateResult;
  holdPlanStep(days?: number): void;
  resumePlan(): void;

  logSmoke(opts?: { ts?: number; trigger?: string; portion?: Portion; context?: SmokeContext }): string;
  undoSmoke(id: string): boolean;
  addSmokeAt(dayKey: DayKey, hhmm: Hhmm, trigger?: string, extra?: { portion?: Portion; context?: SmokeContext }): string;
  addSmokesInRange(dayKey: DayKey, from: Hhmm, to: Hhmm, n: number, extra?: { portion?: Portion }): string[];
  /** `trigger: null` efface le déclencheur ; `context` est un patch (une valeur `null` efface un champ, `null` seul efface tout). */
  editSmoke(id: string, patch: { hhmm?: Hhmm; trigger?: string | null; portion?: Portion; context?: ContextPatch | null }): void;
  deleteSmoke(id: string): boolean;
  setDayStatus(dayKey: DayKey, status: Exclude<DayStatus, 'clos'>): void;
  closeDay(dayKey?: DayKey, opts?: { mood?: ReviewMood | null; note?: string }): EveningReview;

  startCraving(trigger?: string): string;
  finishCraving(
    outcome: CravingOutcome,
    trigger?: string,
    opts?: { durationSec?: number; context?: SmokeContext; activities?: string[]; portion?: Portion },
  ): FinishCravingResult;
  /** Ajoute, change ou efface (`null`) le déclencheur d'une envie déjà terminée. */
  setCravingTrigger(cravingId: string, trigger: string | null): void;
  /** Patch du contexte d'une envie terminée (même sémantique que pour une cigarette). */
  setCravingContext(cravingId: string, patch: ContextPatch | null): void;
  cancelCraving(): void;
  logBreathing(opts: { durationSec: number; pattern?: BreathingPattern; cravingId?: string }): string;

  chooseEgg(offerId?: string): void;
  hatch(): HatchResult;
  chooseDayQuest(questId: string): void;
  setTodayLook(look: SouffleLook): void;
  pinLook(look?: SouffleLook): void;
  unpinLook(): void;
  markSeen(creatureId: string): void;
  ackCelebration(id: string): void;
  ackAllCelebrations(): void;

  exportBackup(): Promise<ExportedBackup>;
  /** À appeler quand un export a vraiment été remis à l'utilisatrice (téléchargé, partagé ou copié). */
  markBackedUp(ts?: number): void;
  /** Met le rappel de sauvegarde en veille (jours). */
  snoozeBackupReminder(days?: number): void;
  /** Demande au navigateur de ne pas effacer les données (`navigator.storage.persist()`). Renvoie l'état obtenu. */
  requestPersistence(): Promise<boolean | null>;
  importBackup(input: Blob | string | object, mode: ImportMode): Promise<ImportReport>;
  resetAll(): Promise<void>;
}

// ───────────── Intérieur du store ─────────────

let repo: Repo | null = null;
let queue: Promise<void> = Promise.resolve();
let initPromise: Promise<void> | null = null;
let revCounter = 0;
let config: { dbName?: string; forceMemory?: boolean; storage?: Storage | null } = {};
let dayTimer: ReturnType<typeof setTimeout> | null = null;
let listenersOn = false;

/** Réglages avant `init()` (tests : base de test, mémoire forcée, localStorage simulé). */
export function configureStore(c: { dbName?: string; forceMemory?: boolean; storage?: Storage | null }): void {
  config = c;
}

const initialJournal = (): Journal => emptyJournal();

function persist(m: Mutation): void {
  if (!repo) return;
  const r = repo;
  queue = queue
    .then(() => r.commit(m))
    .catch((e: unknown) => {
      useApp.setState({
        storageWarning: `Une écriture n'a pas pu être enregistrée (${e instanceof Error ? e.message : String(e)}). Exporte une sauvegarde par précaution.`,
      });
    });
}

function need(): { profile: Profile; collection: CollectionState; journal: Journal; now: number; today: DayKey } {
  const st = useApp.getState();
  if (!st.profile || !st.collection) throw new StoreError('no_profile', "Termine d'abord l'inscription.");
  const now = getNow();
  return { profile: st.profile, collection: st.collection, journal: st.journal, now, today: dayKeyForProfile(st.profile, now) };
}

function checkDay(dayKey: DayKey, c: { today: DayKey; profile: Profile }): void {
  if (dayKey > c.today) throw new StoreError('future_day', "Ce jour n'est pas encore arrivé.");
  if (!isEditableDay(dayKey, c.today)) throw new StoreError('not_editable', 'On peut rattraper les 30 derniers jours seulement.');
}

/** Portion demandée : absente = 1 ; hors {¼, ½, ¾, 1} = erreur affichable. */
function portionArg(p: unknown): Portion {
  if (p === undefined) return 1;
  if (!isPortion(p)) throw new StoreError('invalid', 'Portion : un quart, une moitié, trois quarts ou une cigarette entière.');
  return p;
}

/**
 * Applique un changement : réévalue la collection avec l'heure courante, met à jour l'état, persiste.
 * C'est l'unique chemin d'écriture de données.
 */
function commit(
  patch: { profile?: Profile; journal?: Journal; collection?: CollectionState | null; wellbeing?: Wellbeing; sugar?: Sugar },
  mutation: Mutation = {},
  now = getNow(),
): UnlockResult[] {
  const st = useApp.getState();
  const profile = patch.profile ?? st.profile;
  const journal = patch.journal ?? st.journal;
  let collection = patch.collection === undefined ? st.collection : patch.collection;
  const wellbeing = patch.wellbeing ?? st.wellbeing;
  const sugar = patch.sugar ?? st.sugar;
  let results: UnlockResult[] = [];
  const before = collection ? JSON.stringify(collection) : null;
  if (profile && collection) {
    const out = refresh(evaluator, profile, journal, collection, now, wellbeing);
    collection = out.collection;
    if (collection.catalogVersionSeen !== CATALOG.version) collection = { ...collection, catalogVersionSeen: CATALOG.version };
    results = out.results;
  }
  const changed = collection && (patch.collection !== undefined || JSON.stringify(collection) !== before);
  useApp.setState({
    profile,
    journal,
    collection,
    wellbeing,
    sugar,
    now,
    rev: ++revCounter,
    pendingCelebrations: collection?.celebrations ?? [],
  });
  persist({
    ...mutation,
    profile: patch.profile ?? mutation.profile,
    collection: changed && collection ? collection : mutation.collection,
  });
  scheduleDayEnd();
  return results;
}

function scheduleDayEnd(): void {
  if (dayTimer) clearTimeout(dayTimer);
  dayTimer = null;
  const { profile } = useApp.getState();
  if (!profile || typeof setTimeout === 'undefined') return;
  const now = getNow();
  const { end } = dayBounds(dayKeyForProfile(profile, now), profile.cutoffMin, profile.tz);
  const wait = Math.min(Math.max(1_000, end - now + 1_000), 2_147_000_000);
  dayTimer = setTimeout(() => useApp.getState().refreshNow(), wait);
  (dayTimer as { unref?: () => void }).unref?.();
}

function attachListeners(): void {
  if (listenersOn || typeof document === 'undefined') return;
  listenersOn = true;
  const wake = () => {
    if (document.visibilityState === 'visible') useApp.getState().refreshNow();
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('focus', wake);
  window.addEventListener('pageshow', wake);
}

function snapshotOf(st: AppState): Snapshot {
  return { profile: st.profile, collection: st.collection, journal: st.journal, wellbeing: st.wellbeing, sugar: st.sugar, meta: {} };
}

function storageOrUndefined(): Storage | undefined {
  if (config.storage !== undefined) return config.storage ?? undefined;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : undefined;
  } catch {
    return undefined;
  }
}

async function doInit(): Promise<void> {
  try {
    const r = await openRepo({ dbName: config.dbName, forceMemory: config.forceMemory });
    repo = r;
    const now = getNow();
    const mig = await migrateFromLocalStorage(r, storageOrUndefined(), now);
    const loaded = await r.load();
    // Lecture défensive : un profil illisible est une vraie corruption (écran de secours) ; des lignes de journal abîmées sont écartées.
    if (loaded.profile && !isProfile(loaded.profile)) throw new Error('Le profil enregistré est illisible.');
    const clean = sanitizeJournal(loaded.journal);
    const snap = { ...loaded, journal: clean.journal };
    const wb = sanitizeWellbeing(loaded.wellbeing);
    const sg = sanitizeSugar(loaded.sugar);
    const draft = snap.meta.carnetDraft as CarnetDraft | undefined;
    let collection = snap.collection;
    if (snap.profile && !collection) {
      collection = createCollection({
        installSalt: snap.profile.installSalt,
        firstDay: snap.profile.firstDay,
        cutoffMin: snap.profile.cutoffMin,
        tz: snap.profile.tz,
        catalogVersion: CATALOG.version,
      });
    }
    const active = (snap.meta.activeCraving as ActiveCraving | undefined) ?? null;
    const metaNum = (k: string): number | null => (typeof snap.meta[k] === 'number' && Number.isFinite(snap.meta[k]) ? (snap.meta[k] as number) : null);
    useApp.setState({
      storageMode: r.mode,
      storageWarning: r.warning ?? null,
      migration: mig,
      activeCraving: active && typeof active.startedAt === 'number' ? active : null,
      carnetDraft: draft && typeof draft.text === 'string' && typeof draft.ts === 'number' ? { text: draft.text, mood: draft.mood ?? null, promptId: draft.promptId, keywords: Array.isArray(draft.keywords) ? draft.keywords : [], entryId: draft.entryId, ts: draft.ts } : null,
      ...(clean.dropped + wb.dropped + sg.dropped > 0
        ? { storageWarning: `${clean.dropped + wb.dropped + sg.dropped > 1 ? `${clean.dropped + wb.dropped + sg.dropped} enregistrements abîmés ont été ignorés` : 'Un enregistrement abîmé a été ignoré'} à l'ouverture. Exporte une sauvegarde par précaution.` }
        : {}),
      lastBackupAt: metaNum('lastBackupAt'),
      backupSnoozeUntil: metaNum('backupSnoozeUntil'),
      persisted: await readPersisted(),
    });
    commit({ profile: snap.profile ?? undefined, journal: snap.journal, collection, wellbeing: wb.wellbeing, sugar: sg.sugar }, {}, now);
    if (collection) persist({ collection: useApp.getState().collection ?? collection });
    useApp.setState({ ready: true, error: null });
    attachListeners();
  } catch (e) {
    useApp.setState({ error: e instanceof Error ? e.message : String(e) });
    initPromise = null;
    throw e;
  }
}

/** État du stockage persistant (null si le navigateur ne sait pas répondre). */
async function readPersisted(): Promise<boolean | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.persisted) return null;
    return await navigator.storage.persisted();
  } catch {
    return null;
  }
}

const dayRecord = (st: AppState, dayKey: DayKey): DayRecord | undefined => st.journal.days.find((d) => d.dayKey === dayKey);

function upsert<T>(list: T[], item: T, same: (a: T) => boolean): T[] {
  return list.some(same) ? list.map((x) => (same(x) ? item : x)) : [...list, item];
}

// ───────────── Le store ─────────────

export const useApp = create<AppState>((set, get) => ({
  ready: false,
  error: null,
  storageMode: 'idb',
  storageWarning: null,
  profile: null,
  journal: initialJournal(),
  collection: null,
  now: Date.now(),
  rev: 0,
  pendingCelebrations: [],
  activeCraving: null,
  migration: null,
  lastBackupAt: null,
  backupSnoozeUntil: null,
  persisted: null,
  wellbeing: emptyWellbeing(),
  sugar: emptySugar(),
  carnetDraft: null,

  ...createSugarActions({
    need: () => {
      const c = need();
      return { profile: c.profile, sugar: get().sugar, now: c.now, today: c.today };
    },
    write: (next, mutation, now) => {
      commit({ sugar: next }, mutation, now);
    },
    fail: (code, message) => {
      throw new StoreError(code, message);
    },
  }),

  ...createWellbeingActions({
    need: () => {
      const c = need();
      return { profile: c.profile, wellbeing: get().wellbeing, now: c.now, today: c.today };
    },
    write: (next, mutation, now) => {
      commit({ wellbeing: next }, mutation, now);
    },
    persistMeta: (key, value) => persist({ meta: { [key]: value } }),
    setDraft: (draft) => {
      set({ carnetDraft: draft });
      persist({ meta: { carnetDraft: draft ?? undefined } });
    },
    fail: (code, message) => {
      throw new StoreError(code, message);
    },
  }),

  init() {
    if (!initPromise) initPromise = doInit();
    return initPromise;
  },

  refreshNow() {
    const st = get();
    if (!st.ready) return;
    commit({});
  },

  flush() {
    return queue;
  },

  // ── profil et plan ──

  completeOnboarding(input) {
    const st = get();
    if (st.profile) throw new StoreError('invalid', "L'inscription est déjà faite. Utilise updateProfile.");
    const now = getNow();
    let profile: Profile;
    try {
      profile = newProfile(input, now);
    } catch (e) {
      throw new StoreError('invalid', e instanceof Error ? e.message : 'Réponses invalides.');
    }
    const collection = createCollection({
      installSalt: profile.installSalt,
      firstDay: profile.firstDay,
      cutoffMin: profile.cutoffMin,
      tz: profile.tz,
      catalogVersion: CATALOG.version,
    });
    commit({ profile, collection }, { profile }, now);
    return profile;
  },

  updateProfile(patch) {
    const c = need();
    const p = { ...c.profile };
    const tl = timelineAt(get(), c.now);
    if (patch.baseline !== undefined && patch.baseline !== p.baseline) {
      if ((tl?.followedTotal ?? 0) >= BASELINE_LOCK_DAYS) {
        return { ok: false, reason: `Ta consommation de départ est verrouillée après ${BASELINE_LOCK_DAYS} jours suivis.` };
      }
      if (!(patch.baseline >= 1 && patch.baseline <= 60)) return { ok: false, reason: 'Cigarettes par jour : entre 1 et 60.' };
      p.baseline = Math.round(patch.baseline);
      p.target = Math.min(p.target, p.baseline);
    }
    if (patch.target !== undefined && patch.target !== p.target) {
      if (patch.target > p.target) return { ok: false, reason: "L'objectif peut être abaissé à tout moment, mais pas relevé (réinitialise pour repartir)." };
      if (patch.target < 0) return { ok: false, reason: "L'objectif ne peut pas être négatif." };
      p.target = Math.round(patch.target);
    }
    if (patch.cutoffMin !== undefined) {
      if (!(patch.cutoffMin >= 0 && patch.cutoffMin <= 719)) return { ok: false, reason: 'Fin de journée : entre 00:00 et 11:59.' };
      p.cutoffMin = Math.round(patch.cutoffMin);
    }
    if (patch.wakeMin !== undefined) {
      if (!(patch.wakeMin >= 0 && patch.wakeMin <= 1439)) return { ok: false, reason: 'Heure de réveil invalide.' };
      p.wakeMin = Math.round(patch.wakeMin);
    }
    if (patch.goalMode !== undefined) p.goalMode = patch.goalMode;
    if (patch.stopDay !== undefined) p.stopDay = patch.stopDay;
    if (p.goalMode === 'stop' && !p.stopDay) return { ok: false, reason: "Arrêt total : choisis une date d'arrêt." };
    if (patch.planWeeks !== undefined) {
      if (![8, 10, 12].includes(patch.planWeeks)) return { ok: false, reason: 'Le plan dure 8, 10 ou 12 semaines.' };
      p.planWeeks = patch.planWeeks;
    }
    if (patch.name !== undefined) p.name = patch.name.trim();
    if (patch.reason !== undefined) p.reason = patch.reason;
    if (patch.packPrice !== undefined) p.packPrice = Math.max(0, patch.packPrice);
    if (patch.packSize !== undefined) p.packSize = Math.max(1, Math.round(patch.packSize));
    if (patch.timerMode !== undefined) p.timerMode = patch.timerMode;
    if (patch.firstDelay !== undefined) {
      if (patch.firstDelay === null) delete p.firstDelay;
      else if (isFirstDelay(patch.firstDelay)) p.firstDelay = patch.firstDelay;
      else return { ok: false, reason: 'Réponse inconnue.' };
    }
    if (patch.breathingPattern !== undefined) {
      const bp = patch.breathingPattern;
      const nums = [bp.inhale, bp.holdIn ?? 0, bp.exhale, bp.holdOut ?? 0];
      if (!nums.every((n) => Number.isFinite(n) && n >= 0 && n <= 8)) return { ok: false, reason: 'Chaque temps de respiration va de 0 à 8 secondes.' };
      if (normalizePattern(bp).inhale + normalizePattern(bp).exhale < 1) return { ok: false, reason: 'Il faut au moins une inspiration ou une expiration.' };
      p.breathingPattern = toStoredPattern(bp);
    }
    commit({ profile: p }, { profile: p });
    return { ok: true };
  },

  holdPlanStep(days = 7) {
    const c = need();
    if (c.profile.goalMode !== 'reduction') throw new StoreError('invalid', "Rester sur un palier n'existe qu'en réduction.");
    const p: Profile = { ...c.profile, holds: [...c.profile.holds, { from: c.today, days: Math.max(1, Math.round(days)) }] };
    commit({ profile: p }, { profile: p });
  },

  resumePlan() {
    const c = need();
    const tl = timelineAt(get(), c.now);
    if (!tl || tl.holdRemaining === 0) return;
    const holds = c.profile.holds.map((h) => {
      const used = tl.days.filter((d) => d.followed && d.dayKey >= h.from).length;
      return h.from <= c.today && used < h.days ? { ...h, days: Math.max(1, used) } : h;
    });
    const p: Profile = { ...c.profile, holds };
    commit({ profile: p }, { profile: p });
  },

  // ── cigarettes ──

  logSmoke(opts = {}) {
    const c = need();
    const ts = opts.ts ?? c.now;
    if (ts > c.now + 60_000) throw new StoreError('future_day', "Cette heure n'est pas encore arrivée.");
    const dayKey = dayKeyForProfile(c.profile, ts);
    checkDay(dayKey, c);
    const context = cleanContext(opts.context);
    const smoke: Smoke = {
      id: randomId('sm_'),
      ts,
      dayKey,
      trigger: opts.trigger,
      source: dayKey < c.today ? 'rattrapage' : 'live',
      createdAt: c.now,
      portion: portionArg(opts.portion),
      ...(context ? { context } : {}),
    };
    commit({ journal: { ...c.journal, smokes: [...c.journal.smokes, smoke] } }, { smokes: { put: [smoke] } });
    return smoke.id;
  },

  undoSmoke(id) {
    return get().deleteSmoke(id);
  },

  addSmokeAt(dayKey, hhmm, trigger, extra = {}) {
    const c = need();
    checkDay(dayKey, c);
    let ts: number;
    try {
      ts = tsAtClock(dayKey, hhmm, c.profile.cutoffMin, c.profile.tz);
    } catch {
      throw new StoreError('invalid', 'Heure invalide.');
    }
    if (ts > c.now + 60_000) throw new StoreError('future_day', "Cette heure n'est pas encore arrivée.");
    const context = cleanContext(extra.context);
    const smoke: Smoke = {
      id: randomId('sm_'),
      ts,
      dayKey,
      trigger,
      source: dayKey < c.today ? 'rattrapage' : 'live',
      createdAt: c.now,
      portion: portionArg(extra.portion),
      ...(context ? { context } : {}),
    };
    commit({ journal: { ...c.journal, smokes: [...c.journal.smokes, smoke] } }, { smokes: { put: [smoke] } });
    return smoke.id;
  },

  addSmokesInRange(dayKey, from, to, n, extra = {}) {
    const c = need();
    checkDay(dayKey, c);
    if (!Number.isInteger(n) || n < 1 || n > 60) throw new StoreError('invalid', 'Nombre de cigarettes : entre 1 et 60.');
    let times: number[];
    try {
      times = spreadInRange(dayKey, from, to, n, c.profile.cutoffMin, c.profile.tz);
    } catch {
      throw new StoreError('invalid', 'Heures invalides.');
    }
    const portion = portionArg(extra.portion);
    const rows: Smoke[] = times
      .filter((ts) => ts <= c.now + 60_000)
      .map((ts) => ({ id: randomId('sm_'), ts, dayKey, source: dayKey < c.today ? 'rattrapage' : 'live', createdAt: c.now, portion }));
    if (rows.length === 0) throw new StoreError('future_day', "Ces heures ne sont pas encore arrivées.");
    commit({ journal: { ...c.journal, smokes: [...c.journal.smokes, ...rows] } }, { smokes: { put: rows } });
    return rows.map((r) => r.id);
  },

  editSmoke(id, patch) {
    const c = need();
    const s = c.journal.smokes.find((x) => x.id === id);
    if (!s) throw new StoreError('not_found', 'Cigarette introuvable.');
    checkDay(s.dayKey, c);
    let ts = s.ts;
    if (patch.hhmm !== undefined) {
      try {
        ts = tsAtClock(s.dayKey, patch.hhmm, c.profile.cutoffMin, c.profile.tz);
      } catch {
        throw new StoreError('invalid', 'Heure invalide.');
      }
      if (ts > c.now + 60_000) throw new StoreError('future_day', "Cette heure n'est pas encore arrivée.");
    }
    const next: Smoke = { ...s, ts, trigger: patch.trigger === null ? undefined : (patch.trigger ?? s.trigger) };
    if (patch.trigger === null) delete next.trigger;
    if (patch.portion !== undefined) next.portion = portionArg(patch.portion);
    if (patch.context !== undefined) {
      const ctx = mergeContext(s.context, patch.context);
      if (ctx) next.context = ctx;
      else delete next.context;
    }
    commit({ journal: { ...c.journal, smokes: c.journal.smokes.map((x) => (x.id === id ? next : x)) } }, { smokes: { put: [next] } });
  },

  deleteSmoke(id) {
    const c = need();
    const s = c.journal.smokes.find((x) => x.id === id);
    if (!s) return false;
    checkDay(s.dayKey, c);
    commit({ journal: { ...c.journal, smokes: c.journal.smokes.filter((x) => x.id !== id) } }, { smokes: { del: [id] } });
    return true;
  },

  // ── jours ──

  setDayStatus(dayKey, status) {
    const c = need();
    checkDay(dayKey, c);
    const old = dayRecord(get(), dayKey);
    const rec: DayRecord = { ...(old ?? { dayKey }), dayKey, status, updatedAt: c.now };
    if (status === 'suivi') {
      delete rec.closedAt;
      delete rec.budgetAtClose;
    }
    const hadReview = c.journal.reviews.some((r) => r.dayKey === dayKey);
    const reopen = status === 'suivi' && hadReview;
    commit(
      {
        journal: {
          ...c.journal,
          days: upsert(c.journal.days, rec, (d) => d.dayKey === dayKey),
          reviews: reopen ? c.journal.reviews.filter((r) => r.dayKey !== dayKey) : c.journal.reviews,
        },
      },
      { days: { put: [rec] }, reviews: reopen ? { del: [dayKey] } : undefined },
    );
  },

  closeDay(dayKey, opts = {}) {
    const c = need();
    const key = dayKey ?? c.today;
    checkDay(key, c);
    const tl = timelineAt(get(), c.now);
    const facts = tl?.byKey.get(key);
    if (facts?.off) throw new StoreError('invalid', 'Ce jour est mis de côté (off). Remets-le en suivi pour faire un bilan.');
    const review: EveningReview = { dayKey: key, ts: c.now, mood: opts.mood ?? null, note: opts.note, count: facts?.count ?? 0 };
    const rec: DayRecord = { dayKey: key, status: 'clos', closedAt: c.now, budgetAtClose: facts?.budget ?? null, updatedAt: c.now };
    commit(
      {
        journal: {
          ...c.journal,
          reviews: upsert(c.journal.reviews, review, (r) => r.dayKey === key),
          days: upsert(c.journal.days, rec, (d) => d.dayKey === key),
        },
      },
      { reviews: { put: [review] }, days: { put: [rec] } },
    );
    return review;
  },

  // ── envies et respiration ──

  startCraving(trigger) {
    need();
    const a: ActiveCraving = { id: randomId('cv_'), startedAt: getNow(), trigger };
    set({ activeCraving: a });
    persist({ meta: { activeCraving: a } });
    return a.id;
  },

  finishCraving(outcome, trigger, opts = {}) {
    const c = need();
    const a = get().activeCraving ?? { id: randomId('cv_'), startedAt: c.now, trigger: undefined };
    const durationSec = Math.max(0, Math.round(opts.durationSec ?? (c.now - a.startedAt) / 1000));
    const dayKey = dayKeyForProfile(c.profile, a.startedAt);
    const trig = trigger ?? a.trigger;
    const smokes = [...c.journal.smokes];
    const put: Smoke[] = [];
    let smokeId: string | undefined;
    const context = cleanContext(opts.context);
    if (outcome === 'smoked') {
      const sdk = dayKeyForProfile(c.profile, c.now);
      const sm: Smoke = {
        id: randomId('sm_'),
        ts: c.now,
        dayKey: sdk,
        trigger: trig,
        source: 'live',
        createdAt: c.now,
        portion: portionArg(opts.portion),
        ...(context ? { context } : {}),
      };
      smokes.push(sm);
      put.push(sm);
      smokeId = sm.id;
    }
    const activities = [...new Set((opts.activities ?? []).filter((x) => typeof x === 'string' && x.length > 0))];
    const craving: Craving = {
      id: a.id,
      dayKey,
      startedAt: a.startedAt,
      durationSec,
      outcome,
      trigger: trig,
      smokeId,
      ...(context ? { context } : {}),
      ...(activities.length ? { activities } : {}),
    };
    set({ activeCraving: null });
    commit(
      { journal: { ...c.journal, smokes, cravings: upsert(c.journal.cravings, craving, (x) => x.id === craving.id) } },
      { cravings: { put: [craving] }, smokes: put.length ? { put } : undefined, meta: { activeCraving: undefined } },
    );
    return { cravingId: craving.id, smokeId, durationSec };
  },

  setCravingTrigger(cravingId, trigger) {
    const c = need();
    const cv = c.journal.cravings.find((x) => x.id === cravingId);
    if (!cv) throw new StoreError('not_found', 'Envie introuvable.');
    const next: Craving = { ...cv, trigger: trigger ?? undefined };
    if (trigger === null) delete next.trigger;
    commit({ journal: { ...c.journal, cravings: c.journal.cravings.map((x) => (x.id === cravingId ? next : x)) } }, { cravings: { put: [next] } });
  },

  setCravingContext(cravingId, patch) {
    const c = need();
    const cv = c.journal.cravings.find((x) => x.id === cravingId);
    if (!cv) throw new StoreError('not_found', 'Envie introuvable.');
    const next: Craving = { ...cv };
    const ctx = mergeContext(cv.context, patch);
    if (ctx) next.context = ctx;
    else delete next.context;
    commit({ journal: { ...c.journal, cravings: c.journal.cravings.map((x) => (x.id === cravingId ? next : x)) } }, { cravings: { put: [next] } });
  },

  cancelCraving() {
    set({ activeCraving: null });
    persist({ meta: { activeCraving: undefined } });
  },

  logBreathing(opts) {
    const c = need();
    if (!(opts.durationSec >= 0)) throw new StoreError('invalid', 'Durée invalide.');
    const b: BreathingSession = {
      id: randomId('br_'),
      dayKey: c.today,
      ts: c.now,
      durationSec: Math.round(opts.durationSec),
      // Rythme enregistré tel que vécu (retenues comprises) ; les anciennes séances `{ inhale, exhale }` restent valides.
      pattern: toStoredPattern(opts.pattern ?? c.profile.breathingPattern),
      cravingId: opts.cravingId,
    };
    commit({ journal: { ...c.journal, breathing: [...c.journal.breathing, b] } }, { breathing: { put: [b] } });
    return b.id;
  },

  // ── collection ──

  chooseEgg(offerId = 'auto') {
    const c = need();
    try {
      const out = evaluator.chooseEgg(c.collection, offerId, c.now);
      commit({ collection: out.state });
    } catch (e) {
      throw new StoreError('egg', e instanceof Error ? e.message : 'Impossible de choisir cet œuf.');
    }
  },

  hatch() {
    const c = need();
    let out;
    try {
      out = evaluator.hatchEgg(c.collection, c.now);
    } catch (e) {
      throw new StoreError('egg', e instanceof Error ? e.message : "L'œuf n'est pas prêt.");
    }
    const created = out.results.find((r) => r.kind === 'creature_unlocked');
    const outfit = out.results.find((r) => r.kind === 'outfit_unlocked');
    commit({ collection: out.state });
    if (created && created.kind === 'creature_unlocked') return { kind: 'creature', creatureId: created.creatureId };
    if (outfit && outfit.kind === 'outfit_unlocked') return { kind: 'outfit', outfitId: outfit.outfitId };
    throw new StoreError('egg', "L'œuf était vide.");
  },

  chooseDayQuest(questId) {
    const c = need();
    try {
      const out = evaluator.chooseQuest(c.collection, questId, c.now);
      commit({ collection: out.state });
    } catch (e) {
      throw new StoreError('quest', e instanceof Error ? e.message : 'Quête indisponible.');
    }
  },

  setTodayLook(look) {
    const c = need();
    const owns = (id: string) => id === 'none' || !!c.collection.outfits[id];
    if (!c.collection.creatures[look.form.creatureId]) throw new StoreError('locked', "Tu n'as pas encore cette créature.");
    if (![look.hat, look.face, look.neck, look.held].every(owns)) throw new StoreError('locked', "Tu n'as pas encore cette tenue.");
    commit({ collection: withLook(c.collection, c.today, look) });
  },

  pinLook(look) {
    const c = need();
    const l = look ?? c.collection.looks[c.today];
    if (!l) throw new StoreError('not_found', 'Pas de look à épingler.');
    commit({ collection: { ...c.collection, favoriteLook: l } });
  },

  unpinLook() {
    const c = need();
    const col = { ...c.collection };
    delete col.favoriteLook;
    commit({ collection: col });
  },

  markSeen(creatureId) {
    const c = need();
    const o = c.collection.creatures[creatureId];
    if (!o || o.revealedAt !== undefined) return;
    commit({ collection: { ...c.collection, creatures: { ...c.collection.creatures, [creatureId]: { ...o, revealedAt: c.now } } } });
  },

  ackCelebration(id) {
    const c = need();
    const cel = c.collection.celebrations.find((x) => x.id === id);
    if (!cel) return;
    let creatures = c.collection.creatures;
    if ((cel.kind === 'creature' || cel.kind === 'evolution') && creatures[cel.creatureId]?.revealedAt === undefined) {
      creatures = { ...creatures, [cel.creatureId]: { ...creatures[cel.creatureId], revealedAt: c.now } };
    }
    commit({ collection: { ...c.collection, creatures, celebrations: c.collection.celebrations.filter((x) => x.id !== id) } });
  },

  ackAllCelebrations() {
    const c = need();
    let creatures = c.collection.creatures;
    for (const cel of c.collection.celebrations) {
      if ((cel.kind === 'creature' || cel.kind === 'evolution') && creatures[cel.creatureId]?.revealedAt === undefined) {
        creatures = { ...creatures, [cel.creatureId]: { ...creatures[cel.creatureId], revealedAt: c.now } };
      }
    }
    commit({ collection: { ...c.collection, creatures, celebrations: [] } });
  },

  // ── sauvegarde ──

  async exportBackup() {
    await queue;
    const now = getNow();
    const backup = buildBackup(snapshotOf(get()), now, CATALOG.version);
    const day = get().profile ? dayKeyForProfile(get().profile as Profile, now) : new Date(now).toISOString().slice(0, 10);
    return { filename: `nuageou-sauvegarde-${day}.json`, json: JSON.stringify(backup, null, 2), backup };
  },

  markBackedUp(ts) {
    const at = ts ?? getNow();
    set({ lastBackupAt: at, backupSnoozeUntil: null });
    persist({ meta: { lastBackupAt: at, backupSnoozeUntil: undefined } });
  },

  snoozeBackupReminder(days = 3) {
    const until = getNow() + Math.max(1, days) * 86_400_000;
    set({ backupSnoozeUntil: until });
    persist({ meta: { backupSnoozeUntil: until } });
  },

  async requestPersistence() {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        const granted = await navigator.storage.persist();
        set({ persisted: granted });
        return granted;
      }
    } catch {
      /* ignoré : le navigateur ne sait pas répondre */
    }
    const known = await readPersisted();
    set({ persisted: known });
    return known;
  },

  async importBackup(input, mode) {
    let payload: unknown = input;
    try {
      if (typeof Blob !== 'undefined' && input instanceof Blob) payload = await input.text();
    } catch {
      return { ok: false, mode, errors: ['Impossible de lire ce fichier.'] };
    }
    const v = validateBackup(payload);
    if (!v.ok) return { ok: false, mode, errors: v.errors };
    await queue;
    const st = get();
    const now = getNow();
    const next = mode === 'replace' || !st.profile ? snapshotFromBackup(v.backup) : mergeSnapshots(snapshotOf(st), v.backup);
    // Les petites valeurs techniques de cet appareil (date de dernière sauvegarde…) ne font pas partie de la sauvegarde.
    next.meta = { ...(st.lastBackupAt !== null ? { lastBackupAt: st.lastBackupAt } : {}), ...(st.backupSnoozeUntil !== null ? { backupSnoozeUntil: st.backupSnoozeUntil } : {}) };
    if (repo) {
      try {
        await repo.replaceAll(next);
      } catch (e) {
        return { ok: false, mode, errors: [`Écriture impossible : ${e instanceof Error ? e.message : String(e)}`] };
      }
    }
    // État mémoire puis réévaluation (idempotente) de toute l'histoire.
    useApp.setState({ activeCraving: null, carnetDraft: null });
    let collection = next.collection;
    if (next.profile && !collection) {
      collection = createCollection({
        installSalt: next.profile.installSalt,
        firstDay: next.profile.firstDay,
        cutoffMin: next.profile.cutoffMin,
        tz: next.profile.tz,
        catalogVersion: CATALOG.version,
      });
    }
    commit({ profile: next.profile ?? undefined, journal: next.journal, collection, wellbeing: wellbeingOf(next), sugar: sugarOf(next) }, {}, now);
    if (!next.profile) useApp.setState({ profile: null, collection: null });
    return {
      ok: true,
      mode,
      errors: [],
      counts: {
        smokes: next.journal.smokes.length,
        days: next.journal.days.length,
        cravings: next.journal.cravings.length,
        breathing: next.journal.breathing.length,
        reviews: next.journal.reviews.length,
        creatures: Object.keys(next.collection?.creatures ?? {}).length,
        outings: wellbeingOf(next).outings.length,
        episodes: wellbeingOf(next).episodes.length,
        carnet: wellbeingOf(next).carnet.length,
        ladder: wellbeingOf(next).ladder.length,
        sugar: sugarOf(next).entries.length,
      },
    };
  },

  async resetAll() {
    await queue;
    if (repo) await repo.replaceAll({ profile: null, collection: null, journal: initialJournal(), wellbeing: emptyWellbeing(), sugar: emptySugar(), meta: {} });
    useApp.setState({
      profile: null,
      collection: null,
      journal: initialJournal(),
      wellbeing: emptyWellbeing(),
      sugar: emptySugar(),
      carnetDraft: null,
      activeCraving: null,
      pendingCelebrations: [],
      lastBackupAt: null,
      backupSnoozeUntil: null,
      rev: ++revCounter,
      now: getNow(),
    });
  },
}));

/** Remet le module à zéro (tests uniquement). */
export function resetStoreForTests(): void {
  repo = null;
  queue = Promise.resolve();
  initPromise = null;
  if (dayTimer) clearTimeout(dayTimer);
  dayTimer = null;
  useApp.setState({
    ready: false,
    error: null,
    profile: null,
    journal: initialJournal(),
    collection: null,
    wellbeing: emptyWellbeing(),
    sugar: emptySugar(),
    carnetDraft: null,
    pendingCelebrations: [],
    activeCraving: null,
    migration: null,
    lastBackupAt: null,
    backupSnoozeUntil: null,
    persisted: null,
    storageMode: 'idb',
    storageWarning: null,
    rev: ++revCounter,
  });
}

// Utilitaires pratiques pour les écrans.
export { addDays, clockOf, diffDays };

// ───────────── Hooks React ─────────────
// Ils renvoient des objets mémoïsés : stables tant que les données et l'instant ne changent pas.

/** Instant courant qui avance tout seul toutes les `periodMs` (0 = jamais, suit seulement le store). */
export function useClock(periodMs = 0): number {
  const storeNow = useApp((s) => s.now);
  const [tick, setTick] = useState<number | null>(null);
  useEffect(() => {
    if (!periodMs) return;
    const id = setInterval(() => setTick(getNow()), periodMs);
    return () => clearInterval(id);
  }, [periodMs]);
  return tick !== null && tick > storeNow ? tick : storeNow;
}

/** Vue de l'accueil. `tickMs` > 0 la recalcule régulièrement (compte à rebours de fenêtre). */
export function useToday(tickMs = 0): TodayView | null {
  const rev = useApp((s) => s.rev);
  const now = useClock(tickMs);
  return useMemo(() => selectToday(useApp.getState(), now), [rev, now]);
}

/** Détail d'un jour logique (journal). */
export function useDay(dayKey: DayKey): DayView | null {
  const rev = useApp((s) => s.rev);
  return useMemo(() => selectDay(useApp.getState(), dayKey), [rev, dayKey]);
}

/** Statistiques d'une plage. */
export function useStats(range: StatsRange = '30d'): StatsResult | null {
  const rev = useApp((s) => s.rev);
  const now = useApp((s) => s.now);
  const key = typeof range === 'string' ? range : `${range.from}_${range.to}`;
  return useMemo(() => selectStats(useApp.getState(), range, now), [rev, now, key]);
}

/** « Pourquoi je fume » : constats, graphiques et idées d'une plage. */
export function useInsights(range: StatsRange = '30d'): InsightsResult | null {
  const rev = useApp((s) => s.rev);
  const now = useApp((s) => s.now);
  const key = typeof range === 'string' ? range : `${range.from}_${range.to}`;
  return useMemo(() => selectInsights(useApp.getState(), range, now), [rev, now, key]);
}

/** Le Nuagédex, l'œuf et la garde-robe. */
export function useCollection(): CollectionView | null {
  const rev = useApp((s) => s.rev);
  const now = useApp((s) => s.now);
  return useMemo(() => selectCollection(useApp.getState(), now), [rev, now]);
}

/** Souffle du jour (look, humeur, aperçu). */
export function useSouffle(): SouffleView | null {
  const rev = useApp((s) => s.rev);
  const now = useApp((s) => s.now);
  return useMemo(() => selectSouffleOfTheDay(useApp.getState(), now), [rev, now]);
}

/** Les 8 paliers et l'objectif. */
export function usePath(): PathView | null {
  const rev = useApp((s) => s.rev);
  const now = useApp((s) => s.now);
  return useMemo(() => selectPath(useApp.getState(), now), [rev, now]);
}

/** Jours d'usage minimum avant de rappeler la sauvegarde, et ancienneté (jours) de la dernière sauvegarde qui déclenche le rappel. */
export const BACKUP_MIN_USE_DAYS = 7;
export const BACKUP_STALE_DAYS = 14;

/** Faut-il rappeler (discrètement) de faire une sauvegarde ? Plus de 7 jours d'usage et aucune sauvegarde depuis 14 jours. */
export function selectBackupDue(st: Pick<AppState, 'profile' | 'lastBackupAt' | 'backupSnoozeUntil' | 'ready'>, now: number): boolean {
  if (!st.ready || !st.profile) return false;
  if (st.backupSnoozeUntil !== null && now < st.backupSnoozeUntil) return false;
  const used = diffDays(st.profile.firstDay, dayKeyForProfile(st.profile, now));
  if (used <= BACKUP_MIN_USE_DAYS) return false;
  return st.lastBackupAt === null || now - st.lastBackupAt >= BACKUP_STALE_DAYS * 86_400_000;
}

/** Vrai quand le rappel de sauvegarde doit s'afficher. */
export function useBackupDue(): boolean {
  const profile = useApp((s) => s.profile);
  const ready = useApp((s) => s.ready);
  const lastBackupAt = useApp((s) => s.lastBackupAt);
  const backupSnoozeUntil = useApp((s) => s.backupSnoozeUntil);
  const now = useApp((s) => s.now);
  return selectBackupDue({ profile, ready, lastBackupAt, backupSnoozeUntil }, now);
}

/** Cases du calendrier d'un mois « YYYY-MM ». */
export function useCalendar(month: string): CalendarCell[] {
  const rev = useApp((s) => s.rev);
  return useMemo(() => selectCalendar(useApp.getState(), month), [rev, month]);
}

// ───────────── Vue du module Sucre ─────────────

export type { SugarActions, SugarAddInput, SugarSettingsPatch } from './sugar';
export type { SugarDayView, SugarStatus } from '../engine';

export interface SugarView {
  day: SugarDayView;
  week: Array<{ dayKey: DayKey; total: number; status: SugarStatus }>;
  message: string;
  presets: typeof SUGAR_PRESETS;
}

/** Vue du module Sucre pour aujourd'hui (null sans profil). Mémoïsée : même référence tant que les données ne changent pas. */
export function useSugar(): SugarView | null {
  const profile = useApp((s) => s.profile);
  const sugar = useApp((s) => s.sugar);
  const now = useApp((s) => s.now);
  return useMemo(() => {
    if (!profile) return null;
    const today = dayKeyForProfile(profile, now);
    const day = sugarDay(sugar, today);
    return { day, week: sugarWeek(sugar, today), message: sugarMessage(day), presets: SUGAR_PRESETS };
  }, [profile, sugar, now]);
}
