/**
 * Évaluation du DSL de conditions de déblocage (voir docs/nuagedex/UNLOCK-DSL.md).
 * Tout est monotone : une condition ne devient jamais fausse. Les comptages lisent le registre de crédits par jour.
 */
import { addDays, diffDays, parseDayKey, makeDayKey } from './days';
import type {
  Catalog,
  CollectionState,
  Creature,
  DayCredit,
  DayKey,
  OwnedCreature,
  Rarity,
  UnlockCondition,
} from './types';

/** Plage de jours (bornes incluses, chacune facultative). */
export interface DayRange {
  from?: DayKey;
  to?: DayKey;
}

/** Totaux du registre sur une plage. */
export interface Aggregates {
  followed: number;
  reviews: number;
  breathing: number;
  faced: number;
  resisted: number;
  avoided: number;
  underBudget: number;
  backfilled: number;
  /** Sorties tentées ou faites (partielles comprises). */
  outingsAttempted: number;
  /** Sorties menées à terme ou écourtées (faite ou partielle). */
  outingsDone: number;
  bestStreak: number;
  /** Jours non off de la plage (pour adapter le seuil des quêtes). */
  nonOff: number;
}

/** Meilleure série douce : tolérance de 2 jours vides, jours off transparents. */
export function bestSoftStreak(days: ReadonlyArray<readonly [DayKey, { followed: boolean; off: boolean }]>): number {
  let run = 0;
  let best = 0;
  let gap = 0;
  for (const [, c] of days) {
    if (c.followed) {
      run++;
      gap = 0;
      if (run > best) best = run;
    } else if (c.off) {
      // transparent
    } else {
      gap++;
      if (gap > 2) run = 0;
    }
  }
  return best;
}

/** Série en cours (qui se termine au dernier jour suivi, vivante si moins de 3 jours vides depuis). */
export function currentSoftStreak(days: ReadonlyArray<readonly [DayKey, { followed: boolean; off: boolean }]>, today: DayKey): number {
  let run = 0;
  let gap = 0;
  for (const [k, c] of days) {
    if (c.followed) {
      run++;
      gap = 0;
    } else if (c.off) {
      // transparent
    } else if (k !== today) {
      gap++;
      if (gap > 2) run = 0;
    }
  }
  return gap > 2 ? 0 : run;
}

/** Calcule les totaux d'une liste triée de jours (déjà filtrée sur la plage). */
export function aggregate(days: ReadonlyArray<readonly [DayKey, DayCredit]>): Aggregates {
  const a: Aggregates = {
    followed: 0,
    reviews: 0,
    breathing: 0,
    faced: 0,
    resisted: 0,
    avoided: 0,
    underBudget: 0,
    backfilled: 0,
    outingsAttempted: 0,
    outingsDone: 0,
    bestStreak: 0,
    nonOff: 0,
  };
  for (const [, c] of days) {
    if (c.followed) a.followed++;
    if (c.reviewed) a.reviews++;
    a.breathing += c.breathing;
    a.faced += c.cravingsFaced;
    a.resisted += c.cravingsResisted;
    a.avoided += c.avoided;
    if (c.underBudget) a.underBudget++;
    if (c.backfilled) a.backfilled++;
    a.outingsAttempted += c.outingsAttempted ?? 0;
    a.outingsDone += c.outingsDone ?? 0;
    if (!c.off || c.followed) a.nonOff++;
  }
  a.bestStreak = bestSoftStreak(days);
  return a;
}

/** Registre trié par jour. */
export function sortedRegistry(state: Pick<CollectionState, 'days'>): Array<[DayKey, DayCredit]> {
  return Object.entries(state.days).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
}

/** Environnement d'évaluation : tout ce dont une condition a besoin, calculé une fois par passe. */
export interface EvalEnv {
  catalog: Catalog;
  state: Pick<CollectionState, 'days' | 'creatures' | 'stepMax' | 'goals' | 'firstDay'>;
  today: DayKey;
  registry: Array<[DayKey, DayCredit]>;
  /** Totaux sur toute l'histoire. */
  all: Aggregates;
  creaturesById: Map<string, Creature>;
  /** Créature en cours d'évaluation (exclue de collection_count). */
  selfId?: string;
  /** Fenêtres annuelles pour l'événement évalué. */
  yearly?: boolean;
}

/** Construit l'environnement d'évaluation. */
export function makeEnv(
  catalog: Catalog,
  state: EvalEnv['state'],
  today: DayKey,
  creaturesById?: Map<string, Creature>,
): EvalEnv {
  const registry = sortedRegistry(state);
  return {
    catalog,
    state,
    today,
    registry,
    all: aggregate(registry),
    creaturesById: creaturesById ?? new Map(catalog.creatures.map((c) => [c.id, c])),
  };
}

/** Une feuille de comptage : valeur courante contre cible. */
export interface Leaf {
  type: UnlockCondition['type'];
  current: number;
  target: number;
}

/** Résultat d'évaluation : vrai/faux, progression 0..1, feuilles pour les barres. */
export interface Evaluation {
  met: boolean;
  progress: number;
  leaves: Leaf[];
}

interface Scope {
  range?: DayRange;
  /** Adapte les seuils au nombre de jours non off de la plage (quêtes). */
  adjustForOff?: boolean;
  agg: Aggregates;
}

function inRange(k: DayKey, r: DayRange): boolean {
  return (!r.from || k >= r.from) && (!r.to || k <= r.to);
}

function scopeFor(env: EvalEnv, range?: DayRange, adjustForOff = false): Scope {
  if (!range) return { agg: env.all, adjustForOff };
  const slice = env.registry.filter(([k]) => inRange(k, range));
  const agg = aggregate(slice);
  if (adjustForOff && range.from && range.to) {
    // Jours non off de la plage entière (y compris ceux à venir) : la semaine reste réalisable.
    const total = diffDays(range.from, range.to) + 1;
    const off = slice.filter(([, c]) => c.off && !c.followed).length;
    agg.nonOff = Math.max(1, total - off);
  }
  return { range, adjustForOff, agg };
}

function evolutionLevelOf(env: EvalEnv, creatureId: string): number {
  const base = env.creaturesById.get(creatureId);
  if (!base) return 0;
  let level = 0;
  for (const c of env.catalog.creatures) {
    if (c.family === base.family && env.state.creatures[c.id]) level = Math.max(level, c.stage);
  }
  return level;
}

function count(r: number, target: number, type: UnlockCondition['type']): Evaluation {
  const t = Math.max(1, target);
  // `current` est arrondi vers le bas : on n'affiche jamais « 12 / 12 » avant d'y être (cigarettes évitées au quart près).
  return { met: r >= t, progress: Math.min(1, r / t), leaves: [{ type, current: Math.floor(Math.min(r, t)), target: t }] };
}

/** Instances (from/to) d'une fenêtre d'événement : une seule, ou une par année si l'événement est annuel. */
export function windowInstances(from: DayKey, to: DayKey, today: DayKey, yearly: boolean): Array<{ from: DayKey; to: DayKey }> {
  const out = [{ from, to }];
  if (!yearly) return out;
  const a = parseDayKey(from);
  const b = parseDayKey(to);
  const yearToday = parseDayKey(today).y;
  const clamp = (y: number, m: number, d: number) => {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return makeDayKey(y, m, Math.min(d, last));
  };
  for (let k = 1; a.y + k <= yearToday + 1; k++) {
    out.push({ from: clamp(a.y + k, a.m, a.d), to: clamp(b.y + k, b.m, b.d) });
  }
  return out.filter((w) => w.from <= today);
}

function evalNode(c: UnlockCondition, env: EvalEnv, scope: Scope): Evaluation {
  const adj = (n: number) => (scope.adjustForOff ? Math.min(n, scope.agg.nonOff) : n);
  switch (c.type) {
    case 'plan_step_reached': {
      // Plancher anti-compression : au plus un palier par 4 jours suivis.
      const floor = env.all.followed > 0 ? 1 + Math.floor((env.all.followed - 1) / 4) : 0;
      const v = Math.min(env.state.stepMax, floor);
      return count(v, c.n, c.type);
    }
    case 'streak_followed_days':
      return count(scope.agg.bestStreak, adj(c.n), c.type);
    case 'days_followed_total':
      return count(scope.agg.followed, adj(c.n), c.type);
    case 'cravings_resisted_total':
      return count(scope.agg.resisted, adj(c.n), c.type);
    case 'cravings_faced_total':
      return count(scope.agg.faced, adj(c.n), c.type);
    case 'evening_reviews_total':
      return count(scope.agg.reviews, adj(c.n), c.type);
    case 'breathing_sessions_total':
      return count(scope.agg.breathing, adj(c.n), c.type);
    case 'cigarettes_avoided_total':
      return count(scope.agg.avoided, adj(c.n), c.type);
    case 'days_under_budget_total':
      return count(scope.agg.underBudget, adj(c.n), c.type);
    case 'days_backfilled_total': {
      // Avec une plage, on compte à la date de la saisie après coup (pas à la date du jour rempli).
      const r = scope.range;
      const v = r
        ? env.registry.filter(([, cr]) => cr.backfilled && cr.backfilledAt !== undefined && inRange(cr.backfilledAt, r)).length
        : scope.agg.backfilled;
      return count(v, c.n, c.type);
    }
    case 'outings_attempted_total':
      return count(scope.agg.outingsAttempted, adj(c.n), c.type);
    case 'outings_done_total':
      return count(scope.agg.outingsDone, adj(c.n), c.type);
    case 'goal_reached': {
      const r = scope.range ?? {};
      const met = env.state.goals.some((g) => inRange(g.dayKey, r));
      return { met, progress: met ? 1 : 0, leaves: [{ type: c.type, current: met ? 1 : 0, target: 1 }] };
    }
    case 'collection_count': {
      let n = 0;
      for (const id of Object.keys(env.state.creatures)) {
        if (id === env.selfId) continue;
        const cr = env.creaturesById.get(id);
        if (!cr) continue;
        if (c.rarity && cr.rarity !== c.rarity) continue;
        if (c.creatureType && cr.type !== c.creatureType) continue;
        n++;
      }
      return count(n, c.n, c.type);
    }
    case 'evolution_of': {
      const level = evolutionLevelOf(env, c.creatureId);
      const met = level >= c.level;
      return {
        met,
        progress: met ? 1 : Math.min(1, level / c.level),
        leaves: [{ type: c.type, current: Math.min(level, c.level), target: c.level }],
      };
    }
    case 'event_window': {
      const wins = windowInstances(c.from, c.to, env.today, !!env.yearly);
      let best: Evaluation | null = null;
      for (const w of wins) {
        const e = evalNode(c.challenge, env, scopeFor(env, { from: w.from, to: w.to }));
        if (e.met) return e;
        if (!best || e.progress > best.progress) best = e;
      }
      const start = addDays(c.to, 1) > env.state.firstDay ? addDays(c.to, 1) : env.state.firstDay;
      const catchUp = evalNode(c.catchUp ?? c.challenge, env, scopeFor(env, { from: start }));
      if (catchUp.met) return catchUp;
      return !best || catchUp.progress >= best.progress ? catchUp : best;
    }
    case 'all': {
      const parts = c.of.map((x) => evalNode(x, env, scope));
      return {
        met: parts.every((p) => p.met),
        progress: Math.min(...parts.map((p) => p.progress)),
        leaves: parts.flatMap((p) => p.leaves),
      };
    }
    case 'any': {
      const parts = c.of.map((x) => evalNode(x, env, scope));
      const bestP = parts.reduce((a, b) => (b.progress > a.progress ? b : a), parts[0]);
      return { met: parts.some((p) => p.met), progress: Math.max(...parts.map((p) => p.progress)), leaves: bestP.leaves };
    }
  }
}

/** Évalue une condition. `range` limite le comptage (quêtes, évolutions) ; `adjustForOff` adapte les seuils aux jours off. */
export function evalCondition(
  c: UnlockCondition,
  env: EvalEnv,
  opts: { range?: DayRange; adjustForOff?: boolean } = {},
): Evaluation {
  return evalNode(c, env, scopeFor(env, opts.range, opts.adjustForOff));
}

/** Les créatures possédées de l'état, dans l'ordre du catalogue. */
export function ownedList(env: EvalEnv): OwnedCreature[] {
  return env.catalog.creatures.map((c) => env.state.creatures[c.id]).filter((x): x is OwnedCreature => !!x);
}

// ───────────── Textes d'indice ─────────────

/** Raretés au singulier et au pluriel, pour les indices de collection (« 3 créatures rares »). */
const RARITY_WORDS: Record<Rarity, [string, string]> = {
  commun: ['commune', 'communes'],
  rare: ['rare', 'rares'],
  epique: ['épique', 'épiques'],
  legendaire: ['légendaire', 'légendaires'],
};

/** Phrase d'indice en français pour une condition (« Une série de 7 jours suivis »). */
export function describeCondition(c: UnlockCondition, catalog?: Catalog): string {
  const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
  switch (c.type) {
    case 'plan_step_reached':
      return `Atteindre le palier ${c.n} du plan`;
    case 'streak_followed_days':
      return `Une série de ${plural(c.n, 'jour suivi', 'jours suivis')}`;
    case 'days_followed_total':
      return `${plural(c.n, 'jour suivi', 'jours suivis')} au total`;
    case 'cravings_resisted_total':
      return `${plural(c.n, 'envie tenue', 'envies tenues')}`;
    case 'cravings_faced_total':
      return `${plural(c.n, 'envie regardée en face', 'envies regardées en face')}`;
    case 'evening_reviews_total':
      return `${plural(c.n, 'bilan du soir', 'bilans du soir')}`;
    case 'breathing_sessions_total':
      return `${plural(c.n, 'séance de respiration', 'séances de respiration')}`;
    case 'cigarettes_avoided_total':
      return `${plural(c.n, 'cigarette évitée', 'cigarettes évitées')} par rapport à ton départ`;
    case 'days_under_budget_total':
      return `${plural(c.n, 'jour dans ton budget', 'jours dans ton budget')}`;
    case 'days_backfilled_total':
      return `${plural(c.n, 'jour remis à jour après coup', 'jours remis à jour après coup')}`;
    case 'outings_attempted_total':
      return `${plural(c.n, 'sortie tentée ou faite', 'sorties tentées ou faites')}`;
    case 'outings_done_total':
      return `${plural(c.n, 'sortie menée', 'sorties menées')}`;
    case 'goal_reached':
      return 'Atteindre ton objectif';
    case 'collection_count':
      return `${plural(c.n, 'créature', 'créatures')}${c.rarity ? ` ${RARITY_WORDS[c.rarity][c.n > 1 ? 1 : 0]}` : ''}${c.creatureType ? ` de type ${c.creatureType}` : ''} dans le Nuagédex`;
    case 'evolution_of': {
      const name = catalog?.creatures.find((x) => x.id === c.creatureId)?.name ?? 'sa lignée';
      return `Faire grandir ${name}`;
    }
    case 'event_window':
      return `Un défi de saison : ${describeCondition(c.challenge, catalog)}, toujours possible ensuite`;
    case 'all':
      return c.of.map((x) => (x.type === 'any' ? `(${describeCondition(x, catalog)})` : describeCondition(x, catalog))).join(' + ');
    case 'any':
      return c.of.map((x) => (x.type === 'all' ? `(${describeCondition(x, catalog)})` : describeCondition(x, catalog))).join(' ou ');
  }
}

/** Parcourt toutes les sous-conditions (profondeur d'abord). */
export function walkCondition(c: UnlockCondition, visit: (c: UnlockCondition, depth: number) => void, depth = 1): void {
  visit(c, depth);
  if (c.type === 'all' || c.type === 'any') for (const x of c.of) walkCondition(x, visit, depth + 1);
  if (c.type === 'event_window') {
    walkCondition(c.challenge, visit, depth + 1);
    if (c.catchUp) walkCondition(c.catchUp, visit, depth + 1);
  }
}
