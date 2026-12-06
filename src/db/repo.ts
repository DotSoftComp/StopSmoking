/**
 * Accès aux données : Dexie (IndexedDB) avec repli en mémoire si IndexedDB est indisponible (mode privé…).
 * Toute écriture passe par `commit(mutation)` : une transaction atomique unique.
 */
import Dexie, { type Table } from 'dexie';
import type { BreathingSession, CollectionState, Craving, DayKey, DayRecord, EveningReview, Journal, Profile, Smoke } from '../engine/types';
import {
  cleanSettings,
  emptyWellbeing,
  type AnxietyEpisode,
  type CarnetEntry,
  type CheckIn,
  type LadderItem,
  type Outing,
  type Wellbeing,
  type WellbeingSettings,
} from '../engine/wellbeing';
import { cleanSugarSettings, emptySugar, type Sugar, type SugarEntry, type SugarSettings } from '../engine/sugar';

/**
 * Version du schéma de base (Dexie).
 * v1 : schéma d'origine. v2 : `portion` sur les cigarettes (1 par défaut), contexte facultatif des cigarettes et des
 * envies, retenues de respiration (le rythme 5-5 jamais choisi devient 5-2-5).
 * v3 : module « Sorties » (échelle, sorties, épisodes, carnet, check-ins) dans de NOUVELLES tables ; aucune table
 * existante n'est modifiée et aucune donnée n'est réécrite (migration purement additive).
 * v4 : module « Sucre » (ajouts de sucre) dans UNE nouvelle table ; réglages dans la table meta. Migration additive.
 */
export const DB_SCHEMA_VERSION = 4;

/** Clé de la table meta qui porte les réglages du module Sorties (ils voyagent avec la sauvegarde). */
export const WELLBEING_SETTINGS_KEY = 'wellbeing.settings';
/** Clé de la table meta qui porte les réglages du module Sucre. */
export const SUGAR_SETTINGS_KEY = 'sugar.settings';

/** Tout ce qui est stocké. */
export interface Snapshot {
  profile: Profile | null;
  collection: CollectionState | null;
  journal: Journal;
  /** Module « Sorties » (absent = vide). Lire avec `wellbeingOf`. */
  wellbeing?: Wellbeing;
  /** Module « Sucre » (absent = vide). Lire avec `sugarOf`. */
  sugar?: Sugar;
  /** Petites valeurs techniques (migration v1, envie en cours…). */
  meta: Record<string, unknown>;
}

/** Le module Sorties d'un instantané (vide s'il est absent, comme dans un instantané d'avant la v3). */
export const wellbeingOf = (s: Pick<Snapshot, 'wellbeing'>): Wellbeing => s.wellbeing ?? emptyWellbeing();

/** Le module Sucre d'un instantané (vide s'il est absent, comme dans un instantané d'avant la v4). */
export const sugarOf = (s: Pick<Snapshot, 'sugar'>): Sugar => s.sugar ?? emptySugar();

/** Une écriture atomique : lignes à ajouter/remplacer (`put`) et à supprimer (`del`). */
export interface Mutation {
  profile?: Profile;
  collection?: CollectionState;
  smokes?: { put?: Smoke[]; del?: string[] };
  days?: { put?: DayRecord[]; del?: DayKey[] };
  cravings?: { put?: Craving[]; del?: string[] };
  breathing?: { put?: BreathingSession[]; del?: string[] };
  reviews?: { put?: EveningReview[]; del?: DayKey[] };
  ladder?: { put?: LadderItem[]; del?: string[] };
  outings?: { put?: Outing[]; del?: string[] };
  episodes?: { put?: AnxietyEpisode[]; del?: string[] };
  carnet?: { put?: CarnetEntry[]; del?: string[] };
  checkins?: { put?: CheckIn[]; del?: DayKey[] };
  /** Module Sucre : ajouts à écrire ou supprimer, réglages (remplacés d'un bloc). */
  sugar?: { put?: SugarEntry[]; del?: string[]; settings?: SugarSettings };
  /** Réglages du module Sorties (remplacés d'un bloc). */
  settings?: WellbeingSettings;
  /** Clés meta à écrire (valeur `undefined` = supprimer). */
  meta?: Record<string, unknown>;
}

/** Accès aux données, indépendant du moteur de stockage. */
export interface Repo {
  mode: 'idb' | 'memory';
  /** Raison du repli en mémoire, le cas échéant. */
  warning?: string;
  load(): Promise<Snapshot>;
  commit(m: Mutation): Promise<void>;
  /** Remplace tout le contenu en une transaction (import « remplacer », réinitialisation). */
  replaceAll(s: Snapshot): Promise<void>;
}

export const emptySnapshot = (): Snapshot => ({
  profile: null,
  collection: null,
  journal: { smokes: [], days: [], cravings: [], breathing: [], reviews: [] },
  wellbeing: emptyWellbeing(),
  sugar: emptySugar(),
  meta: {},
});

// ───────────── Dexie ─────────────

interface CollectionRow extends CollectionState {
  id: 'main';
}
interface MetaRow {
  key: string;
  value: unknown;
}

/** Base Dexie « nuageou ». */
export class NuageouDB extends Dexie {
  profile!: Table<Profile, string>;
  smokes!: Table<Smoke, string>;
  days!: Table<DayRecord, string>;
  cravings!: Table<Craving, string>;
  breathing!: Table<BreathingSession, string>;
  reviews!: Table<EveningReview, string>;
  ladder!: Table<LadderItem, string>;
  outings!: Table<Outing, string>;
  episodes!: Table<AnxietyEpisode, string>;
  carnet!: Table<CarnetEntry, string>;
  checkins!: Table<CheckIn, string>;
  sugar!: Table<SugarEntry, string>;
  collection!: Table<CollectionRow, string>;
  meta!: Table<MetaRow, string>;

  constructor(name = 'nuageou') {
    super(name);
    // Schéma v1 : inchangé (ne jamais le modifier : il décrit les bases déjà installées).
    const stores = {
      profile: 'id',
      smokes: 'id, dayKey, ts',
      days: 'dayKey',
      cravings: 'id, dayKey',
      breathing: 'id, dayKey',
      reviews: 'dayKey',
      collection: 'id',
      meta: 'key',
    };
    this.version(1).stores(stores);
    // Schéma v2 : mêmes tables et mêmes index (les nouveaux champs ne sont pas indexés), données mises à niveau sans perte.
    this.version(2)
      .stores(stores)
      .upgrade(async (tx) => {
        await tx.table('smokes').toCollection().modify((s: { portion?: unknown }) => {
          if (s.portion === undefined) s.portion = 1;
        });
        await tx.table('profile').toCollection().modify((p: { breathingPattern?: { inhale?: number; holdIn?: number; holdOut?: number; exhale?: number } }) => {
          const b = p.breathingPattern;
          // Le rythme 5-5 d'origine n'a jamais été choisi par la personne (l'écran ne le mémorisait pas) : on passe au 5-2-5.
          if (b && b.inhale === 5 && b.exhale === 5 && b.holdIn === undefined && b.holdOut === undefined) p.breathingPattern = { inhale: 5, holdIn: 2, exhale: 5 };
        });
      });
    // Schéma v3 : cinq NOUVELLES tables pour le module Sorties. Les tables existantes ne sont pas redéclarées (Dexie les
    // conserve telles quelles) et aucune ligne n'est réécrite : une base v2 s'ouvre en v3 sans toucher à ses données.
    this.version(3).stores({
      ladder: 'id, order',
      outings: 'id, dayKey, ts',
      episodes: 'id, dayKey, ts',
      carnet: 'id, dayKey, ts',
      checkins: 'dayKey',
    });
    // Schéma v4 : une NOUVELLE table pour les ajouts de sucre (réglages dans meta). Migration purement additive.
    this.version(4).stores({
      sugar: 'id, dayKey, ts',
    });
  }
}

class IdbRepo implements Repo {
  mode = 'idb' as const;
  constructor(private db: NuageouDB) {}

  async load(): Promise<Snapshot> {
    const db = this.db;
    const [profile, collection, smokes, days, cravings, breathing, reviews, ladder, outings, episodes, carnet, checkins, sugar, meta] = await Promise.all([
      db.profile.get('me'),
      db.collection.get('main'),
      db.smokes.toArray(),
      db.days.toArray(),
      db.cravings.toArray(),
      db.breathing.toArray(),
      db.reviews.toArray(),
      db.ladder.toArray(),
      db.outings.toArray(),
      db.episodes.toArray(),
      db.carnet.toArray(),
      db.checkins.toArray(),
      db.sugar.toArray(),
      db.meta.toArray(),
    ]);
    const metaObj = Object.fromEntries(meta.map((m) => [m.key, m.value]));
    const settings = cleanSettings(metaObj[WELLBEING_SETTINGS_KEY]);
    delete metaObj[WELLBEING_SETTINGS_KEY];
    const sugarSettings = cleanSugarSettings(metaObj[SUGAR_SETTINGS_KEY]);
    delete metaObj[SUGAR_SETTINGS_KEY];
    let col: CollectionState | null = null;
    if (collection) {
      const { id: _id, ...rest } = collection;
      void _id;
      col = rest as CollectionState;
    }
    return {
      profile: profile ?? null,
      collection: col,
      journal: { smokes, days, cravings, breathing, reviews },
      wellbeing: { ladder, outings, episodes, carnet, checkins, settings },
      sugar: { entries: sugar, settings: sugarSettings },
      meta: metaObj,
    };
  }

  async commit(m: Mutation): Promise<void> {
    const db = this.db;
    await db.transaction('rw', [db.profile, db.collection, db.smokes, db.days, db.cravings, db.breathing, db.reviews, db.ladder, db.outings, db.episodes, db.carnet, db.checkins, db.sugar, db.meta], async () => {
      if (m.profile) await db.profile.put(m.profile);
      if (m.collection) await db.collection.put({ ...m.collection, id: 'main' });
      if (m.smokes?.del?.length) await db.smokes.bulkDelete(m.smokes.del);
      if (m.smokes?.put?.length) await db.smokes.bulkPut(m.smokes.put);
      if (m.days?.del?.length) await db.days.bulkDelete(m.days.del);
      if (m.days?.put?.length) await db.days.bulkPut(m.days.put);
      if (m.cravings?.del?.length) await db.cravings.bulkDelete(m.cravings.del);
      if (m.cravings?.put?.length) await db.cravings.bulkPut(m.cravings.put);
      if (m.breathing?.del?.length) await db.breathing.bulkDelete(m.breathing.del);
      if (m.breathing?.put?.length) await db.breathing.bulkPut(m.breathing.put);
      if (m.reviews?.del?.length) await db.reviews.bulkDelete(m.reviews.del);
      if (m.reviews?.put?.length) await db.reviews.bulkPut(m.reviews.put);
      if (m.ladder?.del?.length) await db.ladder.bulkDelete(m.ladder.del);
      if (m.ladder?.put?.length) await db.ladder.bulkPut(m.ladder.put);
      if (m.outings?.del?.length) await db.outings.bulkDelete(m.outings.del);
      if (m.outings?.put?.length) await db.outings.bulkPut(m.outings.put);
      if (m.episodes?.del?.length) await db.episodes.bulkDelete(m.episodes.del);
      if (m.episodes?.put?.length) await db.episodes.bulkPut(m.episodes.put);
      if (m.carnet?.del?.length) await db.carnet.bulkDelete(m.carnet.del);
      if (m.carnet?.put?.length) await db.carnet.bulkPut(m.carnet.put);
      if (m.checkins?.del?.length) await db.checkins.bulkDelete(m.checkins.del);
      if (m.checkins?.put?.length) await db.checkins.bulkPut(m.checkins.put);
      if (m.sugar?.del?.length) await db.sugar.bulkDelete(m.sugar.del);
      if (m.sugar?.put?.length) await db.sugar.bulkPut(m.sugar.put);
      if (m.sugar?.settings) await db.meta.put({ key: SUGAR_SETTINGS_KEY, value: m.sugar.settings });
      if (m.settings) await db.meta.put({ key: WELLBEING_SETTINGS_KEY, value: m.settings });
      if (m.meta) {
        for (const [key, value] of Object.entries(m.meta)) {
          if (value === undefined) await db.meta.delete(key);
          else await db.meta.put({ key, value });
        }
      }
    });
  }

  async replaceAll(s: Snapshot): Promise<void> {
    const db = this.db;
    const w = wellbeingOf(s);
    await db.transaction('rw', [db.profile, db.collection, db.smokes, db.days, db.cravings, db.breathing, db.reviews, db.ladder, db.outings, db.episodes, db.carnet, db.checkins, db.sugar, db.meta], async () => {
      await Promise.all([
        db.profile.clear(),
        db.collection.clear(),
        db.smokes.clear(),
        db.days.clear(),
        db.cravings.clear(),
        db.breathing.clear(),
        db.reviews.clear(),
        db.ladder.clear(),
        db.outings.clear(),
        db.episodes.clear(),
        db.carnet.clear(),
        db.checkins.clear(),
        db.sugar.clear(),
        db.meta.clear(),
      ]);
      if (s.profile) await db.profile.put(s.profile);
      if (s.collection) await db.collection.put({ ...s.collection, id: 'main' });
      await db.smokes.bulkPut(s.journal.smokes);
      await db.days.bulkPut(s.journal.days);
      await db.cravings.bulkPut(s.journal.cravings);
      await db.breathing.bulkPut(s.journal.breathing);
      await db.reviews.bulkPut(s.journal.reviews);
      await db.ladder.bulkPut(w.ladder);
      await db.outings.bulkPut(w.outings);
      await db.episodes.bulkPut(w.episodes);
      await db.carnet.bulkPut(w.carnet);
      await db.checkins.bulkPut(w.checkins);
      const sg = sugarOf(s);
      await db.sugar.bulkPut(sg.entries);
      await db.meta.bulkPut([
        ...Object.entries(s.meta).map(([key, value]) => ({ key, value })),
        { key: WELLBEING_SETTINGS_KEY, value: w.settings },
        { key: SUGAR_SETTINGS_KEY, value: sg.settings },
      ]);
    });
  }
}

// ───────────── Repli en mémoire ─────────────

/** Stockage volatil : mêmes garanties de forme, rien n'est conservé après fermeture. */
export class MemoryRepo implements Repo {
  mode = 'memory' as const;
  private data: Snapshot = emptySnapshot();
  constructor(public warning?: string) {}

  async load(): Promise<Snapshot> {
    return structuredCloneJson(this.data);
  }

  async commit(m: Mutation): Promise<void> {
    const d = this.data;
    if (m.profile) d.profile = structuredCloneJson(m.profile);
    if (m.collection) d.collection = structuredCloneJson(m.collection);
    const apply = <T, K extends string | number>(list: T[], key: (t: T) => K, ch?: { put?: T[]; del?: K[] }) => {
      if (!ch) return list;
      const map = new Map<K, T>(list.map((x) => [key(x), x]));
      for (const k of ch.del ?? []) map.delete(k);
      for (const x of ch.put ?? []) map.set(key(x), structuredCloneJson(x));
      return [...map.values()];
    };
    d.journal.smokes = apply(d.journal.smokes, (s) => s.id, m.smokes);
    d.journal.days = apply(d.journal.days, (s) => s.dayKey, m.days);
    d.journal.cravings = apply(d.journal.cravings, (s) => s.id, m.cravings);
    d.journal.breathing = apply(d.journal.breathing, (s) => s.id, m.breathing);
    d.journal.reviews = apply(d.journal.reviews, (s) => s.dayKey, m.reviews);
    const w = (d.wellbeing = d.wellbeing ?? emptyWellbeing());
    w.ladder = apply(w.ladder, (s) => s.id, m.ladder);
    w.outings = apply(w.outings, (s) => s.id, m.outings);
    w.episodes = apply(w.episodes, (s) => s.id, m.episodes);
    w.carnet = apply(w.carnet, (s) => s.id, m.carnet);
    w.checkins = apply(w.checkins, (s) => s.dayKey, m.checkins);
    if (m.settings) w.settings = structuredCloneJson(m.settings);
    const sg = (d.sugar = d.sugar ?? emptySugar());
    sg.entries = apply(sg.entries, (e) => e.id, m.sugar);
    if (m.sugar?.settings) sg.settings = structuredCloneJson(m.sugar.settings);
    if (m.meta) for (const [k, v] of Object.entries(m.meta)) if (v === undefined) delete d.meta[k]; else d.meta[k] = v;
  }

  async replaceAll(s: Snapshot): Promise<void> {
    this.data = structuredCloneJson(s);
  }
}

function structuredCloneJson<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/**
 * Ouvre la base. Si IndexedDB est indisponible ou refuse d'écrire (navigation privée, quota…),
 * renvoie un dépôt en mémoire avec `warning` renseigné : le store l'expose via `storageMode`.
 */
export async function openRepo(opts: { dbName?: string; forceMemory?: boolean } = {}): Promise<Repo> {
  if (opts.forceMemory) return new MemoryRepo('Stockage en mémoire demandé.');
  if (typeof indexedDB === 'undefined') {
    return new MemoryRepo("IndexedDB n'est pas disponible : tes données ne seront pas conservées après la fermeture.");
  }
  try {
    const db = new NuageouDB(opts.dbName);
    await db.open();
    await db.meta.put({ key: 'probe', value: Date.now() });
    return new IdbRepo(db);
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    return new MemoryRepo(`Le stockage du navigateur est indisponible (${why}). Tes données ne seront pas conservées après la fermeture : pense à exporter une sauvegarde.`);
  }
}
