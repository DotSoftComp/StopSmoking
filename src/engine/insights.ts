/**
 * « Pourquoi je fume » : constats chiffrés, prudents et sans reproche à partir des cigarettes et des envies.
 *
 * Fonctions pures. Règles de confiance (aucun faux positif avec peu de données) :
 * - un constat sur une catégorie n'apparaît qu'avec au moins 5 occurrences ET un écart net avec la suivante ;
 * - sinon rien n'est affiché : on préfère se taire que dire une bêtise ;
 * - avec trop peu de cigarettes détaillées, un état d'attente encourageant remplace les constats.
 * Les portions comptent : une demi-cigarette pèse 0,5 dans les parts et les totaux (les seuils d'occurrences, eux,
 * comptent les cigarettes notées).
 */
import { addDays, diffDays, wallParts } from './days';
import { EMOTIONS, ACTIVITIES, isEmptyContext, labelOf } from './context';
import { formatCount, fromQuarters, quartersOf } from './portion';
import { TRIGGERS } from './stats';
import type { Craving, DayKey, Smoke } from './types';

/** Seuil de confiance : occurrences minimales pour affirmer quoi que ce soit. */
export const MIN_OCCURRENCES = 5;
/** Cigarettes détaillées (motif ou contexte noté) nécessaires avant d'afficher des constats. */
export const MIN_DETAILED = 5;

/** Plage analysée (jours logiques, bornes incluses). */
export interface InsightsRange {
  from: DayKey;
  to: DayKey;
}

export interface InsightsOptions {
  /** Fuseau (absent = appareil) pour lire l'heure d'une cigarette. */
  tz?: string;
}

// ───────────── Tranches horaires ─────────────

export interface TimeBand {
  id: 'matin' | 'midi' | 'apres_midi' | 'soir' | 'nuit';
  /** Libellé court (« Le soir »). */
  label: string;
  /** Forme de phrase (« le soir », « l'après-midi »). */
  phrase: string;
  /** Heures [from, to[ ; la nuit passe minuit. */
  from: number;
  to: number;
}

export const TIME_BANDS: ReadonlyArray<TimeBand> = [
  { id: 'matin', label: 'Matin', phrase: 'le matin', from: 5, to: 11 },
  { id: 'midi', label: 'Midi', phrase: 'à midi', from: 11, to: 14 },
  { id: 'apres_midi', label: 'Après-midi', phrase: "l'après-midi", from: 14, to: 18 },
  { id: 'soir', label: 'Soir', phrase: 'le soir', from: 18, to: 22 },
  { id: 'nuit', label: 'Nuit', phrase: 'la nuit', from: 22, to: 5 },
];

/** Tranche d'une heure d'horloge (0..23). */
export function bandOfHour(h: number): TimeBand {
  return TIME_BANDS.find((b) => (b.from < b.to ? h >= b.from && h < b.to : h >= b.from || h < b.to)) ?? TIME_BANDS[0];
}

/** Colonnes de la carte heure × motif : huit tranches de 3 h, du matin à la nuit. */
export const HEAT_BINS: ReadonlyArray<{ from: number; label: string }> = Array.from({ length: 8 }, (_, i) => {
  const from = (6 + i * 3) % 24;
  return { from, label: `${from}` };
});

/** Colonne (0..7) d'une heure d'horloge. */
export function heatBinOf(h: number): number {
  return Math.floor((((h - 6) % 24) + 24) % 24 / 3);
}

// ───────────── Vocabulaire ─────────────

const TRIGGER_PHRASE: Record<string, { name: string; plural?: boolean }> = {
  reveil: { name: 'le réveil' },
  cafe: { name: 'le café' },
  repas: { name: "l'après-repas" },
  pause: { name: 'les pauses', plural: true },
  stress: { name: 'le stress' },
  ennui: { name: "l'ennui" },
  social: { name: 'les moments en société', plural: true },
  verre: { name: 'un verre' },
  trajet: { name: 'les trajets', plural: true },
  telephone: { name: 'le téléphone' },
  habitude: { name: "l'habitude" },
  autre: { name: "autre chose" },
};

const EMOTION_PHRASE: Record<string, string> = {
  stress: 'le stress',
  anxiete: "l'anxiété",
  ennui: "l'ennui",
  tristesse: 'la tristesse',
  colere: 'la colère',
  fatigue: 'la fatigue',
  joie: 'la joie',
  calme: 'le calme',
  rien: 'rien de particulier',
};

const ACTIVITY_PHRASE: Record<string, string> = {
  water: "boire un verre d'eau",
  walk: 'marcher un peu',
  chew: 'mâcher quelque chose',
  breath: 'respirer',
};

const triggerName = (id: string) => TRIGGER_PHRASE[id]?.name ?? (TRIGGERS.find((t) => t.id === id)?.label ?? id).toLowerCase();
const triggerLabel = (id: string) => TRIGGERS.find((t) => t.id === id)?.label ?? id;
const emotionLabel = (id: string) => labelOf(EMOTIONS, id) ?? id;

/** « du café », « des pauses », « de l'ennui », « d'un verre » : le complément avec « de ». */
const deName = (id: string): string => {
  const n = triggerName(id);
  if (n.startsWith('le ')) return `du ${n.slice(3)}`;
  if (n.startsWith('les ')) return `des ${n.slice(4)}`;
  if (n.startsWith("l'")) return `de ${n}`;
  if (n.startsWith('un ')) return `d'un ${n.slice(3)}`;
  return /^[aeiouyéèh]/i.test(n) ? `d'${n}` : `de ${n}`;
};

/** « au café », « aux pauses », « à l'ennui », « à un verre » : le complément avec « à ». */
const aName = (id: string): string => {
  const n = triggerName(id);
  if (n.startsWith('le ')) return `au ${n.slice(3)}`;
  if (n.startsWith('les ')) return `aux ${n.slice(4)}`;
  if (n.startsWith("l'")) return `à ${n}`;
  return `à ${n}`;
};

/** Accord du verbe : « revient » / « reviennent ». */
const reviens = (id: string, subjunctive = false): string => (TRIGGER_PHRASE[id]?.plural ? 'reviennent' : subjunctive ? 'revienne' : 'revient');

/** « c'est le café » / « ce sont les pauses ». */
const cEst = (id: string) => (TRIGGER_PHRASE[id]?.plural ? `ce sont ${triggerName(id)}` : `c'est ${triggerName(id)}`);

const pct = (share: number) => Math.round(share * 100);

/** « le stress », « l'anxiété », « la fatigue » : l'émotion avec son article, pour les phrases. */
export const emotionPhrase = (id: string): string => EMOTION_PHRASE[id] ?? emotionLabel(id).toLowerCase();

// ───────────── Résultat ─────────────

export type InsightId =
  | 'main_trigger'
  | 'busiest_band'
  | 'automatic_share'
  | 'automatic_trend'
  | 'evening_emotion'
  | 'craving_vs_automatic'
  | 'trigger_trend'
  | 'held_activity'
  | 'held_trigger';

export interface Insight {
  id: InsightId;
  /** Titre court de la carte (« Ton motif principal »). */
  title: string;
  /** Phrase prudente (« Souvent… », « Il semble que… »). */
  text: string;
  /** Chiffre clé affiché en grand (« 43 % »). */
  figure: string;
  /** Occurrences (cigarettes ou envies notées) qui appuient le constat. */
  n: number;
  /** `good` = un constat encourageant (teinte menthe), `neutral` sinon. Jamais d'alarme. */
  tone: 'good' | 'neutral';
}

export interface Alternative {
  id: string;
  /** À quoi elle répond (« Pour le café »). */
  forLabel: string;
  /** Une phrase, jamais moralisatrice. */
  text: string;
  /** Lien utile : la cohérence cardiaque et l'écran d'envie. */
  link?: { href: string; label: string };
}

export interface HeatMap {
  kind: 'trigger' | 'emotion';
  rows: Array<{ id: string; label: string; total: number }>;
  /** Colonnes de 3 h : `from` = première heure. */
  cols: Array<{ from: number; label: string }>;
  /** cells[ligne][colonne] = cigarettes (somme des portions). */
  cells: number[][];
  max: number;
}

export interface AutomaticBucket {
  key: string;
  label: string;
  /** Cigarettes (somme des portions) du créneau. */
  total: number;
  /** Dont automatiques. */
  automatic: number;
  /** Dont détaillées (contexte noté) : base de la part d'automatiques. */
  detailed: number;
}

export interface EmotionIntensity {
  id: string;
  label: string;
  n: number;
  mean: number;
  /** Nombre de cigarettes à chaque intensité 1..5. */
  counts: number[];
}

export interface InsightsCharts {
  triggers: Array<{ id: string; label: string; count: number; share: number }>;
  heatTrigger: HeatMap;
  heatEmotion: HeatMap;
  automatic: { unit: 'day' | 'week'; buckets: AutomaticBucket[] };
  emotionIntensity: EmotionIntensity[];
}

export type InsightsState = 'waiting' | 'nothing' | 'ready';

export interface InsightsResult {
  state: InsightsState;
  range: InsightsRange;
  /** Cigarettes de la plage (nombre de lignes) et cigarettes détaillées (motif ou contexte noté). */
  smokes: number;
  detailed: number;
  /** Pour l'état d'attente : « 3 sur 5 ». */
  need: number;
  items: Insight[];
  alternatives: Alternative[];
  charts: InsightsCharts;
}

// ───────────── Outils de comptage (en quarts) ─────────────

interface Tally {
  id: string;
  /** Quarts d'unité (somme des portions × 4). */
  q: number;
  /** Cigarettes (ou envies) notées. */
  n: number;
}

function tally<T>(items: readonly T[], key: (t: T) => string | undefined | null, q: (t: T) => number = () => 4): Tally[] {
  const m = new Map<string, Tally>();
  for (const it of items) {
    const k = key(it);
    if (!k) continue;
    const t = m.get(k) ?? { id: k, q: 0, n: 0 };
    t.q += q(it);
    t.n += 1;
    m.set(k, t);
  }
  return [...m.values()].sort((a, b) => b.q - a.q || b.n - a.n || (a.id < b.id ? -1 : 1));
}

interface Lead {
  top: Tally;
  second: Tally | null;
  /** Part de `top` dans `totalQ`, 0..1. */
  share: number;
}

/**
 * Premier de la liste, seulement s'il est net : au moins 5 occurrences, au moins 25 % du total,
 * et un vrai écart avec le suivant (au moins une cigarette d'écart ET 25 % de plus).
 */
function clearLead(list: readonly Tally[], totalQ: number): Lead | null {
  const top = list[0];
  if (!top || totalQ <= 0 || top.n < MIN_OCCURRENCES) return null;
  const second = list[1] ?? null;
  const share = top.q / totalQ;
  if (share < 0.25) return null;
  if (second && !(top.q - second.q >= Math.max(4, 0.12 * totalQ) && top.q >= second.q * 1.25)) return null;
  return { top, second, share };
}

const sumQ = (l: readonly Tally[]) => l.reduce((a, t) => a + t.q, 0);

const inRange = (k: DayKey, r: { from: DayKey; to: DayKey }) => k >= r.from && k <= r.to;

/** Cigarettes avec un motif ou un contexte noté. */
export const isDetailed = (s: Smoke): boolean => !!s.trigger || !isEmptyContext(s.context);

// ───────────── Calcul ─────────────

/**
 * Analyse les cigarettes et les envies d'une plage de jours.
 * `now` fixe « aujourd'hui » (les jours après `now` sont ignorés) ; les fenêtres relatives (14 jours, semaine contre
 * semaine) se comptent depuis la fin de la plage.
 */
export function insights(
  smokesIn: readonly Smoke[],
  cravingsIn: readonly Craving[],
  range: InsightsRange,
  now: number,
  opts: InsightsOptions = {},
): InsightsResult {
  const tz = opts.tz;
  const smokes = smokesIn.filter((s) => inRange(s.dayKey, range) && s.ts <= now + 60_000);
  const cravings = cravingsIn.filter((c) => inRange(c.dayKey, range) && c.startedAt <= now + 60_000);
  const hourOf = (s: Smoke) => wallParts(s.ts, tz).h;
  const detailed = smokes.filter(isDetailed);
  const charts = buildCharts(smokes, range, hourOf);

  const base = { range, smokes: smokes.length, detailed: detailed.length, need: MIN_DETAILED, charts };
  if (detailed.length < MIN_DETAILED) return { ...base, state: 'waiting', items: [], alternatives: [] };

  const items: Insight[] = [];
  const focus: { trigger?: string; emotion?: string; automatic?: boolean } = {};

  // 1. Motif principal des 14 derniers jours.
  const w14: InsightsRange = { from: maxKey(range.from, addDays(range.to, -13)), to: range.to };
  const withTrigger14 = smokes.filter((s) => s.trigger && s.trigger !== 'autre' && inRange(s.dayKey, w14));
  {
    const list = tally(withTrigger14, (s) => s.trigger, quartersOf);
    const lead = clearLead(list, sumQ(list));
    if (lead) {
      const days = diffDays(w14.from, w14.to) + 1;
      const where = days >= 14 ? 'sur les 14 derniers jours' : `sur les ${days} derniers jours`;
      items.push({
        id: 'main_trigger',
        title: 'Ton motif principal',
        text: `Souvent, ${cEst(lead.top.id)} : ${formatCount(fromQuarters(lead.top.q))} cigarettes sur ${formatCount(fromQuarters(sumQ(list)))} avec un motif noté (${pct(lead.share)} %), ${where}.`,
        figure: `${pct(lead.share)} %`,
        n: lead.top.n,
        tone: 'neutral',
      });
      focus.trigger = lead.top.id;
    }
  }

  // 2. Tranche horaire la plus chargée, et son motif dominant.
  {
    const list = tally(smokes, (s) => bandOfHour(hourOf(s)).id, quartersOf);
    const total = sumQ(list);
    // « Le plus chargé » n'a de sens qu'avec de quoi comparer : au moins 8 cigarettes sur la plage.
    const lead = total >= 32 ? clearLead(list, total) : null;
    if (lead) {
      const band = TIME_BANDS.find((b) => b.id === lead.top.id) as TimeBand;
      const inBand = smokes.filter((s) => bandOfHour(hourOf(s)).id === band.id);
      let extra = '';
      const trigList = tally(inBand.filter((s) => s.trigger && s.trigger !== 'autre'), (s) => s.trigger, quartersOf);
      const trigLead = clearLead(trigList, sumQ(trigList));
      if (trigLead) {
        extra = `, surtout autour ${deName(trigLead.top.id)}`;
        focus.trigger ??= trigLead.top.id;
      } else {
        const emoList = tally(inBand.filter((s) => s.context?.emotion && s.context.emotion !== 'rien'), (s) => s.context?.emotion, quartersOf);
        const emoLead = clearLead(emoList, sumQ(emoList));
        if (emoLead) extra = `, souvent avec ${EMOTION_PHRASE[emoLead.top.id] ?? emotionLabel(emoLead.top.id)}`;
      }
      items.push({
        id: 'busiest_band',
        title: 'Ton moment le plus chargé',
        text: `Il semble que ${band.phrase} soit ton moment le plus chargé : ${formatCount(fromQuarters(lead.top.q))} cigarettes sur ${formatCount(fromQuarters(total))} (${pct(lead.share)} %)${extra}.`,
        figure: band.label,
        n: lead.top.n,
        tone: 'neutral',
      });
    }
  }

  // 3. Part de cigarettes automatiques, puis son évolution.
  const withContext = smokes.filter((s) => !isEmptyContext(s.context));
  {
    const autoList = withContext.filter((s) => s.context?.automatic);
    const totalQ = withContext.reduce((a, s) => a + quartersOf(s), 0);
    const autoQ = autoList.reduce((a, s) => a + quartersOf(s), 0);
    if (autoList.length >= MIN_OCCURRENCES && totalQ > 0 && autoQ / totalQ >= 0.15) {
      items.push({
        id: 'automatic_share',
        title: 'Les cigarettes automatiques',
        text: `Environ ${pct(autoQ / totalQ)} % de tes cigarettes détaillées sont automatiques : tu n'avais pas vraiment envie, c'était le geste.`,
        figure: `${pct(autoQ / totalQ)} %`,
        n: autoList.length,
        tone: 'neutral',
      });
      focus.automatic = true;
    }
    // Évolution : la dernière semaine contre la semaine d'avant, si les deux ont assez de cigarettes détaillées.
    if (range.from <= addDays(range.to, -13)) {
      const recent = share(withContext, { from: addDays(range.to, -6), to: range.to });
      const prev = share(withContext, { from: addDays(range.to, -13), to: addDays(range.to, -7) });
      if (recent && prev && recent.n >= MIN_OCCURRENCES && prev.n >= MIN_OCCURRENCES && Math.abs(recent.share - prev.share) >= 0.1) {
        const down = recent.share < prev.share;
        items.push({
          id: 'automatic_trend',
          title: 'Les automatiques, semaine après semaine',
          text: `Cette semaine, ${pct(recent.share)} % de tes cigarettes détaillées sont automatiques, contre ${pct(prev.share)} % la semaine d'avant : ${down ? 'ça semble baisser, tu les vois de plus en plus venir' : 'ça semble remonter, une période où le geste prend un peu plus de place'}.`,
          figure: `${down ? '−' : '+'}${Math.abs(pct(recent.share) - pct(prev.share))} pts`,
          n: recent.n + prev.n,
          tone: down ? 'good' : 'neutral',
        });
      }
    }
  }

  // 4. Émotion la plus liée aux cigarettes du soir.
  {
    const evening = smokes.filter((s) => {
      const b = bandOfHour(hourOf(s)).id;
      return (b === 'soir' || b === 'nuit') && s.context?.emotion;
    });
    const list = tally(evening, (s) => s.context?.emotion, quartersOf);
    const lead = clearLead(list, sumQ(list));
    if (lead && lead.top.id !== 'rien') {
      items.push({
        id: 'evening_emotion',
        title: 'Le soir, ce que tu ressens',
        text: `Le soir, il semble que ${EMOTION_PHRASE[lead.top.id] ?? emotionLabel(lead.top.id)} accompagne souvent tes cigarettes : ${formatCount(fromQuarters(lead.top.q))} sur ${formatCount(fromQuarters(sumQ(list)))} (${pct(lead.share)} %).`,
        figure: emotionLabel(lead.top.id),
        n: lead.top.n,
        tone: 'neutral',
      });
      focus.emotion = lead.top.id;
    }
  }

  // 5. Forte envie contre réflexe.
  {
    const strong = smokes.filter((s) => (s.context?.intensity ?? 0) >= 4 && !s.context?.automatic);
    const auto = smokes.filter((s) => s.context?.automatic);
    const sq = strong.reduce((a, s) => a + quartersOf(s), 0);
    const aq = auto.reduce((a, s) => a + quartersOf(s), 0);
    const gap = Math.max(4, 0.15 * (sq + aq));
    if (strong.length >= MIN_OCCURRENCES && sq - aq >= gap) {
      items.push({
        id: 'craving_vs_automatic',
        title: 'Envie forte ou réflexe ?',
        text: `Il semble que tes cigarettes viennent plus souvent d'une vraie envie forte (${formatCount(fromQuarters(sq))}) que d'un réflexe (${formatCount(fromQuarters(aq))}). Là, respirer ou attendre quelques minutes peut aider l'envie à retomber.`,
        figure: `${formatCount(fromQuarters(sq))} contre ${formatCount(fromQuarters(aq))}`,
        n: strong.length,
        tone: 'neutral',
      });
    } else if (auto.length >= MIN_OCCURRENCES && aq - sq >= gap) {
      items.push({
        id: 'craving_vs_automatic',
        title: 'Envie forte ou réflexe ?',
        text: `Il semble que tes cigarettes viennent plus souvent d'un réflexe (${formatCount(fromQuarters(aq))}) que d'une envie forte (${formatCount(fromQuarters(sq))}). Celles-là, une petite pause d'une minute avant d'allumer suffit parfois à les laisser passer.`,
        figure: `${formatCount(fromQuarters(aq))} contre ${formatCount(fromQuarters(sq))}`,
        n: auto.length,
        tone: 'neutral',
      });
      focus.automatic = true;
    }
  }

  // 6. Évolution d'un motif sur deux semaines.
  if (range.from <= addDays(range.to, -13)) {
    const recentR = { from: addDays(range.to, -6), to: range.to };
    const prevR = { from: addDays(range.to, -13), to: addDays(range.to, -7) };
    const recentS = smokes.filter((s) => s.trigger && s.trigger !== 'autre' && inRange(s.dayKey, recentR));
    const prevS = smokes.filter((s) => s.trigger && s.trigger !== 'autre' && inRange(s.dayKey, prevR));
    // Garde-fou : la semaine d'avant doit avoir de quoi comparer (sinon c'est juste le début de l'usage).
    if (prevS.length >= MIN_OCCURRENCES && recentS.length >= 1) {
      const r = new Map(tally(recentS, (s) => s.trigger, quartersOf).map((t) => [t.id, t]));
      const p = new Map(tally(prevS, (s) => s.trigger, quartersOf).map((t) => [t.id, t]));
      const rows = [...new Set([...r.keys(), ...p.keys()])]
        .map((id) => {
          const a = r.get(id)?.q ?? 0;
          const b = p.get(id)?.q ?? 0;
          return { id, a, b, n: (r.get(id)?.n ?? 0) + (p.get(id)?.n ?? 0), diff: a - b };
        })
        .filter((x) => x.n >= MIN_OCCURRENCES && Math.abs(x.diff) >= 8 && Math.abs(x.diff) / Math.max(x.a, x.b) >= 0.4);
      // Le plus grand mouvement ; à égalité, la bonne nouvelle d'abord.
      const pick = [...rows].sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff) || x.diff - y.diff)[0];
      if (pick) {
        const cmp = `${formatCount(fromQuarters(pick.a))} contre ${formatCount(fromQuarters(pick.b))} la semaine d'avant`;
        items.push({
          id: 'trigger_trend',
          title: 'Un motif qui bouge',
          text:
            pick.diff < 0
              ? `Bonne nouvelle : ${triggerName(pick.id)} ${reviens(pick.id)} moins cette semaine (${cmp}).`
              : `Il semble que ${triggerName(pick.id)} ${reviens(pick.id, true)} plus ces derniers jours (${cmp}). Peut-être un moment où une petite aide serait la bienvenue.`,
          figure: `${pick.diff < 0 ? '−' : '+'}${formatCount(fromQuarters(Math.abs(pick.diff)))}`,
          n: pick.n,
          tone: pick.diff < 0 ? 'good' : 'neutral',
        });
      }
    }
  }

  // 7. Ce qui a aidé à tenir une envie.
  {
    const done = cravings;
    const heldRate = (list: readonly Craving[]) => (list.length ? list.filter((c) => c.outcome === 'resisted').length / list.length : 0);
    const best = ACTIVITIES.map((a) => {
      const withA = done.filter((c) => c.activities?.includes(a.id));
      const without = done.filter((c) => !c.activities?.includes(a.id));
      return { id: a.id, withA, without, rate: heldRate(withA), rateWithout: heldRate(without) };
    })
      .filter((x) => x.withA.length >= MIN_OCCURRENCES && x.rate >= 0.6)
      .filter((x) => (x.without.length >= MIN_OCCURRENCES ? x.rate - x.rateWithout >= 0.15 : x.rate >= 0.7))
      .sort((x, y) => y.rate - x.rate || y.withA.length - x.withA.length)[0];
    if (best) {
      const held = best.withA.filter((c) => c.outcome === 'resisted').length;
      items.push({
        id: 'held_activity',
        title: "Ce qui t'aide à tenir",
        text: `Il semble que ${ACTIVITY_PHRASE[best.id] ?? best.id} t'aide à tenir : ${held} envies tenues sur ${best.withA.length} avec ça.`,
        figure: `${held} sur ${best.withA.length}`,
        n: best.withA.length,
        tone: 'good',
      });
    }
    const trig = tally(done, (c) => c.trigger)
      .filter((t) => t.n >= MIN_OCCURRENCES)
      .map((t) => {
        const list = done.filter((c) => c.trigger === t.id);
        const others = done.filter((c) => c.trigger !== t.id);
        return { id: t.id, list, rate: heldRate(list), rateOthers: heldRate(others), others: others.length };
      })
      .filter((x) => x.rate >= 0.6 && (x.others >= MIN_OCCURRENCES ? x.rate - x.rateOthers >= 0.1 : true))
      .sort((x, y) => y.rate - x.rate || y.list.length - x.list.length)[0];
    if (trig) {
      const held = trig.list.filter((c) => c.outcome === 'resisted').length;
      items.push({
        id: 'held_trigger',
        title: 'Là où tu sais tenir',
        text: `Face ${aName(trig.id)}, tu as tenu ${held} envies sur ${trig.list.length} : tu sais déjà comment t'y prendre dans ce moment-là.`,
        figure: `${held} sur ${trig.list.length}`,
        n: trig.list.length,
        tone: 'good',
      });
    }
  }

  return {
    ...base,
    state: items.length > 0 ? 'ready' : 'nothing',
    items,
    alternatives: items.length > 0 ? alternativesFor(focus) : [],
  };
}

function maxKey(a: DayKey, b: DayKey): DayKey {
  return a > b ? a : b;
}

/** Part d'automatiques parmi les cigarettes détaillées d'une plage (null s'il n'y en a pas). */
function share(withContext: readonly Smoke[], r: InsightsRange): { share: number; n: number } | null {
  const list = withContext.filter((s) => inRange(s.dayKey, r));
  const total = list.reduce((a, s) => a + quartersOf(s), 0);
  if (total <= 0) return null;
  const auto = list.filter((s) => s.context?.automatic).reduce((a, s) => a + quartersOf(s), 0);
  return { share: auto / total, n: list.length };
}

// ───────────── Données des graphiques ─────────────

function heatMap(kind: 'trigger' | 'emotion', smokes: readonly Smoke[], hourOf: (s: Smoke) => number): HeatMap {
  const keyOf = (s: Smoke) => (kind === 'trigger' ? s.trigger : s.context?.emotion);
  const tagged = smokes.filter((s) => !!keyOf(s));
  const rowsAll = tally(tagged, keyOf, quartersOf);
  const rows = rowsAll.slice(0, 6);
  const cells = rows.map((r) => {
    const line = new Array<number>(HEAT_BINS.length).fill(0);
    for (const s of tagged) if (keyOf(s) === r.id) line[heatBinOf(hourOf(s))] += quartersOf(s);
    return line.map(fromQuarters);
  });
  return {
    kind,
    rows: rows.map((r) => ({ id: r.id, label: kind === 'trigger' ? triggerLabel(r.id) : emotionLabel(r.id), total: fromQuarters(r.q) })),
    cols: HEAT_BINS.map((b) => ({ ...b })),
    cells,
    max: Math.max(0, ...cells.flat()),
  };
}

const dmLabel = (k: DayKey) => `${k.slice(8, 10)}/${k.slice(5, 7)}`;

function buildCharts(smokes: readonly Smoke[], range: InsightsRange, hourOf: (s: Smoke) => number): InsightsCharts {
  // Répartition des motifs (part parmi les cigarettes avec un motif).
  const trigList = tally(smokes.filter((s) => s.trigger), (s) => s.trigger, quartersOf);
  const trigTotal = sumQ(trigList);
  const triggers = trigList.map((t) => ({ id: t.id, label: triggerLabel(t.id), count: fromQuarters(t.q), share: trigTotal > 0 ? t.q / trigTotal : 0 }));

  // Automatiques : par jour (14 jours au plus) ou par semaine (8 semaines au plus).
  const spanDays = diffDays(range.from, range.to) + 1;
  const unit: 'day' | 'week' = spanDays <= 14 ? 'day' : 'week';
  const buckets: AutomaticBucket[] = [];
  if (unit === 'day') {
    for (let i = 0; i < spanDays; i++) {
      const k = addDays(range.from, i);
      buckets.push({ key: k, label: dmLabel(k), total: 0, automatic: 0, detailed: 0 });
    }
  } else {
    const weeks = Math.min(8, Math.ceil(spanDays / 7));
    for (let w = weeks - 1; w >= 0; w--) {
      const end = addDays(range.to, -7 * w);
      const start = addDays(end, -6);
      buckets.push({ key: start, label: dmLabel(start), total: 0, automatic: 0, detailed: 0 });
    }
  }
  const idx = (k: DayKey): number => {
    if (unit === 'day') return diffDays(range.from, k);
    const weeksBack = Math.floor(diffDays(k, range.to) / 7);
    return buckets.length - 1 - weeksBack;
  };
  const q = buckets.map(() => ({ total: 0, automatic: 0, detailed: 0 }));
  for (const s of smokes) {
    const i = idx(s.dayKey);
    if (i < 0 || i >= buckets.length) continue;
    q[i].total += quartersOf(s);
    if (!isEmptyContext(s.context)) q[i].detailed += quartersOf(s);
    if (s.context?.automatic) q[i].automatic += quartersOf(s);
  }
  q.forEach((v, i) => {
    buckets[i].total = fromQuarters(v.total);
    buckets[i].automatic = fromQuarters(v.automatic);
    buckets[i].detailed = fromQuarters(v.detailed);
  });

  // Émotion contre intensité de l'envie.
  const byEmotion = new Map<string, number[]>();
  for (const s of smokes) {
    const e = s.context?.emotion;
    const it = s.context?.intensity;
    if (!e || !it) continue;
    const a = byEmotion.get(e) ?? [0, 0, 0, 0, 0];
    a[it - 1] += 1;
    byEmotion.set(e, a);
  }
  const emotionIntensity: EmotionIntensity[] = [...byEmotion.entries()]
    .map(([id, counts]) => {
      const n = counts.reduce((a, b) => a + b, 0);
      const mean = counts.reduce((a, c, i) => a + c * (i + 1), 0) / n;
      return { id, label: emotionLabel(id), n, mean, counts };
    })
    .sort((a, b) => b.mean - a.mean || b.n - a.n);

  return {
    triggers,
    heatTrigger: heatMap('trigger', smokes, hourOf),
    heatEmotion: heatMap('emotion', smokes, hourOf),
    automatic: { unit, buckets },
    emotionIntensity,
  };
}

// ───────────── Idées d'alternatives ─────────────

const BREATH_LINK = { href: '/craving', label: 'Respirer avec Souffle' };
const CRAVING_LINK = { href: '/craving', label: "Ouvrir l'écran d'envie" };

const TRIGGER_IDEAS: Record<string, Omit<Alternative, 'id' | 'forLabel'>> = {
  cafe: { text: "Pour le café, tu peux changer un petit détail du rituel : une autre tasse, un autre endroit, ou un grand verre d'eau avant." },
  stress: { text: 'Quand le stress monte, une minute de cohérence cardiaque ou trois grandes respirations offrent une petite pause avant de décider.', link: BREATH_LINK },
  ennui: { text: "Contre l'ennui, garde une petite occupation à portée de main : un morceau de musique, un jeu, un message à quelqu'un." },
  pause: { text: 'Pendant la pause, une courte marche ou quelques étirements peuvent remplacer le geste en gardant ce moment pour toi.' },
  repas: { text: 'Après le repas, une tisane, un chewing-gum ou se lever de table tout de suite peuvent aider à passer le cap.' },
  verre: { text: "Quand il y a un verre, garder la main occupée (une boisson sans alcool, une paille) ou sortir juste prendre l'air peut aider." },
  social: { text: "En société, prévenir un ami que tu réduis enlève souvent la pression de suivre le groupe dehors." },
  trajet: { text: 'Sur un trajet, une playlist ou un podcast lancés d’avance créent un autre rituel.' },
  telephone: { text: 'Pendant un appel, marcher en parlant ou tenir un stylo occupe les mains.' },
  reveil: { text: 'Au réveil, un grand verre d’eau et quelques minutes à la fenêtre peuvent retarder un peu la première.' },
  habitude: { text: "Quand c'est une habitude, changer l'ordre des gestes (une autre place, un autre moment) la fait souvent perdre un peu de son automatisme." },
};

const EMOTION_IDEAS: Record<string, Omit<Alternative, 'id' | 'forLabel'>> = {
  stress: TRIGGER_IDEAS.stress,
  ennui: TRIGGER_IDEAS.ennui,
  anxiete: { text: "Quand l'anxiété monte, la cohérence cardiaque offre une pause guidée de quelques minutes, à ton rythme.", link: BREATH_LINK },
  tristesse: { text: "Un message à quelqu'un de proche ou une activité douce peuvent accompagner un moment de tristesse." },
  colere: { text: "Quand la colère monte, bouger un peu (marcher vite, monter des escaliers) laisse souvent sortir la tension." },
  fatigue: { text: "Quand la fatigue pèse, un verre d'eau fraîche, un peu d'air ou une courte pause les yeux fermés peuvent aider." },
};

const AUTOMATIC_IDEA: Omit<Alternative, 'id' | 'forLabel'> = {
  text: "Pour les cigarettes automatiques, une pause d'une minute avant d'allumer permet souvent de voir si l'envie est vraiment là.",
  link: CRAVING_LINK,
};

/** Idées liées au motif ou à l'émotion dominants (au plus trois, une phrase chacune). */
export function alternativesFor(focus: { trigger?: string; emotion?: string; automatic?: boolean }): Alternative[] {
  const out: Alternative[] = [];
  const seen = new Set<string>();
  const add = (id: string, forLabel: string, idea?: Omit<Alternative, 'id' | 'forLabel'>) => {
    if (!idea || seen.has(idea.text)) return;
    seen.add(idea.text);
    out.push({ id, forLabel, ...idea });
  };
  if (focus.trigger) add(`trigger:${focus.trigger}`, `Pour ${triggerName(focus.trigger)}`, TRIGGER_IDEAS[focus.trigger]);
  if (focus.emotion) add(`emotion:${focus.emotion}`, `Quand ${EMOTION_PHRASE[focus.emotion] ?? focus.emotion} est là`, EMOTION_IDEAS[focus.emotion]);
  if (focus.automatic) add('automatic', 'Pour les automatiques', AUTOMATIC_IDEA);
  return out.slice(0, 3);
}

// ───────────── Récapitulatif d'une journée ─────────────

export interface DayWhy {
  /** Cigarettes du jour avec un motif ou un contexte noté. */
  detailed: number;
  /** Morceaux de phrase prêts à afficher (« Café ×2 », « 1 automatique », « envie moyenne 3/5 »). */
  parts: string[];
}

/** Petit récapitulatif du « pourquoi » d'une journée (null s'il n'y a rien de noté). */
export function dayWhy(smokes: readonly Smoke[]): DayWhy | null {
  const det = smokes.filter(isDetailed);
  if (det.length === 0) return null;
  const parts: string[] = [];
  const trig = tally(det, (s) => s.trigger);
  for (const t of trig.slice(0, 3)) parts.push(t.n > 1 ? `${triggerLabel(t.id)} ×${t.n}` : triggerLabel(t.id));
  const emo = tally(det, (s) => s.context?.emotion);
  for (const e of emo.slice(0, 2)) parts.push(e.n > 1 ? `${emotionLabel(e.id)} ×${e.n}` : emotionLabel(e.id));
  const auto = det.filter((s) => s.context?.automatic).length;
  if (auto > 0) parts.push(auto > 1 ? `${auto} automatiques` : '1 automatique');
  const its = det.map((s) => s.context?.intensity).filter((x): x is NonNullable<typeof x> => !!x);
  if (its.length > 0) {
    const mean = its.reduce((a, b) => a + b, 0) / its.length;
    parts.push(`envie moyenne ${formatCount(Math.round(mean * 2) / 2)}/5`);
  }
  return { detailed: det.length, parts };
}
