/**
 * Sélecteurs dérivés prêts à l'emploi pour les écrans. Fonctions pures de l'état (`AppData`) et d'un instant.
 * Les résultats sont mémoïsés par (révision des données, instant) : appeler deux fois donne la même référence.
 */
import { CATALOG } from '../data';
import {
  addDays,
  buildTimeline,
  clockOf,
  computeStats,
  computeTimer,
  createEvaluator,
  currentSoftStreak,
  dayWhy,
  formatCount,
  insights,
  portionOf,
  snapQuarter,
  dayBounds,
  dayKeyOf,
  describeCondition,
  diffDays,
  evalCondition,
  formatDuration,
  isEditableDay,
  makeEnv,
  minToHhmm,
  moodFor,
  buildPool,
  souffleOfTheDay,
  stepDaysOf,
  bestSoftStreak,
  wallParts,
  weekStartOf,
  planBudgets,
  resolveRange,
  planStepsOf,
  DAILY_HEAT_CAP,
  QUEST_HEAT,
  type Celebration,
  type CollectionState,
  type Creature,
  type DayFacts,
  type DayKey,
  type DayWhy,
  type EggOffer,
  type GoalProgress,
  type InsightsResult,
  type Journal,
  type Mood,
  type Outfit,
  type OwnedCreature,
  type Portion,
  type Profile,
  type Quest,
  type SmokeContext,
  type SouffleLook,
  type StatsRange,
  type StatsResult,
  type Timeline,
  type TimerState,
  type Leaf,
} from '../engine';
import type { Evaluation } from '../engine/dsl';

/** Ce que les sélecteurs lisent de l'état du store. */
export interface AppData {
  profile: Profile | null;
  journal: Journal;
  collection: CollectionState | null;
  now: number;
  /** Révision monotone des données (clé de mémoïsation). */
  rev: number;
}

export const evaluator = createEvaluator(CATALOG);

// ───────────── Mémoïsation ─────────────

function memo<A extends unknown[], R>(fn: (s: AppData, ...a: A) => R, key: (s: AppData, ...a: A) => string): (s: AppData, ...a: A) => R {
  const cache = new Map<string, R>();
  return (s, ...a) => {
    const k = `${s.rev}|${key(s, ...a)}`;
    if (cache.has(k)) return cache.get(k) as R;
    const r = fn(s, ...a);
    if (cache.size > 12) cache.delete(cache.keys().next().value as string);
    cache.set(k, r);
    return r;
  };
}

/** Chronologie à l'instant donné (null sans profil). */
export const timelineAt = memo(
  (s: AppData, now: number): Timeline | null => (s.profile ? buildTimeline(s.profile, s.journal, now) : null),
  (s, now) => (s.profile ? dayKeyOf(now, s.profile.cutoffMin, s.profile.tz) : 'none'),
);

// ───────────── Vue d'un jour ─────────────

/** Une cigarette prête à afficher. */
export interface SmokeRow {
  id: string;
  ts: number;
  /** Heure locale « HH:MM ». */
  hhmm: string;
  trigger?: string;
  source: 'live' | 'rattrapage';
  /** Portion fumée (1 = entière). */
  portion: Portion;
  /** Contexte noté (émotion, lieu, compagnie, intensité, réflexe, note), le cas échéant. */
  context?: SmokeContext;
}

/** Détail d'un jour (journal, rattrapage, clôture). */
export interface DayView {
  dayKey: DayKey;
  isToday: boolean;
  isFuture: boolean;
  /** Modifiable (rattrapage : aujourd'hui et les 30 jours précédents). */
  editable: boolean;
  status: 'suivi' | 'off' | 'clos';
  off: boolean;
  followed: boolean;
  reviewed: boolean;
  review: Journal['reviews'][number] | null;
  smokes: SmokeRow[];
  /** Somme des portions du jour (2,5 pour une demie et deux entières). */
  count: number;
  budget: number | null;
  /** Au-dessus du budget (affichage lavande). */
  over: boolean;
  /** Sous ou égal au budget. */
  withinBudget: boolean;
  step: number;
  cravings: Journal['cravings'];
  breathing: Journal['breathing'];
  /** Petit récapitulatif du « pourquoi » du jour (null si aucun motif ni contexte noté). */
  why: DayWhy | null;
  /** Le bilan du soir peut être fait (jour modifiable, pas off, pas déjà clos). */
  canClose: boolean;
}

function dayView(tl: Timeline, key: DayKey): DayView {
  const d: DayFacts | undefined = tl.byKey.get(key);
  const p = tl.profile;
  const isFuture = key > tl.today;
  const editable = isEditableDay(key, tl.today) && key >= p.firstDay;
  const smokes: SmokeRow[] = (d?.smokes ?? []).map((s) => ({
    id: s.id,
    ts: s.ts,
    hhmm: clockOf(s.ts, p.tz),
    trigger: s.trigger,
    source: s.source,
    portion: portionOf(s),
    ...(s.context ? { context: s.context } : {}),
  }));
  const count = d?.count ?? 0;
  const budget = d?.budget ?? null;
  return {
    dayKey: key,
    isToday: key === tl.today,
    isFuture,
    editable,
    status: d?.status ?? 'suivi',
    off: d?.off ?? false,
    followed: d?.followed ?? false,
    reviewed: d?.reviewed ?? false,
    review: d?.review ?? null,
    smokes,
    count,
    budget,
    over: budget !== null && count > budget,
    withinBudget: budget !== null && count <= budget,
    step: d?.step ?? tl.step,
    cravings: d?.cravings ?? [],
    breathing: d?.breathing ?? [],
    why: dayWhy(d?.smokes ?? []),
    canClose: editable && !(d?.off ?? false) && (d?.status ?? 'suivi') !== 'clos' && !isFuture,
  };
}

/** Détail d'un jour logique. Null sans profil. */
export const selectDay = memo(
  (s: AppData, dayKey: DayKey): DayView | null => {
    const tl = timelineAt(s, s.now);
    return tl ? dayView(tl, dayKey) : null;
  },
  (s, dayKey) => `${dayKey}|${s.profile ? dayKeyOf(s.now, s.profile.cutoffMin, s.profile.tz) : ''}`,
);

/** Cases du calendrier d'un mois (« YYYY-MM »). */
export interface CalendarCell {
  dayKey: DayKey;
  inMonth: boolean;
  isToday: boolean;
  /** none = rien noté ; under = sous ou égal au budget ; over = au-dessus ; off ; future. */
  tone: 'none' | 'under' | 'over' | 'off' | 'future';
  count: number | null;
}

/** Calendrier mensuel commençant un lundi, 6 semaines maximum. */
export function selectCalendar(s: AppData, month: string): CalendarCell[] {
  const tl = timelineAt(s, s.now);
  if (!tl) return [];
  const first = `${month}-01`;
  const gridStart = weekStartOf(first);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const k = addDays(gridStart, i);
    const d = tl.byKey.get(k);
    let tone: CalendarCell['tone'] = 'none';
    if (k > tl.today) tone = 'future';
    else if (d?.off) tone = 'off';
    else if (d?.followed) tone = d.over ? 'over' : 'under';
    cells.push({ dayKey: k, inMonth: k.startsWith(month), isToday: k === tl.today, tone, count: d?.followed ? d.count : null });
  }
  return cells.slice(35).every((x) => !x.inMonth) ? cells.slice(0, 35) : cells;
}

// ───────────── Accueil ─────────────

/** Une bulle du budget. */
export type BubbleState = 'taken' | 'free' | 'over';

export interface TodayView {
  dayKey: DayKey;
  now: number;
  day: DayView;
  count: number;
  budget: number | null;
  remaining: number;
  /** Une bulle par cigarette du budget (prises, libres) puis une par dépassement. */
  bubbles: BubbleState[];
  timer: TimerState;
  /** Phrase pour la fenêtre (jamais une interdiction). */
  windowText: string;
  frise: {
    startTs: number;
    endTs: number;
    /** Position du « maintenant » entre 0 et 1. */
    nowX: number;
    smokes: Array<{ id: string; ts: number; x: number; portion: Portion }>;
    slots: Array<{ at: number; x: number }>;
    nextWindow: { at: number; x: number } | null;
  };
  mood: Mood;
  look: SouffleLook;
  bubble: { id: string; text: string };
  streak: { current: number; best: number };
  lastSmokeTs: number | null;
  /** Bilan du soir possible / déjà fait. */
  canReview: boolean;
  reviewed: boolean;
  /** Il est tard : la journée se termine bientôt (suggestion douce du bilan). */
  eveningSoon: boolean;
  egg: { phase: 'none' | 'choose' | 'incubating' | 'ready' | 'resting'; heat: number; cost: number; ratio: number };
  step: number;
  stepCount: number;
  goal: GoalProgress;
  quest: { day: QuestView | null; week: QuestView | null; dayOffer: QuestView[] };
  pendingCelebrations: number;
  dayNumber: number;
}

/** Une quête avec son état. */
export interface QuestView {
  quest: Quest;
  done: boolean;
  /** Progression 0..1 sur la plage. */
  progress: number;
  heat: number;
}

function questViews(_s: AppData, tl: Timeline, c: CollectionState): TodayView['quest'] {
  const env = makeEnv(CATALOG, c, tl.today);
  const q = c.quests;
  const view = (quest: Quest | undefined, done: boolean, week: boolean): QuestView | null => {
    if (!quest) return null;
    const range = week && q.weekStart ? { from: q.weekStart, to: addDays(q.weekStart, 6) } : { from: tl.today, to: tl.today };
    const ev = evalCondition(quest.when, env, { range, adjustForOff: week });
    return { quest, done, progress: done ? 1 : ev.progress, heat: quest.reward.heat };
  };
  const byId = (id?: string) => CATALOG.quests.find((x) => x.id === id);
  return {
    day: view(byId(q.dayId), q.doneDay, false),
    week: view(byId(q.weekId), q.doneWeek, true),
    dayOffer: q.dayOffer.map((id) => view(byId(id), false, false)).filter((x): x is QuestView => !!x),
  };
}

function bubbleMessage(ctx: {
  seed: string;
  firstDay: boolean;
  count: number;
  over: boolean;
  reviewed: boolean;
  welcome: boolean;
  eggReady: boolean;
  yesterdayHeavy: boolean;
  evening: boolean;
  status: TimerState['status'];
  morning: boolean;
}): { id: string; text: string } {
  const pick = (id: string, texts: string[]) => {
    let h = 0;
    for (const ch of ctx.seed + id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { id, text: texts[h % texts.length] };
  };
  if (ctx.firstDay && ctx.count === 0) return pick('first', ["Coucou ! Je suis Souffle. On avance ensemble, à ton rythme.", "Bienvenue ! Pas besoin d'être parfait : noter, c'est déjà avancer."]);
  if (ctx.welcome) return pick('welcome', ["Souffle t'a gardé ta place. L'œuf est resté au chaud.", "Souffle est content de te revoir."]);
  if (ctx.eggReady) return pick('egg', ["Quelque chose bouge dans l'œuf. Tu l'as bien couvé.", "L'œuf frémit : touche-le quand tu veux !"]);
  if (ctx.over) return pick('over', ["Une journée plus lourde ne retire rien à ta collection. On avance.", "Dur, cette journée. Tu la notes quand même, c'est ça qui compte."]);
  if (ctx.reviewed) return pick('reviewed', ["Bilan fait. Dors bien, à demain !", "Journée bouclée. Souffle est fier de toi."]);
  if (ctx.yesterdayHeavy && ctx.count === 0) return pick('heavy', ["Hier a été plus lourd ? Aujourd'hui est une nouvelle page.", "On repart d'ici, doucement."]);
  if (ctx.evening) return pick('evening', ["Quand tu veux, on fait le point sur ta journée.", "Un petit bilan avant de te coucher ?"]);
  if (ctx.status === 'open') return pick('open', ["La fenêtre est ouverte, mais rien ne t'y oblige.", "Tu peux attendre encore un peu, ou pas : c'est toi qui vois."]);
  if (ctx.status === 'early') return pick('early', ["Encore un peu de temps devant toi. Un grand souffle ?", "Tu as de l'avance, c'est bien. Souffle respire avec toi."]);
  if (ctx.morning) return pick('morning', ["Bonjour ! Belle journée pour avancer.", "Un nouveau jour, un petit pas de plus."]);
  return pick('day', ["Je suis là si tu as besoin.", "Tu fais déjà plus que tu ne crois."]);
}

/** Ce que l'écran d'accueil affiche. Null sans profil. */
export const selectToday = memo(
  (s: AppData, now: number): TodayView | null => {
    const p = s.profile;
    const c = s.collection;
    const tl = timelineAt(s, now);
    if (!p || !c || !tl) return null;
    const today = tl.today;
    const day = dayView(tl, today);
    const facts = tl.byKey.get(today)!;
    const bounds = dayBounds(today, p.cutoffMin, p.tz);
    const timer = computeTimer({
      dayKey: today,
      wakeMin: p.wakeMin,
      cutoffMin: p.cutoffMin,
      tz: p.tz,
      mode: p.timerMode,
      budget: facts.budget,
      smokeTimes: day.smokes.map((x) => x.ts),
      smokePortions: day.smokes.map((x) => x.portion),
      now,
    });
    const budget = facts.budget;
    const count = day.count;
    // Une bulle par cigarette du budget ; une portion entamée occupe une bulle (partiellement remplie à l'écran).
    const whole = Math.ceil(count);
    const bubbles: BubbleState[] = [];
    if (budget !== null) {
      for (let i = 0; i < budget; i++) bubbles.push(i < whole ? 'taken' : 'free');
      for (let i = budget; i < whole; i++) bubbles.push('over');
    } else for (let i = 0; i < whole; i++) bubbles.push('taken');
    const span = Math.max(1, bounds.end - timer.wakeAt);
    const x = (t: number) => Math.min(1, Math.max(0, (t - timer.wakeAt) / span));
    let windowText: string;
    if (budget === null) windowText = count === 0 ? "Pas de budget pour l'instant : note simplement tes cigarettes." : `${formatCount(count)} noté${count >= 2 ? 'es' : 'e'} aujourd'hui.`;
    else if (budget === 0) windowText = count === 0 ? "Journée sans cigarette jusqu'ici. Souffle est fier." : "Une journée plus lourde ne retire rien. On avance.";
    else if (timer.status === 'free') windowText = `Il te reste ${formatCount(timer.remaining)} sur ${budget} aujourd'hui, à ton rythme.`;
    else if (timer.status === 'budget_reached') windowText = timer.over ? "Tu as dépassé ton budget du jour. C'est noté, sans reproche." : "Ton budget du jour est atteint. Tu peux tenir jusqu'à demain.";
    else if (timer.status === 'open') windowText = 'Une fenêtre est ouverte. Tu peux aussi attendre encore un peu.';
    else if (timer.nextWindowAt !== null) windowText = `Prochaine fenêtre à ${clockOf(timer.nextWindowAt, p.tz)}, dans ${formatDuration(timer.msUntilOpen)}.`;
    else windowText = "Plus de fenêtre prévue aujourd'hui.";

    const wall = wallParts(now, p.tz);
    const minutes = wall.h * 60 + wall.mi;
    const prev = tl.byKey.get(addDays(today, -1));
    const yesterdayHeavy = !!prev && prev.followed && prev.over;
    const look = c.looks[today] ?? souffleOfTheDay(today, buildPool(CATALOG, c), c.looks, c.favoriteLook);
    const mood = moodFor({
      minutes,
      wakeMin: p.wakeMin,
      cutoffMin: p.cutoffMin,
      over: day.over,
      closed: day.status === 'clos',
      yesterdayHeavy,
      gestureToday: facts.followed,
      celebrating: c.celebrations.length > 0,
    });
    const smokesAll = tl.days.flatMap((d) => (d.dayKey >= addDays(today, -1) ? d.smokes : []));
    const lastSmokeTs = smokesAll.length > 0 ? smokesAll[smokesAll.length - 1].ts : null;
    const states = tl.days.map((d) => [d.dayKey, { followed: d.followed, off: d.off }] as const);
    const eveningSoon = now >= bounds.end - 3 * 3_600_000 && now < bounds.end;
    const egg = c.egg;
    const eggView: TodayView['egg'] = egg
      ? { phase: egg.status === 'ready' ? 'ready' : 'incubating', heat: egg.heat, cost: egg.cost, ratio: Math.min(1, egg.heat / egg.cost) }
      : c.eggOffers && c.eggOffers.length > 0
        ? { phase: 'choose', heat: 0, cost: 0, ratio: 0 }
        : { phase: Object.keys(c.creatures).length > 0 ? 'resting' : 'none', heat: 0, cost: 0, ratio: 0 };
    const welcome = c.celebrations.some((x) => x.kind === 'welcome');
    return {
      dayKey: today,
      now,
      day,
      count,
      budget,
      remaining: budget === null ? 0 : snapQuarter(Math.max(0, budget - count)),
      bubbles,
      timer,
      windowText,
      frise: {
        startTs: timer.wakeAt,
        endTs: bounds.end,
        nowX: x(now),
        smokes: day.smokes.map((sm) => ({ id: sm.id, ts: sm.ts, x: x(sm.ts), portion: sm.portion })),
        slots: timer.slots.map((at) => ({ at, x: x(at) })),
        nextWindow: timer.nextWindowAt !== null ? { at: timer.nextWindowAt, x: x(timer.nextWindowAt) } : null,
      },
      mood,
      look,
      bubble: bubbleMessage({
        seed: today + Math.floor(minutes / 180),
        firstDay: today === p.firstDay,
        count,
        over: day.over,
        reviewed: day.status === 'clos',
        welcome,
        eggReady: egg?.status === 'ready',
        yesterdayHeavy,
        evening: eveningSoon && day.canClose,
        status: timer.status,
        morning: minutes < 12 * 60,
      }),
      streak: { current: currentSoftStreak(states, today), best: bestSoftStreak(states) },
      lastSmokeTs,
      canReview: day.canClose,
      reviewed: day.status === 'clos',
      eveningSoon,
      egg: eggView,
      step: tl.step,
      stepCount: planStepsOf(tl.profile),
      goal: tl.goal,
      quest: questViews(s, tl, c),
      pendingCelebrations: c.celebrations.length,
      dayNumber: diffDays(p.firstDay, today) + 1,
    };
  },
  (_s, now) => String(now),
);

// ───────────── Stats ─────────────

/** Statistiques d'une plage (7d, 30d, 90d, all ou {from,to}). Null sans profil. */
export const selectStats = memo(
  (s: AppData, range: StatsRange, now: number): StatsResult | null => {
    const tl = timelineAt(s, now);
    return tl ? computeStats(tl, range, now) : null;
  },
  (_s, range, now) => `${typeof range === 'string' ? range : `${range.from}_${range.to}`}|${now}`,
);

/**
 * « Pourquoi je fume » : constats prudents, graphiques et idées d'une plage (7d, 30d, 90d, all ou {from,to}).
 * Les jours off sont transparents, comme partout. Null sans profil.
 */
export const selectInsights = memo(
  (s: AppData, range: StatsRange, now: number): InsightsResult | null => {
    const tl = timelineAt(s, now);
    if (!tl) return null;
    const r = resolveRange(range, tl);
    const days = tl.days.filter((d) => !d.off && d.dayKey >= r.from && d.dayKey <= r.to);
    return insights(
      days.flatMap((d) => d.smokes),
      days.flatMap((d) => d.cravings),
      r,
      now,
      { tz: tl.profile.tz },
    );
  },
  (_s, range, now) => `${typeof range === 'string' ? range : `${range.from}_${range.to}`}|${now}`,
);

// ───────────── Collection ─────────────

export type CreatureState = 'locked' | 'preview' | 'discovered' | 'evolved';

/** Une carte de créature, avec ce que l'interface a le droit d'afficher selon l'état. */
export interface CreatureEntry {
  id: string;
  num: string;
  state: CreatureState;
  /** Nom affiché (null tant que la créature est verrouillée ou seulement aperçue). */
  displayName: string | null;
  /** Type et rareté visibles seulement à partir de « aperçue ». */
  type: string | null;
  rarity: Creature['rarity'] | null;
  stage: 1 | 2 | 3;
  family: string;
  /** Indice (« Une série de 7 jours suivis ») ; null si verrouillée ou possédée. */
  hint: string | null;
  /** Progression 0..1 vers le déblocage (milestone), null pour œuf/départ/possédée. */
  progress: number | null;
  leaves: Leaf[];
  /** Silhouette d'œuf : « Dans un œuf ». */
  inEgg: boolean;
  owned: OwnedCreature | null;
  /** Nouvelle (jamais ouverte). */
  isNew: boolean;
  /** Créature possédée du niveau précédent de la lignée (pour la frise d'évolution). */
  parentId: string | null;
  creature: Creature;
}

/** Une carte de tenue. */
export interface OutfitEntry {
  id: string;
  name: string;
  slot: Outfit['slot'];
  rarity: Outfit['rarity'];
  owned: boolean;
  hint: string | null;
  progress: number | null;
  outfit: Outfit;
}

/** Un geste qui chauffe l'œuf aujourd'hui. */
export interface HeatGesture {
  id: 'followed' | 'review' | 'craving' | 'breathing';
  label: string;
  heat: number;
  done: boolean;
}

export interface EggView {
  phase: 'none' | 'choose' | 'incubating' | 'ready' | 'resting';
  /** Propositions (n'affichent que le type ou l'emplacement). */
  offers: Array<Pick<EggOffer, 'id' | 'kind' | 'type' | 'slot' | 'tier'>>;
  current: { id: string; heat: number; cost: number; ratio: number; tier: string; kind: 'creature' | 'outfit' } | null;
  /** À 50 % la silhouette (type visible), à 85 % le nom partiel (« P _ _ _ _ »). */
  reveal: 'none' | 'silhouette' | 'name';
  revealType: string | null;
  partialName: string | null;
  /** Gestes du jour et chaleur déjà gagnée aujourd'hui. */
  gestures: HeatGesture[];
  heatToday: number;
  heatCap: number;
  /** Chaleur en attente pour le prochain œuf. */
  carry: number;
}

export interface CollectionView {
  creatures: CreatureEntry[];
  outfits: OutfitEntry[];
  /** Créatures découvertes (« 14 découvertes »). */
  discovered: number;
  /** Créatures cachées non découvertes (« + 3 cachées »). */
  hidden: number;
  newCount: number;
  /** Les trois créatures non possédées les plus proches (bandeau « Bientôt »). */
  soon: CreatureEntry[];
  egg: EggView;
  /** Tenues possédées. */
  outfitsOwned: number;
  celebrations: Celebration[];
  /** Le Nid se repose : tout est possédé. */
  nestResting: boolean;
}

function partialName(name: string): string {
  return [...name].map((ch, i) => (i === 0 || ch === ' ' || ch === '-' || ch === "'" ? ch : '_')).join(' ');
}

/** Toute la collection pour le Nuagédex, l'œuf et la garde-robe. Null sans profil. */
export const selectCollection = memo(
  (s: AppData, now: number): CollectionView | null => {
    const tl = timelineAt(s, now);
    const c = s.collection;
    if (!tl || !c) return null;
    const env = makeEnv(CATALOG, c, tl.today);
    const eggCreatureId = c.egg?.creatureId ?? null;
    const eggRatio = c.egg ? Math.min(1, c.egg.heat / c.egg.cost) : 0;
    const entries: CreatureEntry[] = CATALOG.creatures.map((cr) => {
      const owned = c.creatures[cr.id] ?? null;
      const acq = cr.acquisition;
      let ev: Evaluation | null = null;
      if (!owned && acq.mode === 'milestone') {
        env.selfId = cr.id;
        env.yearly = cr.event?.recurrence === 'yearly';
        ev = evalCondition(acq.unlockWhen, env);
        env.selfId = undefined;
        env.yearly = false;
      }
      const parentMissing = !owned && !!cr.evolvesFrom && !c.creatures[cr.evolvesFrom];
      const inEgg = !owned && acq.mode === 'egg' && eggCreatureId === cr.id && eggRatio >= 0.5;
      let state: CreatureState;
      if (owned) state = cr.stage > 1 ? 'evolved' : 'discovered';
      else if (inEgg) state = 'preview';
      else if (acq.mode === 'egg') state = 'locked';
      else if (cr.reveal === 'secret') state = 'locked';
      else if (cr.reveal === 'progress' && (ev?.progress ?? 0) < 0.4) state = 'locked';
      else state = 'preview';
      const showName = state === 'discovered' || state === 'evolved';
      const showType = state !== 'locked';
      let name: string | null = showName ? cr.name : null;
      if (inEgg && eggRatio >= 0.85) name = partialName(cr.name);
      const hint = owned || state === 'locked' ? null : (cr.hint ?? (acq.mode === 'milestone' ? describeCondition(acq.unlockWhen, CATALOG) : inEgg ? 'Dans un œuf' : null));
      return {
        id: cr.id,
        num: cr.num,
        state,
        displayName: name,
        type: showType ? cr.type : null,
        rarity: showType ? cr.rarity : null,
        stage: cr.stage,
        family: cr.family,
        hint: parentMissing && hint && state !== 'locked' ? `${hint} (après ${CATALOG.creatures.find((x) => x.id === cr.evolvesFrom)?.name ?? 'son parent'})` : hint,
        progress: owned ? null : ev ? (parentMissing ? Math.min(ev.progress, 0.99) : ev.progress) : null,
        leaves: ev?.leaves ?? [],
        inEgg,
        owned,
        isNew: !!owned && owned.revealedAt === undefined,
        parentId: cr.evolvesFrom,
        creature: cr,
      };
    });
    const outfits: OutfitEntry[] = CATALOG.outfits.map((o) => {
      const owned = !!c.outfits[o.id];
      let ev: Evaluation | null = null;
      if (!owned && o.acquisition.mode === 'milestone') {
        env.yearly = o.event?.recurrence === 'yearly';
        ev = evalCondition(o.acquisition.unlockWhen, env);
        env.yearly = false;
      }
      return {
        id: o.id,
        name: o.name,
        slot: o.slot,
        rarity: o.rarity,
        owned,
        hint: owned || o.acquisition.mode !== 'milestone' ? null : describeCondition(o.acquisition.unlockWhen, CATALOG),
        progress: owned ? null : ev ? ev.progress : null,
        outfit: o,
      };
    });
    const discovered = entries.filter((e) => e.owned).length;
    const soon = entries
      .filter((e) => !e.owned && e.progress !== null && e.state !== 'locked')
      .sort((a, b) => (b.progress ?? 0) - (a.progress ?? 0))
      .slice(0, 3);
    // Œuf
    const credit = c.days[tl.today];
    const gestures: HeatGesture[] = [
      { id: 'followed', label: 'Noter ta journée', heat: 3, done: !!credit?.followed },
      { id: 'review', label: 'Faire le bilan du soir', heat: 2, done: !!credit?.reviewed },
      { id: 'craving', label: 'Regarder une envie en face', heat: 1, done: (credit?.cravingsFaced ?? 0) > 0 },
      { id: 'breathing', label: 'Respirer 3 minutes', heat: 1, done: (credit?.breathing ?? 0) > 0 },
    ];
    const egg = c.egg;
    const cr = egg?.creatureId ? CATALOG.creatures.find((x) => x.id === egg.creatureId) : undefined;
    const reveal: EggView['reveal'] = !egg || !cr ? 'none' : eggRatio >= 0.85 ? 'name' : eggRatio >= 0.5 ? 'silhouette' : 'none';
    const hasAll = discovered === CATALOG.creatures.length;
    const phase: EggView['phase'] = egg
      ? egg.status === 'ready' ? 'ready' : 'incubating'
      : c.eggOffers && c.eggOffers.length > 0 ? 'choose' : 'resting';
    const eggView: EggView = {
      phase,
      offers: (c.eggOffers ?? []).map((o) => ({ id: o.id, kind: o.kind, type: o.type, slot: o.slot, tier: o.tier })),
      current: egg ? { id: egg.id, heat: egg.heat, cost: egg.cost, ratio: eggRatio, tier: egg.tier, kind: egg.outfitId ? 'outfit' : 'creature' } : null,
      reveal,
      revealType: reveal !== 'none' && cr ? cr.type : null,
      partialName: reveal === 'name' && cr ? partialName(cr.name) : null,
      gestures,
      heatToday: credit?.heat ?? 0,
      heatCap: DAILY_HEAT_CAP,
      carry: c.heatCarry,
    };
    const hidden = entries.filter((e) => !e.owned && e.creature.reveal === 'secret' && e.creature.acquisition.mode !== 'egg').length;
    return {
      creatures: entries,
      outfits,
      discovered,
      hidden,
      newCount: entries.filter((e) => e.isNew).length,
      soon,
      egg: eggView,
      outfitsOwned: outfits.filter((o) => o.owned).length,
      celebrations: c.celebrations,
      nestResting: hasAll || (phase === 'resting' && !egg),
    };
  },
  (_s, now) => String(now),
);

// ───────────── Souffle du jour ─────────────

export interface SouffleView {
  dayKey: DayKey;
  look: SouffleLook;
  mood: Mood;
  creature: Creature;
  favorite: SouffleLook | null;
  /** Jours passés comme Souffle du jour. */
  companionDays: number;
  /** Aperçu des 7 prochains jours (non garanti : peut changer après un déblocage). */
  preview: Array<{ dayKey: DayKey; look: SouffleLook }>;
}

/** Look du jour, humeur et aperçu des jours à venir. Null sans profil. */
export const selectSouffleOfTheDay = memo(
  (s: AppData, now: number): SouffleView | null => {
    const today = selectToday(s, now);
    const c = s.collection;
    if (!today || !c) return null;
    const pool = buildPool(CATALOG, c);
    const history = { ...c.looks, [today.dayKey]: today.look };
    const preview: SouffleView['preview'] = [];
    for (let i = 1; i <= 7; i++) {
      const k = addDays(today.dayKey, i);
      const look = souffleOfTheDay(k, pool, history, c.favoriteLook);
      history[k] = look;
      preview.push({ dayKey: k, look });
    }
    const cr = CATALOG.creatures.find((x) => x.id === today.look.form.creatureId) ?? CATALOG.creatures[0];
    return {
      dayKey: today.dayKey,
      look: today.look,
      mood: today.mood,
      creature: cr,
      favorite: c.favoriteLook ?? null,
      companionDays: c.creatures[cr.id]?.companionDays ?? 0,
      preview,
    };
  },
  (_s, now) => String(now),
);

// ───────────── Parcours ─────────────

export interface PathStep {
  n: number;
  budget: number | null;
  status: 'done' | 'current' | 'upcoming';
  /** Jours suivis déjà passés dans ce palier (palier courant). */
  daysDone: number;
  /** Durée du palier en jours suivis. */
  daysTotal: number;
}

export interface PathView {
  mode: 'reduction' | 'stop';
  steps: PathStep[];
  currentStep: number;
  /** « Rester sur ce palier » actif. */
  held: boolean;
  holdRemaining: number;
  canHold: boolean;
  /** Jours suivis avant le prochain palier. */
  daysToNextStep: number | null;
  goal: GoalProgress;
  milestones: Array<{ id: string; label: string; reached: boolean }>;
  /** Arrêt total : jours avant la date, ou jours sans cigarette depuis. */
  stop: { stopDay: DayKey; daysUntil: number } | null;
  baseline: number;
  target: number;
  planWeeks: number;
}

/** Les 8 paliers en chemin, la pause, l'objectif. Null sans profil. */
export const selectPath = memo(
  (s: AppData, now: number): PathView | null => {
    const tl = timelineAt(s, now);
    if (!tl) return null;
    const p = tl.profile;
    const nSteps = planStepsOf(p);
    const budgets = planBudgets(p.baseline, p.target, nSteps);
    const stepDays = stepDaysOf(p.planWeeks, nSteps);
    const isStop = p.goalMode === 'stop';
    const current = tl.step;
    const steps: PathStep[] = budgets.map((b, i) => {
      const n = i + 1;
      const start = i * stepDays;
      const done = Math.max(0, Math.min(stepDays, tl.advanceDays - start));
      return {
        n,
        budget: isStop ? (n === nSteps ? 0 : null) : b,
        status: n < current ? 'done' : n === current ? 'current' : 'upcoming',
        daysDone: isStop ? 0 : Math.round(done * 10) / 10,
        daysTotal: isStop ? 0 : stepDays,
      };
    });
    const nextIn = isStop || current >= nSteps ? null : Math.max(1, Math.ceil(current * stepDays - 1e-9 - tl.advanceDays));
    const g = tl.goal;
    const stopDay = p.stopDay;
    return {
      mode: p.goalMode,
      steps,
      currentStep: current,
      held: tl.holdRemaining > 0,
      holdRemaining: tl.holdRemaining,
      canHold: !isStop && current < nSteps,
      daysToNextStep: nextIn,
      goal: g,
      milestones: [
        ...steps.map((st) => ({ id: `step-${st.n}`, label: `Palier ${st.n}`, reached: st.n <= current && (st.n > 1 || tl.followedTotal > 0) })),
        { id: 'goal-days', label: isStop ? '30 jours sans cigarette' : '7 jours à ton objectif', reached: g.goalDays >= g.goalDaysNeeded },
        { id: 'goal', label: 'Objectif atteint', reached: g.reachedOn !== null },
      ],
      stop: isStop && stopDay ? { stopDay, daysUntil: diffDays(tl.today, stopDay) } : null,
      baseline: p.baseline,
      target: p.target,
      planWeeks: p.planWeeks,
    };
  },
  (_s, now) => String(now),
);

export { weekStartOf, minToHhmm, DAILY_HEAT_CAP as HEAT_CAP, QUEST_HEAT };
