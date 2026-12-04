/**
 * Simulation jour par jour d'un parcours complet à travers le vrai pipeline (chronologie, évaluation, œufs).
 * Sert au test de cadence et au réglage des seuils du catalogue.
 */
import { CATALOG } from '../../src/data';
import {
  createCollection,
  createEvaluator,
  emptyJournal,
  mulberry32,
  newProfile,
  refresh,
  tsAtClock,
  addDays,
  type Catalog,
  type CollectionState,
  type Evaluator,
  type GoalMode,
  type Journal,
  type Profile,
  type Wellbeing,
} from '../../src/engine';

export interface SimOptions {
  seed: number;
  /** Cigarettes par jour au départ. */
  baseline?: number;
  goalMode?: GoalMode;
  planWeeks?: 8 | 10 | 12;
  days?: number;
  /** Jours (numérotés depuis 1) de mauvaise période : on dépasse le budget. */
  badRanges?: Array<[number, number]>;
  offDays?: number[];
  /** Jours où l'application n'est pas ouverte (oubli). */
  forgetRate?: number;
  /** Pause de palier : numéro du jour où l'on décide de « rester sur ce palier » (7 jours suivis). */
  holdOn?: number;
  /** Arrêt total : jour (numéroté) d'arrêt. */
  stopOn?: number;
  catalog?: Catalog;
  startDay?: string;
  /** Module « Sorties » utilisé : nombre moyen de sorties par semaine (faite 60 %, partielle 15 %, tentée 25 %). Défaut : module non utilisé. */
  outingsPerWeek?: number;
}

export interface SimResult {
  /** Nombre de créatures possédées à la fin de chaque jour (index 0 = jour 1). */
  counts: number[];
  profile: Profile;
  journal: Journal;
  collection: CollectionState;
  goalDay: number | null;
}

let uid = 0;
const id = (p: string) => `${p}${++uid}`;

/** Joue un parcours. L'utilisatrice honnête note tout, fait le bilan 80 % des jours, choisit et ouvre les œufs. */
export function simulate(opts: SimOptions): SimResult {
  const catalog = opts.catalog ?? CATALOG;
  const ev: Evaluator = createEvaluator(catalog);
  const rnd = mulberry32(opts.seed);
  const days = opts.days ?? 150;
  const startDay = opts.startDay ?? addDays('2026-10-20', (opts.seed * 37) % 365);
  const cutoff = 120;
  const t0 = tsAtClock(startDay, '09:00', cutoff);
  const baseline = opts.baseline ?? 20;
  const stopDay = opts.goalMode === 'stop' ? addDays(startDay, (opts.stopOn ?? 1) - 1) : undefined;
  const profile = newProfile(
    {
      name: 'Sim',
      baseline,
      goalMode: opts.goalMode ?? 'reduction',
      target: 0,
      planWeeks: opts.planWeeks ?? 10,
      stopDay,
      installSalt: `sim-${opts.seed}`,
    },
    t0,
  );
  const journal: Journal = emptyJournal();
  // Module « Sorties » : seules les sorties comptent pour le Nuagédex (id, jour, issue).
  const outings: Array<{ id: string; dayKey: string; outcome: string }> = [];
  const wellbeing = opts.outingsPerWeek ? ({ ladder: [], outings, settings: { introSeenAt: 1 } } as unknown as Wellbeing) : undefined;
  let collection = createCollection({
    installSalt: profile.installSalt,
    firstDay: profile.firstDay,
    cutoffMin: profile.cutoffMin,
    catalogVersion: catalog.version,
  });
  const off = new Set(opts.offDays ?? []);
  const bad = (n: number) => (opts.badRanges ?? []).some(([a, b]) => n >= a && n <= b);
  const counts: number[] = [];
  let goalDay: number | null = null;
  const prof = { ...profile };

  let lastTl = refresh(ev, prof, journal, collection, t0, wellbeing).timeline;
  const settle = (now: number) => {
    // Ouvre l'application : l'utilisatrice choisit un œuf et le fait éclore dès qu'elle peut.
    for (let guard = 0; guard < 6; guard++) {
      const r = refresh(ev, prof, journal, collection, now, wellbeing);
      collection = r.collection;
      lastTl = r.timeline;
      if (collection.egg?.status === 'ready') {
        collection = ev.hatchEgg(collection, now).state;
        continue;
      }
      if (!collection.egg && collection.eggOffers?.length) {
        const offer = collection.eggOffers[Math.floor(rnd() * collection.eggOffers.length)];
        collection = ev.chooseEgg(collection, offer.id, now).state;
        continue;
      }
      break;
    }
  };

  for (let n = 1; n <= days; n++) {
    const dayKey = addDays(startDay, n - 1);
    const morning = tsAtClock(dayKey, '09:00', cutoff);
    const evening = tsAtClock(dayKey, '22:00', cutoff);
    if (n === (opts.holdOn ?? -1)) prof.holds = [...prof.holds, { from: dayKey, days: 7 }];
    settle(morning);

    if (opts.outingsPerWeek && n > 2 && rnd() < opts.outingsPerWeek / 7) {
      const r = rnd();
      outings.push({ id: id('o'), dayKey, outcome: r < 0.6 ? 'faite' : r < 0.75 ? 'partielle' : 'tentee' });
    }

    const forgot = n > 1 && rnd() < (opts.forgetRate ?? 0.04);
    if (off.has(n)) {
      journal.days.push({ dayKey, status: 'off', updatedAt: morning });
    } else if (!forgot) {
      const budget = lastTl.budget;
      const isBad = bad(n);
      let count: number;
      if (prof.goalMode === 'stop') {
        count = dayKey < (prof.stopDay as string) ? baseline : isBad ? 1 + Math.floor(rnd() * 3) : 0;
      } else {
        const b = budget ?? baseline;
        count = isBad ? b + 3 : Math.max(0, b - Math.floor(rnd() * 2));
      }
      for (let i = 0; i < count; i++) {
        const ts = tsAtClock(dayKey, `${String(9 + Math.floor((i * 12) / Math.max(1, count))).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`, cutoff);
        journal.smokes.push({ id: id('s'), ts, dayKey, source: 'live', createdAt: ts });
      }
      const week = Math.ceil(n / 7);
      const perDay = week <= 4 ? 2 : week <= 8 ? 1.5 : 1.2;
      const nCrav = Math.floor(perDay + rnd());
      for (let i = 0; i < nCrav; i++) {
        if (rnd() > 0.8) continue;
        const resisted = rnd() < (isBad ? 0.4 : 0.6);
        journal.cravings.push({
          id: id('c'),
          dayKey,
          startedAt: morning + i * 3_600_000,
          durationSec: 120,
          outcome: resisted ? 'resisted' : 'smoked',
        });
      }
      if (rnd() < 0.35) {
        journal.breathing.push({ id: id('b'), dayKey, ts: morning + 600_000, durationSec: 300, pattern: { inhale: 5, exhale: 5 } });
      }
      if (n === 1 || rnd() < (isBad ? 0.6 : 0.8)) {
        journal.reviews.push({ dayKey, ts: evening, mood: 'ok', count });
        journal.days.push({ dayKey, status: 'clos', closedAt: evening, updatedAt: evening });
      }
      if (rnd() < 0.35) {
        // quête du jour : elle prend la première proposition
        const q = collection.quests.dayOffer[0];
        if (q && collection.quests.dayKey === dayKey) collection = ev.chooseQuest(collection, q, morning).state;
      }
    }
    settle(evening);
    counts.push(Object.keys(collection.creatures).length);
    if (goalDay === null && collection.goals.length > 0) goalDay = n;
  }
  return { counts, profile: prof, journal, collection, goalDay };
}

/** Moyenne d'un tableau. */
export const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
