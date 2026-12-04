/**
 * Statistiques : courbes, heures, déclencheurs, économies, délai de la première cigarette, séries, jalons.
 * Fonctions pures sur la chronologie. Les jours off sont transparents partout.
 */
import { addDays, diffDays, minToHhmm, tsAtClock, wallParts } from './days';
import { bestSoftStreak, currentSoftStreak } from './dsl';
import { pricePerCigarette } from './plan';
import { fromQuarters, quartersOf, snapQuarter } from './portion';
import type { DayFacts, DayKey, Timeline } from './types';

/** Déclencheurs proposés à la saisie. */
export const TRIGGERS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'reveil', label: 'Au réveil' },
  { id: 'cafe', label: 'Café' },
  { id: 'repas', label: 'Après le repas' },
  { id: 'pause', label: 'Pause' },
  { id: 'stress', label: 'Stress' },
  { id: 'ennui', label: 'Ennui' },
  { id: 'social', label: 'En société' },
  { id: 'verre', label: 'Un verre' },
  { id: 'trajet', label: 'Trajet' },
  { id: 'telephone', label: 'Téléphone' },
  { id: 'habitude', label: 'Habitude' },
  { id: 'autre', label: 'Autre' },
];

/** Plage demandée par l'écran de stats. */
export type StatsRange = '7d' | '30d' | '90d' | 'all' | { from: DayKey; to: DayKey };

/** Un point de la courbe réel contre plan. */
export interface CurvePoint {
  dayKey: DayKey;
  /** Cigarettes notées (null si le jour n'a rien de noté, ou est off). */
  count: number | null;
  /** Budget du plan ce jour-là (null = pas de budget). */
  plan: number | null;
  off: boolean;
  followed: boolean;
  /** Dépassement du budget (teinte lavande). */
  over: boolean;
}

/** Un repère de temps sans fumer, en wording prudent (pas un avis médical). */
export interface HealthMilestone {
  id: string;
  afterMs: number;
  label: string;
  text: string;
  reached: boolean;
  /** Temps restant avant ce repère (0 si atteint). */
  remainingMs: number;
}

export interface StatsResult {
  from: DayKey;
  to: DayKey;
  /** Jours de la plage comptés (hors jours off). */
  dayCount: number;
  curve: CurvePoint[];
  totalSmoked: number;
  /** Moyenne par jour suivi complet. */
  averagePerDay: number | null;
  /** Cigarettes évitées par rapport au départ (jours suivis terminés, hors off). */
  avoided: number;
  moneySaved: number;
  /** Cigarettes (somme des portions) par heure d'horloge (0..23). */
  byHour: number[];
  peakHour: number | null;
  /** Délai moyen entre le réveil et la première cigarette (minutes) et sa série. */
  firstMorning: { averageMin: number | null; series: Array<{ dayKey: DayKey; minutes: number }> };
  streak: { current: number; best: number };
  /** Déclencheurs : `count` = somme des portions (cigarettes-équivalents), `share` = part parmi les cigarettes avec déclencheur. */
  triggers: Array<{ id: string; label: string; count: number; share: number }>;
  cravings: { total: number; resisted: number; smoked: number };
  breathing: { sessions: number; minutes: number };
  reviews: number;
  daysFollowed: number;
  daysOff: number;
  milestones: HealthMilestone[];
  /** Mention à afficher sous les repères. */
  disclaimer: string;
}

const HEALTH: ReadonlyArray<{ id: string; afterMs: number; label: string; text: string }> = [
  { id: 'm20', afterMs: 20 * 60_000, label: '20 minutes', text: 'Un premier temps de pause, tu es déjà en chemin.' },
  { id: 'h8', afterMs: 8 * 3_600_000, label: '8 heures', text: "Une demi-journée de souffle en plus." },
  { id: 'd1', afterMs: 24 * 3_600_000, label: '24 heures', text: 'Une journée entière sans cigarette, bravo.' },
  { id: 'd2', afterMs: 48 * 3_600_000, label: '2 jours', text: "Deux jours : la routine commence à changer." },
  { id: 'd3', afterMs: 72 * 3_600_000, label: '3 jours', text: 'Trois jours. Les premiers jours sont souvent les plus durs, tu les as traversés.' },
  { id: 'w1', afterMs: 7 * 86_400_000, label: '1 semaine', text: 'Une semaine entière : un vrai cap.' },
  { id: 'w2', afterMs: 14 * 86_400_000, label: '2 semaines', text: 'Deux semaines : de nouvelles habitudes se mettent en place.' },
  { id: 'm1', afterMs: 30 * 86_400_000, label: '1 mois', text: 'Un mois sans fumer. Souffle est très fier.' },
  { id: 'm3', afterMs: 90 * 86_400_000, label: '3 mois', text: 'Trois mois : tu peux regarder le chemin parcouru.' },
];

/** Résout une plage en bornes de jours, bornées au premier jour d'utilisation. */
export function resolveRange(range: StatsRange, tl: Timeline): { from: DayKey; to: DayKey } {
  const first = tl.days[0].dayKey;
  const to = tl.today;
  let from: DayKey;
  if (typeof range === 'object') return { from: range.from < first ? first : range.from, to: range.to > to ? to : range.to };
  if (range === 'all') from = first;
  else from = addDays(to, -(range === '7d' ? 6 : range === '30d' ? 29 : 89));
  return { from: from < first ? first : from, to };
}

/** Calcule toutes les statistiques d'une plage. */
export function computeStats(tl: Timeline, range: StatsRange, now: number): StatsResult {
  const { from, to } = resolveRange(range, tl);
  const profile = tl.profile;
  const days = tl.days.filter((d) => d.dayKey >= from && d.dayKey <= to);
  const counted = days.filter((d) => !d.off);
  const price = pricePerCigarette(profile);

  const curve: CurvePoint[] = days.map((d) => ({
    dayKey: d.dayKey,
    count: d.followed ? d.count : null,
    plan: d.budget,
    off: d.off,
    followed: d.followed,
    over: d.over && d.followed,
  }));

  let totalSmoked = 0;
  let avoided = 0;
  let sumComplete = 0;
  let nComplete = 0;
  const hourQ = new Array<number>(24).fill(0); // en quarts, pour des totaux sans erreur d'arrondi
  const trig = new Map<string, number>(); // en quarts
  const series: Array<{ dayKey: DayKey; minutes: number }> = [];
  let cravingsTotal = 0, resisted = 0, smokedCr = 0, sessions = 0, breathSec = 0, reviews = 0, followed = 0;

  for (const d of counted) {
    if (d.followed) followed++;
    totalSmoked += d.count;
    if (d.followed && d.complete) {
      avoided += Math.max(0, profile.baseline - d.count);
      sumComplete += d.count;
      nComplete++;
    }
    for (const s of d.smokes) {
      const q = quartersOf(s);
      hourQ[wallParts(s.ts, profile.tz).h] += q;
      trig.set(s.trigger ?? 'inconnu', (trig.get(s.trigger ?? 'inconnu') ?? 0) + q);
    }
    if (d.smokes.length > 0) {
      const wake = tsAtClock(d.dayKey, minToHhmm(profile.wakeMin), profile.cutoffMin, profile.tz);
      series.push({ dayKey: d.dayKey, minutes: Math.max(0, Math.round((d.smokes[0].ts - wake) / 60_000)) });
    }
    for (const c of d.cravings) {
      cravingsTotal++;
      if (c.outcome === 'resisted') resisted++;
      else smokedCr++;
    }
    for (const b of d.breathing) {
      sessions++;
      breathSec += b.durationSec;
    }
    if (d.reviewed) reviews++;
  }

  const byHour = hourQ.map(fromQuarters);
  const peak = Math.max(...byHour);
  const trigTotal = [...trig.entries()].filter(([k]) => k !== 'inconnu').reduce((a, [, n]) => a + n, 0); // quarts
  const triggers = [...trig.entries()]
    .filter(([k]) => k !== 'inconnu')
    .map(([id, q]) => ({
      id,
      label: TRIGGERS.find((t) => t.id === id)?.label ?? id,
      count: fromQuarters(q),
      share: trigTotal > 0 ? q / trigTotal : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Séries sur toute l'histoire (une série n'a de sens que sur la durée), jours off transparents.
  const states = tl.days.map((d) => [d.dayKey, { followed: d.followed, off: d.off }] as const);
  const best = bestSoftStreak(states);
  const current = currentSoftStreak(states, tl.today);

  return {
    from,
    to,
    dayCount: counted.length,
    curve,
    totalSmoked: snapQuarter(totalSmoked),
    averagePerDay: nComplete > 0 ? sumComplete / nComplete : null,
    avoided: snapQuarter(avoided),
    moneySaved: Math.round(avoided * price * 100) / 100,
    byHour,
    peakHour: peak > 0 ? byHour.indexOf(peak) : null,
    firstMorning: {
      averageMin: series.length > 0 ? Math.round(series.reduce((a, s) => a + s.minutes, 0) / series.length) : null,
      series,
    },
    streak: { current, best },
    triggers,
    cravings: { total: cravingsTotal, resisted, smoked: smokedCr },
    breathing: { sessions, minutes: Math.round(breathSec / 60) },
    reviews,
    daysFollowed: followed,
    daysOff: days.length - counted.length,
    milestones: healthMilestones(tl, now),
    disclaimer: "Des repères généraux pour t'encourager, pas un avis médical.",
  };
}

/** Repères « temps sans fumer » depuis la dernière cigarette notée (ou depuis le premier jour s'il n'y en a pas). */
export function healthMilestones(tl: Timeline, now: number): HealthMilestone[] {
  let last: number | null = null;
  for (let i = tl.days.length - 1; i >= 0 && last === null; i--) {
    const d: DayFacts = tl.days[i];
    if (d.smokes.length > 0) last = d.smokes[d.smokes.length - 1].ts;
  }
  const since = last ?? tsAtClock(tl.days[0].dayKey, minToHhmm(tl.profile.wakeMin), tl.profile.cutoffMin, tl.profile.tz);
  const elapsed = Math.max(0, now - since);
  // Sans aucune cigarette notée, on ne promet rien avant que le jour de départ soit terminé.
  const eligible = last !== null || diffDays(tl.days[0].dayKey, tl.today) >= 1;
  return HEALTH.map((h) => ({
    ...h,
    reached: eligible && elapsed >= h.afterMs,
    remainingMs: eligible ? Math.max(0, h.afterMs - elapsed) : h.afterMs,
  }));
}
