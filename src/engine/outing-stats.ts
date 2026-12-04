/**
 * Statistiques du module « Sorties » : sorties par semaine, progression sur l'échelle, anxiété prévue contre vécue,
 * ce qui aide, déclencheurs, heures et lieux des épisodes, et liens avec les cigarettes.
 *
 * Fonctions pures. Mêmes règles de confiance que `insights()` : une phrase qui interprète (« souvent », « il semble »)
 * n'apparaît qu'avec au moins 5 occurrences ; les chiffres bruts (nombre de sorties, de semaines) s'affichent dès la
 * première donnée. Jamais de conclusion causale, jamais de score clinique : ce sont des repères pour la personne.
 */
import { addDays, dayKeyOf, weekStartOf, wallParts } from './days';
import { MIN_OCCURRENCES, TIME_BANDS, bandOfHour } from './insights';
import { buildRungs, comfortLevel, ladderProgress, attemptsOf, outingTime } from './outings';
import { formatCigarettes, fromQuarters, quartersOf } from './portion';
import { EPISODE_PLACES, EPISODE_TRIGGERS, HELPS, labelFor, type AnxietyEpisode, type HelpId, type LadderItem, type Outing, type Wellbeing } from './wellbeing';
import type { DayKey, Smoke } from './types';

const MIN = 60_000;
/** Fenêtre « juste avant » et « juste après » une sortie ou un épisode, en minutes. */
export const LINK_WINDOW_MIN = 60;
export const WEEKS_SHOWN = 8;
/** Plage récente des liens avec le tabac (jours). */
export const TOBACCO_DAYS = 30;

export interface WeekPoint {
  weekStart: DayKey;
  /** Sorties tentées ou faites (partielles comprises). */
  attempted: number;
  /** Sorties menées à terme ou écourtées (faite + partielle). */
  done: number;
}

export interface ComfortPoint {
  weekStart: DayKey;
  /** Niveau confortable à la fin de la semaine (null : aucune situation acquise encore). */
  level: number | null;
}

export interface AnticipationPoint {
  id: string;
  ts: number;
  before: number;
  peak: number;
  end: number | null;
}

export interface CountItem<T extends string = string> {
  id: T;
  label: string;
  count: number;
  share: number;
}

export interface StatInsight {
  id: string;
  title: string;
  text: string;
}

export type SmokePhase = 'before' | 'during' | 'after';

/** Lien d'une cigarette avec les moments d'anxiété ou les sorties (par horodatage et par contexte noté). */
export interface SmokeLink {
  outing?: SmokePhase;
  /** Dans l'heure qui suit un épisode noté. */
  episode?: boolean;
  /** Contexte noté sur la cigarette : émotion « anxiété » ou lieu « en sortie ». */
  noted?: boolean;
}

export interface OutingStats {
  attempted: number;
  done: number;
  episodes: number;
  carnet: number;
  weeks: WeekPoint[];
  progress: {
    acquired: number;
    total: number;
    comfort: number | null;
    series: ComfortPoint[];
    /** Au moins 3 tentatives pour tracer la courbe. */
    ready: boolean;
  };
  anticipation: {
    n: number;
    avgBefore: number | null;
    avgPeak: number | null;
    avgEnd: number | null;
    points: AnticipationPoint[];
    ready: boolean;
    insight: StatInsight | null;
  };
  duration: { n: number; avgMin: number | null };
  helps: { items: CountItem<HelpId>[]; total: number; ready: boolean; insight: StatInsight | null };
  triggers: { items: CountItem[]; total: number; ready: boolean; insight: StatInsight | null };
  places: { items: CountItem[]; total: number; ready: boolean; insight: StatInsight | null };
  hours: { items: CountItem[]; total: number; ready: boolean; insight: StatInsight | null };
  tobacco: {
    /** Cigarettes (somme des portions) des 7 derniers jours qui ont suivi un moment d'anxiété ou une sortie, et total de la semaine. */
    week: { linked: number; total: number; text: string | null };
    /** Même chose sur 30 jours, avec une phrase seulement à partir de 5 cigarettes concernées. */
    range: { linked: number; total: number; ready: boolean; insight: StatInsight | null };
    around: { before: number; during: number; after: number; total: number; outings: number; ready: boolean; insight: StatInsight | null };
  };
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const avg = (xs: readonly number[]): number | null => (xs.length ? round1(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
const fr1 = (n: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n);

/** Verdict « net » comme pour les constats de `insights()` : assez d'occurrences et un écart avec le suivant. */
function clearLeader(items: readonly { count: number }[]): boolean {
  const [a, b] = items;
  if (!a || a.count < MIN_OCCURRENCES) return false;
  if (!b) return true;
  return a.count - b.count >= 1 && a.count >= b.count * 1.25;
}

function tally<T extends string>(ids: readonly (T | null | undefined)[], labelOf: (id: T) => string): CountItem<T>[] {
  const m = new Map<T, number>();
  for (const id of ids) if (id) m.set(id, (m.get(id) ?? 0) + 1);
  const total = [...m.values()].reduce((a, b) => a + b, 0);
  return [...m.entries()]
    .map(([id, count]) => ({ id, label: labelOf(id), count, share: total ? count / total : 0 }))
    .sort((a, b) => b.count - a.count || (a.label < b.label ? -1 : 1));
}

// ───────────── Liens avec les cigarettes ─────────────

/** Début et fin d'une sortie (ms) pour le rapprochement avec les cigarettes. */
function outingSpan(o: Outing): { start: number; end: number } {
  const start = outingTime(o);
  const end = o.endedAt ?? (o.durationSec ? start + o.durationSec * 1000 : start);
  return { start, end: Math.max(start, end) };
}

/**
 * Rapproche chaque cigarette des moments d'anxiété : sa place par rapport à une sortie (1 h avant, pendant, 1 h après),
 * l'heure qui suit un épisode noté, ou un contexte noté sur la cigarette (émotion « anxiété », lieu « en sortie »).
 * Aucune donnée n'est copiée : tout se lit par horodatage sur les cigarettes existantes.
 */
export function smokeLinks(smokes: readonly Smoke[], outings: readonly Outing[], episodes: readonly AnxietyEpisode[]): Map<string, SmokeLink> {
  const out = new Map<string, SmokeLink>();
  const spans = attemptsOf(outings).map(outingSpan);
  const w = LINK_WINDOW_MIN * MIN;
  for (const s of smokes) {
    const link: SmokeLink = {};
    for (const sp of spans) {
      if (s.ts >= sp.start && s.ts <= sp.end) link.outing = 'during';
      else if (!link.outing && s.ts >= sp.start - w && s.ts < sp.start) link.outing = 'before';
      else if (!link.outing && s.ts > sp.end && s.ts <= sp.end + w) link.outing = 'after';
      if (link.outing === 'during') break;
    }
    if (episodes.some((e) => s.ts >= e.ts && s.ts <= e.ts + w)) link.episode = true;
    if (s.context && (s.context.emotion === 'anxiete' || s.context.place === 'sortie')) link.noted = true;
    if (link.outing || link.episode || link.noted) out.set(s.id, link);
  }
  return out;
}

/** Somme des portions (en quarts, sans dérive) de cigarettes. */
const portionsOf = (smokes: readonly Smoke[]): number => fromQuarters(smokes.reduce((n, s) => n + quartersOf(s), 0));

// ───────────── Calcul principal ─────────────

export interface StatsInput {
  wellbeing: Wellbeing;
  smokes: readonly Smoke[];
  now: number;
  cutoffMin?: number;
  tz?: string;
}

/** Toutes les statistiques du module à l'instant `now`. Pure. */
export function outingStats({ wellbeing, smokes, now, cutoffMin = 120, tz }: StatsInput): OutingStats {
  const { ladder, outings, episodes, carnet } = wellbeing;
  const today = dayKeyOf(now, cutoffMin, tz);
  const att = attemptsOf(outings);

  // Semaines.
  const thisWeek = weekStartOf(today);
  const weeks: WeekPoint[] = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const weekStart = addDays(thisWeek, -7 * (WEEKS_SHOWN - 1 - i));
    const end = addDays(weekStart, 6);
    const inWeek = att.filter((o) => o.dayKey >= weekStart && o.dayKey <= end);
    return { weekStart, attempted: inWeek.length, done: inWeek.filter((o) => o.outcome === 'faite' || o.outcome === 'partielle').length };
  });

  // Progression sur l'échelle (niveau confortable dans le temps). Une situation déclarée « à l'aise » à la main
  // n'a pas de date : elle compte seulement dans la semaine en cours.
  const current = buildRungs(ladder, outings);
  const prog = ladderProgress(current);
  const unmastered: LadderItem[] = ladder.map((it) => (it.status === 'mastered' ? { ...it, status: 'active' } : it));
  const series: ComfortPoint[] = weeks.map((w, i) => {
    const end = addDays(w.weekStart, 6);
    const last = i === weeks.length - 1;
    const rungs = last ? current : buildRungs(unmastered, outings.filter((o) => o.dayKey <= end));
    return { weekStart: w.weekStart, level: comfortLevel(rungs) };
  });

  // Anxiété prévue contre vécue.
  const points: AnticipationPoint[] = att
    .filter((o) => o.anxietyBefore !== null && o.peak !== null)
    .map((o) => ({ id: o.id, ts: outingTime(o), before: o.anxietyBefore as number, peak: o.peak as number, end: o.anxietyEnd }));
  const avgBefore = avg(points.map((p) => p.before));
  const avgPeak = avg(points.map((p) => p.peak));
  const avgEnd = avg(points.filter((p) => p.end !== null).map((p) => p.end as number));
  let anticipationInsight: StatInsight | null = null;
  if (points.length >= MIN_OCCURRENCES && avgBefore !== null && avgPeak !== null) {
    const lower = points.filter((p) => p.peak < p.before).length;
    if (avgBefore - avgPeak >= 1) {
      anticipationInsight = {
        id: 'anticipation',
        title: "L'attente pèse parfois plus que le moment",
        text: `Sur tes ${points.length} sorties, l'anxiété prévue était en moyenne de ${fr1(avgBefore)} sur 10, et le pic vécu de ${fr1(avgPeak)}. Il semble que l'attente soit souvent plus lourde que la sortie elle-même (pic plus bas que prévu ${lower} fois sur ${points.length}), mais ça varie.`,
      };
    } else if (avgPeak - avgBefore >= 1) {
      anticipationInsight = {
        id: 'anticipation',
        title: 'Parfois plus haut que prévu',
        text: `Sur tes ${points.length} sorties, le pic vécu (${fr1(avgPeak)} sur 10) a souvent dépassé un peu ce que tu avais prévu (${fr1(avgBefore)}). C'est un repère utile pour choisir des paliers plus petits, sans que ça dise quoi que ce soit sur toi.`,
      };
    } else {
      anticipationInsight = {
        id: 'anticipation',
        title: 'Ce que tu prévois, ce que tu vis',
        text: `Sur tes ${points.length} sorties, ce que tu prévois et ce que tu vis se ressemblent en moyenne (${fr1(avgBefore)} prévu, ${fr1(avgPeak)} vécu).`,
      };
    }
  }

  // Durée moyenne.
  const durations = att.filter((o) => (o.durationSec ?? 0) > 0).map((o) => (o.durationSec as number) / 60);
  const avgMin = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null;

  // Ce qui aide.
  const helpIds: HelpId[] = [...outings.flatMap((o) => o.helped), ...episodes.flatMap((e) => e.helped)];
  const helpItems = tally<HelpId>(helpIds, (id) => labelFor(HELPS, id));
  const helpTotal = helpIds.length;
  const helpsInsight: StatInsight | null = clearLeader(helpItems)
    ? { id: 'helps', title: 'Ce qui revient le plus', text: `Ce que tu notes le plus souvent comme aidant : « ${helpItems[0].label} » (${helpItems[0].count} fois). Garde-le à portée de main.` }
    : null;

  // Épisodes : déclencheurs, lieux, heures.
  const triggerItems = tally(episodes.map((e) => e.trigger), (id) => labelFor(EPISODE_TRIGGERS, id));
  const placeItems = tally(episodes.map((e) => e.place), (id) => labelFor(EPISODE_PLACES, id));
  const bandLabel = (id: string) => TIME_BANDS.find((b) => b.id === id)?.label ?? id;
  const bandPhrase = (id: string) => TIME_BANDS.find((b) => b.id === id)?.phrase ?? id;
  const hourItems = tally(episodes.map((e) => bandOfHour(wallParts(e.ts, tz).h).id as string), bandLabel);
  const epN = episodes.length;
  const sum = (items: CountItem[]): number => items.reduce((n, i) => n + i.count, 0);
  const triggerTotal = sum(triggerItems);
  const placeTotal = sum(placeItems);
  const trg = clearLeader(triggerItems) && triggerItems[0].id !== 'inconnu' && triggerItems[0].id !== 'autre';
  const triggersInsight: StatInsight | null = trg
    ? { id: 'triggers', title: 'Ce que tu repères le plus', text: `« ${triggerItems[0].label} » revient le plus souvent dans tes épisodes (${triggerItems[0].count} sur ${triggerTotal}). Ce n'est pas une explication, juste un repère pour mieux t'y préparer.` }
    : null;
  const placesInsight: StatInsight | null = clearLeader(placeItems)
    ? { id: 'places', title: 'Où ça arrive le plus', text: `Les épisodes que tu notes ont souvent eu lieu ici : « ${placeItems[0].label} » (${placeItems[0].count} sur ${placeTotal}). C'est un repère, pas une règle.` }
    : null;
  const hoursInsight: StatInsight | null = clearLeader(hourItems)
    ? { id: 'hours', title: 'Un moment de la journée', text: `Plutôt ${bandPhrase(hourItems[0].id)} (${hourItems[0].count} épisodes sur ${epN}). Savoir quand ça revient peut aider à prévoir un moment plus doux.` }
    : null;

  // Cigarettes : liens avec l'anxiété et les sorties.
  const links = smokeLinks(smokes, outings, episodes);
  const weekFrom = addDays(today, -6);
  const rangeFrom = addDays(today, -(TOBACCO_DAYS - 1));
  const inRange = (s: Smoke, from: DayKey) => s.dayKey >= from && s.dayKey <= today;
  const weekSmokes = smokes.filter((s) => inRange(s, weekFrom));
  const rangeSmokes = smokes.filter((s) => inRange(s, rangeFrom));
  const weekLinkedSmokes = weekSmokes.filter((s) => links.has(s.id));
  const rangeLinkedSmokes = rangeSmokes.filter((s) => links.has(s.id));
  const weekLinked = portionsOf(weekLinkedSmokes);
  const weekTotal = portionsOf(weekSmokes);
  const rangeLinked = portionsOf(rangeLinkedSmokes);
  const rangeTotal = portionsOf(rangeSmokes);
  const weekText =
    weekTotal === 0
      ? null
      : weekLinked > 0
        ? `Cette semaine, ${formatCigarettes(weekLinked)} ${weekLinked >= 2 ? 'sont arrivées' : 'est arrivée'} pendant ou juste après un moment d'anxiété ou une sortie (sur ${formatCigarettes(weekTotal)} notées). C'est un repère, pas une cause.`
        : "Cette semaine, aucune cigarette notée n'est arrivée juste après un moment d'anxiété ou une sortie.";
  const share = rangeTotal > 0 ? Math.round((rangeLinked / rangeTotal) * 100) : 0;
  // Au moins 5 cigarettes concernées ET une part qui compte (15 % des cigarettes notées) : sinon on se tait, un petit chiffre ne dit rien.
  const rangeReady = rangeLinkedSmokes.length >= MIN_OCCURRENCES && share >= 15;
  const rangeInsight: StatInsight | null = rangeReady
    ? {
        id: 'tobacco-range',
        title: 'Des cigarettes et des moments d\'anxiété',
        text: `Sur les ${TOBACCO_DAYS} derniers jours, ${formatCigarettes(rangeLinked)} (${share} % de celles que tu as notées) sont arrivées pendant ou dans l'heure après un moment d'anxiété ou une sortie. C'est un repère, sans que l'on puisse dire que l'un cause l'autre.`,
      }
    : null;

  // Autour des sorties (toutes les tentatives).
  const phases: Record<SmokePhase, Smoke[]> = { before: [], during: [], after: [] };
  for (const s of smokes) {
    const l = links.get(s.id);
    if (l?.outing) phases[l.outing].push(s);
  }
  const aroundTotal = phases.before.length + phases.during.length + phases.after.length;
  const around = { before: portionsOf(phases.before), during: portionsOf(phases.during), after: portionsOf(phases.after) };
  let aroundInsight: StatInsight | null = null;
  if (aroundTotal >= MIN_OCCURRENCES) {
    const order = (['before', 'during', 'after'] as const).slice().sort((a, b) => around[b] - around[a]);
    const top = order[0];
    const names: Record<SmokePhase, string> = { before: 'avant de partir', during: 'pendant la sortie', after: 'après le retour' };
    const aroundSum = around.before + around.during + around.after;
    if (aroundSum > 0 && around[top] / aroundSum >= 0.5) {
      aroundInsight = {
        id: 'tobacco-around',
        title: 'Autour de tes sorties',
        text: `Les cigarettes notées autour de tes sorties sont plutôt arrivées ${names[top]} (${formatCigarettes(around[top])} sur ${formatCigarettes(aroundSum)}). C'est un repère pour savoir à quel moment un coup de pouce pourrait servir.`,
      };
    }
  }

  return {
    attempted: att.length,
    done: att.filter((o) => o.outcome === 'faite' || o.outcome === 'partielle').length,
    episodes: epN,
    carnet: carnet.length,
    weeks,
    progress: { acquired: prog.acquired, total: prog.total, comfort: comfortLevel(current), series, ready: att.length >= 3 },
    anticipation: { n: points.length, avgBefore, avgPeak, avgEnd, points, ready: points.length >= MIN_OCCURRENCES, insight: anticipationInsight },
    duration: { n: durations.length, avgMin },
    helps: { items: helpItems, total: helpTotal, ready: helpTotal >= MIN_OCCURRENCES, insight: helpsInsight },
    triggers: { items: triggerItems, total: triggerTotal, ready: triggerTotal >= MIN_OCCURRENCES, insight: triggersInsight },
    places: { items: placeItems, total: placeTotal, ready: placeTotal >= MIN_OCCURRENCES, insight: placesInsight },
    hours: { items: hourItems, total: epN, ready: epN >= MIN_OCCURRENCES, insight: hoursInsight },
    tobacco: {
      week: { linked: weekLinked, total: weekTotal, text: weekText },
      range: { linked: rangeLinked, total: rangeTotal, ready: rangeReady, insight: rangeInsight },
      around: { ...around, total: aroundTotal, outings: att.length, ready: aroundTotal >= MIN_OCCURRENCES, insight: aroundInsight },
    },
  };
}
