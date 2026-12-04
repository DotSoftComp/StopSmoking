/**
 * Chronologie : transforme le journal brut en un DayFacts par jour logique (du premier jour à aujourd'hui),
 * en calculant le plan (palier, budget) et l'avancement de l'objectif au fil des jours.
 */
import { addDays, dayKeyOf, daysBetween, diffDays, statusOf } from './days';
import { sumPortions } from './portion';
import {
  GOAL_DAYS_REDUCTION,
  GOAL_DAYS_STOP,
  GOAL_MIN_FOLLOWED,
  goalIdOf,
  planBudgets,
  planStepsOf,
  stepDaysOf,
  stepForAdvance,
  stopStep,
} from './plan';
import type {
  BreathingSession,
  Craving,
  DayFacts,
  DayKey,
  DayRecord,
  EveningReview,
  GameEvent,
  GoalProgress,
  Journal,
  PlanDay,
  Profile,
  Smoke,
  Timeline,
} from './types';

/** Journal vide. */
export function emptyJournal(): Journal {
  return { smokes: [], days: [], cravings: [], breathing: [], reviews: [] };
}

function groupBy<T>(items: readonly T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    const a = m.get(k);
    if (a) a.push(it);
    else m.set(k, [it]);
  }
  return m;
}

/** Jour logique d'un instant pour ce profil. */
export function dayKeyForProfile(profile: Pick<Profile, 'cutoffMin' | 'tz'>, ts: number): DayKey {
  return dayKeyOf(ts, profile.cutoffMin, profile.tz);
}

/** Budget et palier d'un jour hors de toute chronologie (aperçu, ex. « palier 1 » à l'inscription). */
export function planPreview(profile: Profile): { budgets: number[]; stepDays: number } {
  const steps = planStepsOf(profile);
  return { budgets: planBudgets(profile.baseline, profile.target, steps), stepDays: stepDaysOf(profile.planWeeks, steps) };
}

/** Construit la chronologie. Pur : `now` est un paramètre. Les données datées après aujourd'hui sont ignorées. */
export function buildTimeline(profile: Profile, journal: Journal, now: number): Timeline {
  const today = dayKeyForProfile(profile, now);
  const smokes = groupBy(journal.smokes, (s) => s.dayKey);
  const cravings = groupBy(journal.cravings, (c) => c.dayKey);
  const breathing = groupBy(journal.breathing, (b) => b.dayKey);
  const reviews = new Map<DayKey, EveningReview>(journal.reviews.map((r) => [r.dayKey, r]));
  const records = new Map<DayKey, DayRecord>(journal.days.map((d) => [d.dayKey, d]));

  let start: DayKey = profile.firstDay;
  for (const k of [smokes.keys(), cravings.keys(), breathing.keys(), reviews.keys(), records.keys()]) {
    for (const d of k) if (d < start) start = d;
  }
  if (start > today) start = today;

  const steps = planStepsOf(profile);
  const budgets = planBudgets(profile.baseline, profile.target, steps);
  const holdsLeft = profile.holds.map((h) => ({ from: h.from, left: h.days }));
  const gid = goalIdOf(profile);
  const isStop = profile.goalMode === 'stop';
  const needed = isStop ? GOAL_DAYS_STOP : GOAL_DAYS_REDUCTION;

  const days: DayFacts[] = [];
  const byKey = new Map<DayKey, DayFacts>();
  let advance = 0; // jours suivis qui avancent le palier
  let followedTotal = 0;
  let smokeFree = 0; // arrêt total : jours complets suivis sans cigarette depuis la date d'arrêt
  let goalDays = 0;
  let reachedOn: DayKey | null = null;

  for (const dayKey of daysBetween(start, today)) {
    const rec = records.get(dayKey);
    const status = statusOf(rec);
    const off = status === 'off';
    const ds = (smokes.get(dayKey) ?? []).slice().sort((a, b) => a.ts - b.ts);
    const dc = cravings.get(dayKey) ?? [];
    const db = breathing.get(dayKey) ?? [];
    const review = reviews.get(dayKey);
    const reviewed = !!review && !off;
    // Le nombre de cigarettes d'un jour est la somme des portions (une demi-cigarette compte pour 0,5).
    const count = sumPortions(ds);
    const followed = !off && (ds.length > 0 || reviewed || status === 'clos' || dc.length > 0 || db.length > 0);
    const complete = dayKey < today || status === 'clos';

    // Plan : palier et budget d'après les jours suivis AVANT ce jour.
    let step: number;
    let budget: number | null;
    let phase: PlanDay['phase'] = 'active';
    if (isStop) {
      const sd = profile.stopDay;
      if (!sd || dayKey < sd) {
        step = 1;
        budget = null;
        phase = 'prep';
      } else {
        step = stopStep(smokeFree);
        budget = 0;
      }
    } else {
      step = stepForAdvance(profile.planWeeks, advance, steps);
      budget = budgets[step - 1];
    }

    const createdDays: DayKey[] = [];
    let corrected = false;
    for (const s of ds) {
      if (s.source === 'rattrapage') {
        corrected = true;
        if (s.createdAt !== undefined) createdDays.push(dayKeyForProfile(profile, s.createdAt));
      }
    }
    if (review) createdDays.push(dayKeyForProfile(profile, review.ts));
    if (status === 'clos' && rec?.closedAt !== undefined) createdDays.push(dayKeyForProfile(profile, rec.closedAt));
    const later = createdDays.filter((d) => d > dayKey).sort();
    const backfilledAt = later[0];

    const facts: DayFacts = {
      dayKey,
      status,
      off,
      smokes: ds,
      count,
      cravings: dc,
      breathing: db,
      review,
      followed,
      reviewed,
      step,
      budget,
      phase,
      over: budget !== null && count > budget,
      complete,
      backfilledAt,
      corrected,
    };

    // Avancement de l'objectif.
    if (followed) followedTotal++;
    if (followed && complete) {
      if (isStop) {
        if (profile.stopDay && dayKey >= profile.stopDay && ds.length === 0) {
          smokeFree++;
          goalDays++;
        }
      } else if (step === steps && count <= profile.target) {
        goalDays++;
      }
    }
    if (reachedOn === null && goalDays >= needed && followedTotal >= GOAL_MIN_FOLLOWED) reachedOn = dayKey;
    if (reachedOn !== null && reachedOn <= dayKey && phase === 'active') facts.phase = 'goal';

    // Avance du palier pour les jours suivants (hors pauses).
    if (followed && !isStop) {
      const hold = holdsLeft.find((h) => h.left > 0 && dayKey >= h.from);
      if (hold) hold.left--;
      else advance++;
    }
    days.push(facts);
    byKey.set(dayKey, facts);
  }

  const last = days[days.length - 1];
  const holdRemaining = holdsLeft.filter((h) => today >= h.from).reduce((n, h) => n + h.left, 0);
  const goal: GoalProgress = {
    id: gid,
    mode: profile.goalMode,
    reachedOn,
    goalDays: Math.min(goalDays, needed),
    goalDaysNeeded: needed,
    followedDays: Math.min(followedTotal, GOAL_MIN_FOLLOWED),
    followedDaysNeeded: GOAL_MIN_FOLLOWED,
  };
  return {
    profile,
    today,
    days,
    byKey,
    goal,
    advanceDays: advance,
    holdRemaining,
    followedTotal,
    step: last.step,
    budget: last.budget,
  };
}

/** Palier équivalent « plan_step_reached » (1..8) d'une chronologie. */
export function currentStep(tl: Timeline): number {
  return tl.step;
}

/** Projette la chronologie en événements du jeu (entrée de l'évaluateur de collection). */
export function timelineToEvents(tl: Timeline): GameEvent[] {
  const ev: GameEvent[] = [];
  for (const d of tl.days) {
    ev.push({
      type: 'day',
      dayKey: d.dayKey,
      status: d.off ? 'off' : d.followed ? 'followed' : 'empty',
      cigarettes: d.followed || d.off ? d.count : null,
      budget: d.budget,
      baseline: tl.profile.baseline,
      reviewed: d.reviewed,
      backfilledAt: d.backfilledAt,
      corrected: d.corrected,
      step: d.step,
    });
    for (const c of d.cravings) {
      ev.push({ type: 'craving', id: c.id, dayKey: d.dayKey, activeSec: c.durationSec, outcome: c.outcome });
    }
    for (const b of d.breathing) {
      ev.push({ type: 'breathing', id: b.id, dayKey: d.dayKey, activeSec: b.durationSec });
    }
  }
  if (tl.goal.reachedOn) ev.push({ type: 'goal', dayKey: tl.goal.reachedOn, goalId: tl.goal.id });
  return ev;
}

/** Cigarettes d'un jour (vide si le jour est inconnu). */
export function smokesOfDay(tl: Timeline, key: DayKey): Smoke[] {
  return tl.byKey.get(key)?.smokes ?? [];
}

/** Cravings d'un jour. */
export function cravingsOfDay(tl: Timeline, key: DayKey): Craving[] {
  return tl.byKey.get(key)?.cravings ?? [];
}

/** Séances d'un jour. */
export function breathingOfDay(tl: Timeline, key: DayKey): BreathingSession[] {
  return tl.byKey.get(key)?.breathing ?? [];
}

/** Nombre de jours entre le premier jour et aujourd'hui (jour d'inscription = 1). */
export function dayNumber(tl: Timeline): number {
  return diffDays(tl.days[0].dayKey, tl.today) + 1;
}

/** Jour précédant `key`. */
export function previousDay(key: DayKey): DayKey {
  return addDays(key, -1);
}
