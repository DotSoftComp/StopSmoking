/**
 * Collection : chaleur, œuf, déblocages, évolutions, tenues, quêtes. Tout est pur et monotone.
 *
 * Principe : `evaluateUnlocks(state, events, now)` rejoue l'historique projeté en événements et renvoie
 * des résultats atomiques (UnlockResult) ainsi que le nouvel état. `applyResults` est le réducteur
 * idempotent de ces résultats : evaluate(applyResults(s, evaluate(s).results)) ne renvoie plus rien.
 * Rien ne recule : crédits en max/OR, créatures jamais retirées.
 */
import { addDays, dayKeyOf, diffDays, weekStartOf, CATCH_UP_DAYS } from './days';
import { evalCondition, makeEnv, type EvalEnv } from './dsl';
import { fnv1a, rngFrom, shuffled } from './rng';
import type {
  Catalog,
  Celebration,
  CollectionState,
  Creature,
  CreatureId,
  DayCredit,
  DayKey,
  Egg,
  EggOffer,
  EggTier,
  GameEvent,
  HeatReason,
  Outfit,
  OutfitSlot,
  Quest,
  QuestState,
  UnlockResult,
} from './types';

/** Chaleur maximale gagnée par jour logique grâce aux gestes. */
export const DAILY_HEAT_CAP = 8;
/** Coût en chaleur de chaque type d'œuf. */
export const EGG_COSTS = { tutorial: 12, speckled: 40, iridescent: 80 } as const;
/** Bonus uniques. */
export const FIRST_DAY_BONUS = 12;
export const WELCOME_BONUS = 10;
export const WELCOME_MIN_EMPTY_DAYS = 3;
export const WELCOME_COOLDOWN_DAYS = 14;
export const QUEST_HEAT = { day: 2, week: 6 } as const;
/** Une envie compte à partir de 60 s actives, une séance de respiration à partir de 180 s. */
export const MIN_CRAVING_SEC = 60;
export const MIN_BREATHING_SEC = 180;
/** Plafonds par jour (anti-spam). */
export const CAP_CRAVINGS = 5;
export const CAP_BREATHING = 3;
export const CAP_AVOIDED = 40;
/** « Carnet remis à jour » : au plus 3 par semaine. */
export const CORRECTIONS_PER_WEEK = 3;
/** Sorties créditées par jour (anti-spam) et chaleur de geste d'une sortie tentée ou faite (dans le plafond quotidien). */
export const CAP_OUTINGS = 3;
export const OUTING_HEAT = 2;

const RARITY_RANK = { commun: 0, rare: 1, epique: 2, legendaire: 3 } as const;

/** État initial d'une collection (jour 1, aucun déblocage ; le starter arrive à la première évaluation). */
export function createCollection(init: {
  installSalt: string;
  firstDay: DayKey;
  cutoffMin: number;
  tz?: string;
  catalogVersion: string;
}): CollectionState {
  return {
    schemaVersion: 1,
    installSalt: init.installSalt,
    catalogVersionSeen: init.catalogVersion,
    firstDay: init.firstDay,
    prefs: { cutoffMin: init.cutoffMin, tz: init.tz },
    days: {},
    stepMax: 0,
    goals: [],
    creatures: {},
    outfits: {},
    egg: null,
    eggOffers: null,
    eggsHatched: 0,
    heatCarry: 0,
    typeNotOffered: {},
    bonuses: { firstDay: false },
    correctionsThisWeek: { weekStart: init.firstDay, count: 0 },
    quests: { dayOffer: [], doneDay: false, doneWeek: false, weeklyDone: [] },
    looks: {},
    celebrations: [],
    stepCelebrated: 0,
    lastEvaluatedAt: 0,
  };
}

/**
 * Copie de travail d'un état. Copie en profondeur tout ce que le réducteur modifie en place
 * (les crédits de jour ne sont jamais modifiés, seulement remplacés : copie superficielle du registre).
 */
export function cloneState(s: CollectionState): CollectionState {
  return {
    ...s,
    prefs: { ...s.prefs },
    days: { ...s.days },
    goals: s.goals.map((g) => ({ ...g })),
    creatures: Object.fromEntries(Object.entries(s.creatures).map(([k, v]) => [k, { ...v }])),
    outfits: { ...s.outfits },
    egg: s.egg ? { ...s.egg } : null,
    eggOffers: s.eggOffers ? s.eggOffers.map((o) => ({ ...o })) : null,
    typeNotOffered: { ...s.typeNotOffered },
    bonuses: { ...s.bonuses },
    correctionsThisWeek: { ...s.correctionsThisWeek },
    quests: { ...s.quests, dayOffer: [...s.quests.dayOffer], weeklyDone: [...s.quests.weeklyDone] },
    looks: { ...s.looks },
    favoriteLook: s.favoriteLook ? { ...s.favoriteLook, form: { ...s.favoriteLook.form } } : undefined,
    celebrations: s.celebrations.map((c) => ({ ...c })),
  };
}

/** Coût et palier d'un œuf selon son index (0 = œuf de départ, puis tacheté, tacheté, irisé…). */
export function eggTierForIndex(index: number): 'tutorial' | 'speckled' | 'iridescent' {
  if (index === 0) return 'tutorial';
  return (index - 1) % 3 === 2 ? 'iridescent' : 'speckled';
}

const pad4 = (n: number) => String(n).padStart(4, '0');

// ───────────── Réducteur ─────────────

function pushCelebration(s: CollectionState, c: Celebration): void {
  if (!s.celebrations.some((x) => x.id === c.id)) s.celebrations.push(c);
}

/** Applique un résultat sur un état MUTABLE (copie de travail). */
function reduce(s: CollectionState, r: UnlockResult, now: number): void {
  switch (r.kind) {
    case 'credits':
      s.days[r.dayKey] = r.credit;
      break;
    case 'step':
      s.stepMax = Math.max(s.stepMax, r.stepMax);
      break;
    case 'goal':
      if (!s.goals.some((g) => g.goalId === r.goalId)) {
        s.goals.push({ dayKey: r.dayKey, goalId: r.goalId });
        pushCelebration(s, { id: `goal:${r.goalId}`, kind: 'goal', goalId: r.goalId, at: now });
      }
      break;
    case 'heat': {
      let amount = r.amount;
      const egg = s.egg;
      if (egg && egg.status === 'incubating') {
        const take = Math.min(egg.cost - egg.heat, amount);
        egg.heat += take;
        amount -= take;
      }
      s.heatCarry += amount;
      break;
    }
    case 'bonus':
      if (r.bonus === 'firstDay') s.bonuses.firstDay = true;
      else {
        s.bonuses.welcomeOn = r.dayKey;
        pushCelebration(s, { id: `welcome:${r.dayKey}`, kind: 'welcome', at: now });
      }
      break;
    case 'correction_used':
      if (s.correctionsThisWeek.weekStart === r.weekStart) s.correctionsThisWeek.count++;
      else s.correctionsThisWeek = { weekStart: r.weekStart, count: 1 };
      break;
    case 'egg_offers':
      s.eggOffers = r.offers;
      for (const t of r.notOffered) s.typeNotOffered[t] = (s.typeNotOffered[t] ?? 0) + 1;
      for (const o of r.offers) if (o.type) s.typeNotOffered[o.type] = 0;
      break;
    case 'egg_started': {
      const egg: Egg = { ...r.egg, heat: 0, status: 'incubating' };
      const take = Math.min(egg.cost, s.heatCarry);
      egg.heat = take;
      s.heatCarry -= take;
      s.egg = egg;
      s.eggOffers = null;
      break;
    }
    case 'egg_ready':
      if (s.egg && s.egg.id === r.eggId) {
        s.egg.status = 'ready';
        pushCelebration(s, { id: `egg_ready:${r.eggId}`, kind: 'egg_ready', eggId: r.eggId, at: now });
      }
      break;
    case 'egg_hatched':
      if (s.egg && s.egg.id === r.eggId) {
        s.egg = null;
        s.eggsHatched++;
      }
      break;
    case 'creature_unlocked':
      if (!s.creatures[r.creatureId]) {
        s.creatures[r.creatureId] = {
          id: r.creatureId,
          unlockedOn: r.unlockedOn,
          via: r.via,
          eggId: r.eggId,
          unlockedAt: r.at,
          companionDays: 0,
          souvenir: r.souvenir,
        };
        pushCelebration(
          s,
          r.fromId
            ? { id: `evolution:${r.creatureId}`, kind: 'evolution', creatureId: r.creatureId, fromId: r.fromId, at: r.at }
            : { id: `creature:${r.creatureId}`, kind: 'creature', creatureId: r.creatureId, via: r.via, at: r.at },
        );
      }
      break;
    case 'outfit_unlocked':
      if (!s.outfits[r.outfitId]) {
        s.outfits[r.outfitId] = { id: r.outfitId, unlockedOn: r.unlockedOn, via: r.via };
        pushCelebration(s, { id: `outfit:${r.outfitId}`, kind: 'outfit', outfitId: r.outfitId, at: now });
      }
      break;
    case 'quests_offered':
      s.quests = r.quests;
      break;
    case 'quest_done': {
      if (r.cadence === 'day') s.quests.doneDay = true;
      else {
        s.quests.doneWeek = true;
        if (!s.quests.weeklyDone.includes(r.questId)) s.quests.weeklyDone.push(r.questId);
      }
      pushCelebration(s, {
        id: `quest:${r.questId}:${s.quests.dayKey ?? ''}:${s.quests.weekStart ?? ''}`,
        kind: 'quest',
        questId: r.questId,
        heat: r.heat,
        at: now,
      });
      break;
    }
    case 'step_celebrated':
      s.stepCelebrated = Math.max(s.stepCelebrated, r.step);
      pushCelebration(s, { id: `step:${r.step}`, kind: 'step', step: r.step, budget: r.budget, at: now });
      break;
  }
}

/** Réducteur pur : applique des résultats sur une copie de l'état. Idempotent pour les déblocages. */
export function applyResults(state: CollectionState, results: readonly UnlockResult[], now = state.lastEvaluatedAt): CollectionState {
  const s = cloneState(state);
  for (const r of results) reduce(s, r, now);
  return s;
}

// ───────────── Évaluateur ─────────────

/** Sortie d'une évaluation : nouvel état et résultats atomiques. */
export interface EvalOutput {
  state: CollectionState;
  results: UnlockResult[];
}

type DayEv = Extract<GameEvent, { type: 'day' }>;

const emptyCredit = (): DayCredit => ({
  followed: false,
  off: false,
  reviewed: false,
  underBudget: false,
  avoided: 0,
  cravingsFaced: 0,
  cravingsResisted: 0,
  breathing: 0,
  backfilled: false,
  late: false,
  corrected: false,
  heat: 0,
});

/** Calcule le crédit d'un jour depuis ses événements, fusionné monotonement avec l'ancien. */
function projectCredit(
  old: DayCredit | undefined,
  ev: DayEv,
  cravings: Array<Extract<GameEvent, { type: 'craving' }>>,
  breathing: Array<Extract<GameEvent, { type: 'breathing' }>>,
  outings: Array<Extract<GameEvent, { type: 'outing' }>> = [],
): DayCredit {
  const o = old ?? emptyCredit();
  const off = ev.status === 'off';
  const followed = ev.status === 'followed';
  const n: DayCredit = { ...o, off };
  if (!off) {
    if (followed) n.followed = true;
    const reviewed = followed && ev.reviewed;
    if (reviewed) n.reviewed = true;
    if (reviewed && ev.budget !== null && ev.cigarettes !== null && ev.cigarettes <= ev.budget) n.underBudget = true;
    if (reviewed && ev.cigarettes !== null) {
      n.avoided = Math.max(n.avoided, Math.min(CAP_AVOIDED, Math.max(0, ev.baseline - ev.cigarettes)));
    }
    const faced = cravings.filter((c) => c.activeSec >= MIN_CRAVING_SEC).length;
    const resisted = cravings.filter((c) => c.activeSec >= MIN_CRAVING_SEC && c.outcome === 'resisted').length;
    n.cravingsFaced = Math.max(n.cravingsFaced, Math.min(CAP_CRAVINGS, faced));
    n.cravingsResisted = Math.max(n.cravingsResisted, Math.min(CAP_CRAVINGS, resisted));
    n.breathing = Math.max(
      n.breathing,
      Math.min(CAP_BREATHING, breathing.filter((b) => b.activeSec >= MIN_BREATHING_SEC).length),
    );
    if (ev.backfilledAt && ev.backfilledAt > ev.dayKey) {
      const gap = diffDays(ev.dayKey, ev.backfilledAt);
      if (gap <= CATCH_UP_DAYS) {
        n.backfilled = true;
        if (!n.backfilledAt || ev.backfilledAt < n.backfilledAt) n.backfilledAt = ev.backfilledAt;
        if (gap > 7) n.late = true;
      }
    }
  }
  // Les sorties comptent même un jour mis de côté : on récompense l'essai, jamais le chiffre. Tentée = faite pour les récompenses.
  if (outings.length > 0) {
    n.outingsAttempted = Math.max(n.outingsAttempted ?? 0, Math.min(CAP_OUTINGS, outings.length));
    n.outingsDone = Math.max(n.outingsDone ?? 0, Math.min(CAP_OUTINGS, outings.filter((o) => o.outcome !== 'tentee').length));
  }
  return n;
}

function sameCredit(a: DayCredit, b: DayCredit): boolean {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof DayCredit>) if (a[k] !== b[k]) return false;
  return true;
}

function gestureHeat(c: DayCredit): number {
  const base =
    (c.followed ? 3 : 0) +
    (c.reviewed ? 2 : 0) +
    (c.cravingsFaced > 0 ? 1 : 0) +
    (c.breathing > 0 ? 1 : 0) +
    (c.corrected ? 1 : 0) +
    ((c.outingsAttempted ?? 0) > 0 ? OUTING_HEAT : 0);
  const capped = Math.min(DAILY_HEAT_CAP, base);
  return c.late ? Math.floor(capped / 2) : capped;
}

/** Phrase positive figée à la découverte. Jamais un chiffre de cigarettes. */
function souvenirFor(credit: DayCredit | undefined, via: string): string {
  if (via === 'egg') return "L'œuf a éclos grâce à ta chaleur de chaque jour.";
  if (credit?.reviewed) return "Ce jour-là, tu as fait ton bilan du soir.";
  if (credit && credit.cravingsFaced > 0) return 'Ce jour-là, tu as regardé une envie en face.';
  if (credit && credit.breathing > 0) return "Ce jour-là, tu as pris un moment pour respirer.";
  if (credit?.followed) return "Ce jour-là, tu as continué à noter.";
  return "Ce jour-là, tu étais là.";
}

/** Fabrique l'évaluateur lié à un catalogue. */
export function createEvaluator(catalog: Catalog) {
  const byId = new Map<string, Creature>(catalog.creatures.map((c) => [c.id, c]));
  const outfitsById = new Map<string, Outfit>(catalog.outfits.map((o) => [o.id, o]));
  const catalogIndex = new Map<string, number>(catalog.creatures.map((c, i) => [c.id, i]));
  const sortedCreatures = [...catalog.creatures].sort(
    (a, b) => RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity] || catalogIndex.get(a.id)! - catalogIndex.get(b.id)!,
  );
  const outfitIndex = new Map<string, number>(catalog.outfits.map((o, i) => [o.id, i]));
  const sortedOutfits = [...catalog.outfits].sort(
    (a, b) => RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity] || outfitIndex.get(a.id)! - outfitIndex.get(b.id)!,
  );
  const dailyQuests = catalog.quests.filter((q) => q.cadence === 'day');
  const weeklyQuests = catalog.quests.filter((q) => q.cadence === 'week');

  // ── œufs ──

  function reservedCreatureIds(s: CollectionState): Set<CreatureId> {
    const r = new Set<CreatureId>(Object.keys(s.creatures));
    if (s.egg?.creatureId) r.add(s.egg.creatureId);
    return r;
  }

  function eggCreaturePool(s: CollectionState, tier: EggTier, env: EvalEnv): Creature[] {
    const taken = reservedCreatureIds(s);
    return catalog.creatures.filter((c) => {
      if (c.acquisition.mode !== 'egg' || c.acquisition.tier !== tier || taken.has(c.id)) return false;
      if (c.evolvesFrom && !s.creatures[c.evolvesFrom]) return false;
      if (c.acquisition.eligibleWhen) return evalCondition(c.acquisition.eligibleWhen, { ...env, selfId: c.id }).met;
      return true;
    });
  }

  function outfitPool(s: CollectionState): Outfit[] {
    return catalog.outfits.filter(
      (o) => !s.outfits[o.id] && o.acquisition.mode === 'milestone' && !o.event && o.rarity !== 'epique' && o.rarity !== 'legendaire',
    );
  }

  /** Propositions d'œuf pour l'index donné (déterministe : graine d'installation + index). */
  function drawOffers(s: CollectionState, env: EvalEnv): { offers: EggOffer[]; notOffered: string[] } {
    const index = s.eggsHatched;
    const tier = eggTierForIndex(index);
    const want: EggTier = tier === 'iridescent' ? 'iridescent' : 'speckled';
    const other: EggTier = want === 'iridescent' ? 'speckled' : 'iridescent';
    let pool = eggCreaturePool(s, want, env);
    if (pool.length === 0) pool = eggCreaturePool(s, other, env);
    const rnd = rngFrom(`${s.installSalt}:eggs:${index}`);
    if (pool.length > 0) {
      const byType = new Map<string, Creature[]>();
      for (const c of pool) byType.set(c.type, [...(byType.get(c.type) ?? []), c]);
      const types = [...byType.keys()];
      const forced = types.filter((t) => (s.typeNotOffered[t] ?? 0) >= 4);
      const rest = shuffled(
        types.filter((t) => !forced.includes(t)),
        rnd,
      );
      const picked = [...forced, ...rest].slice(0, 3);
      const offers: EggOffer[] = picked.map((type, i) => {
        const cands = byType.get(type)!;
        const c = cands[Math.floor(rngFrom(`${s.installSalt}:egg:${index}:${type}`)() * cands.length)];
        return { id: `egg-${index}-${i}`, kind: 'creature', tier, type, creatureId: c.id };
      });
      return { offers, notOffered: types.filter((t) => !picked.includes(t)) };
    }
    const outfits = outfitPool(s);
    if (outfits.length === 0) return { offers: [], notOffered: [] };
    const bySlot = new Map<OutfitSlot, Outfit[]>();
    for (const o of outfits) bySlot.set(o.slot, [...(bySlot.get(o.slot) ?? []), o]);
    const slots = shuffled([...bySlot.keys()], rnd).slice(0, 3);
    return {
      notOffered: [],
      offers: slots.map((slot, i) => {
        const cands = bySlot.get(slot)!;
        const o = cands[Math.floor(rngFrom(`${s.installSalt}:egg:${index}:${slot}`)() * cands.length)];
        return { id: `egg-${index}-${i}`, kind: 'outfit', tier, slot, outfitId: o.id };
      }),
    };
  }

  function todayOf(s: CollectionState, now: number): DayKey {
    return dayKeyOf(now, s.prefs.cutoffMin, s.prefs.tz);
  }

  function envFor(s: CollectionState, today: DayKey): EvalEnv {
    return makeEnv(catalog, s, today, byId);
  }

  // ── quêtes ──

  function ensureQuests(s: CollectionState, today: DayKey, outingsActive = false): QuestState | null {
    const q = s.quests;
    const weekStart = weekStartOf(today);
    let next: QuestState | null = null;
    // Les quêtes d'un module (Sorties) ne sont proposées que si la personne l'utilise : jamais d'incitation à sortir si elle l'a masqué.
    const allowed = (x: Quest) => !x.requires || (x.requires === 'outings' && outingsActive);
    const dayPool = dailyQuests.filter(allowed);
    const weekPoolAll = weeklyQuests.filter(allowed);
    if (q.dayKey !== today && dayPool.length > 0) {
      const rnd = rngFrom(`${s.installSalt}:quest:day:${today}`);
      next = {
        ...q,
        dayKey: today,
        dayOffer: shuffled(dayPool, rnd)
          .slice(0, 3)
          .map((x) => x.id),
        dayId: undefined,
        doneDay: false,
      };
    }
    if (q.weekStart !== weekStart && weekPoolAll.length > 0) {
      const pool = weekPoolAll.filter((x) => x.id !== q.weekId);
      const list = pool.length > 0 ? pool : weekPoolAll;
      const pick = list[fnv1a(`${s.installSalt}:quest:week:${weekStart}`) % list.length];
      next = { ...(next ?? q), weekStart, weekId: pick.id, doneWeek: false };
    }
    return next;
  }

  /** Évalue tout l'historique : crédits, chaleur, déblocages, évolutions, tenues, quêtes. Pur et idempotent. */
  function evaluateUnlocks(state: CollectionState, events: readonly GameEvent[], now: number): EvalOutput {
    const work = cloneState(state);
    const results: UnlockResult[] = [];
    const emit = (r: UnlockResult) => {
      reduce(work, r, now);
      results.push(r);
    };
    const today = todayOf(work, now);

    // 1. Index des événements (les dayKey futurs sont ignorés, la dernière révision gagne).
    const dayEv = new Map<DayKey, DayEv>();
    const outEv = new Map<DayKey, Array<Extract<GameEvent, { type: 'outing' }>>>();
    let outingsActive = false;
    const cravEv = new Map<DayKey, Array<Extract<GameEvent, { type: 'craving' }>>>();
    const breathEv = new Map<DayKey, Array<Extract<GameEvent, { type: 'breathing' }>>>();
    const goalEv: Array<Extract<GameEvent, { type: 'goal' }>> = [];
    const seenIds = new Set<string>();
    for (const e of events) {
      if (e.type === 'module') {
        outingsActive = e.active;
        continue;
      }
      if (e.dayKey > today) continue;
      if (e.type === 'day') dayEv.set(e.dayKey, e);
      else if (e.type === 'goal') goalEv.push(e);
      else if (!seenIds.has(e.id)) {
        seenIds.add(e.id);
        const m = e.type === 'craving' ? cravEv : e.type === 'breathing' ? breathEv : outEv;
        (m as Map<DayKey, unknown[]>).set(e.dayKey, [...((m as Map<DayKey, unknown[]>).get(e.dayKey) ?? []), e]);
      }
    }

    // 2. Crédits par jour et chaleur de gestes.
    let heat = 0;
    const reasons = new Set<HeatReason>();
    const weekStart = weekStartOf(today);
    for (const dayKey of [...new Set([...dayEv.keys(), ...outEv.keys()])].sort()) {
      // Une sortie notée un jour absent de la chronologie (avant le premier jour) est créditée comme un jour sans autre geste.
      const ev: DayEv = dayEv.get(dayKey) ?? { type: 'day', dayKey, status: 'empty', cigarettes: null, budget: null, baseline: 0, reviewed: false, corrected: false, step: 1 };
      const old = work.days[dayKey];
      let credit = projectCredit(old, ev, cravEv.get(dayKey) ?? [], breathEv.get(dayKey) ?? [], outEv.get(dayKey) ?? []);
      // Carnet remis à jour : +1 chaleur, une fois par jour, 3 par semaine.
      if (ev.corrected && !credit.corrected && !credit.off && dayKey < today) {
        const quota = work.correctionsThisWeek.weekStart === weekStart ? work.correctionsThisWeek.count : 0;
        if (quota < CORRECTIONS_PER_WEEK) {
          emit({ kind: 'correction_used', weekStart });
          credit = { ...credit, corrected: true };
          reasons.add('correction');
        }
      }
      const target = credit.off ? Math.max(credit.heat, (credit.outingsAttempted ?? 0) > 0 ? OUTING_HEAT : 0) : Math.max(credit.heat, gestureHeat(credit));
      if (target > credit.heat) {
        const delta = target - credit.heat;
        heat += delta;
        credit = { ...credit, heat: target };
        if (credit.followed) reasons.add('followed');
        if (credit.reviewed) reasons.add('review');
        if (credit.cravingsFaced > 0) reasons.add('craving');
        if (credit.breathing > 0) reasons.add('breathing');
        if ((credit.outingsAttempted ?? 0) > 0) reasons.add('outing');
      }
      if (!old || !sameCredit(old, credit)) emit({ kind: 'credits', dayKey, credit });
    }

    // 3. Objectifs et paliers.
    for (const g of goalEv) if (!work.goals.some((x) => x.goalId === g.goalId)) emit({ kind: 'goal', dayKey: g.dayKey, goalId: g.goalId });
    let stepMax = work.stepMax;
    let stepBudget: number | null = null;
    for (const ev of dayEv.values()) {
      if (ev.step > stepMax) stepMax = ev.step;
    }
    if (stepMax > work.stepMax) emit({ kind: 'step', stepMax });
    for (const ev of dayEv.values()) if (ev.step === work.stepMax) stepBudget = ev.budget;
    if (work.stepMax >= 2 && work.stepMax > work.stepCelebrated) {
      emit({ kind: 'step_celebrated', step: work.stepMax, budget: stepBudget });
    }

    const env = envFor(work, today);

    // 4. Bonus : premier jour et retrouvailles.
    if (!work.bonuses.firstDay) {
      emit({ kind: 'bonus', bonus: 'firstDay', dayKey: today });
      heat += FIRST_DAY_BONUS;
      reasons.add('onboarding');
    }
    const todayCredit = work.days[today];
    if (todayCredit?.followed && (!work.bonuses.welcomeOn || diffDays(work.bonuses.welcomeOn, today) >= WELCOME_COOLDOWN_DAYS)) {
      const prior = env.registry.filter(([k]) => k < today);
      let lastFollowed = -1;
      for (let i = prior.length - 1; i >= 0; i--) {
        if (prior[i][1].followed) {
          lastFollowed = i;
          break;
        }
      }
      if (lastFollowed >= 0) {
        const between = prior.slice(lastFollowed + 1);
        const empties = between.filter(([, c]) => !c.off && !c.followed).length;
        if (empties >= WELCOME_MIN_EMPTY_DAYS) {
          emit({ kind: 'bonus', bonus: 'welcome', dayKey: today });
          heat += WELCOME_BONUS;
          reasons.add('welcome');
        }
      }
    }

    // 5. Quêtes.
    const offered = ensureQuests(work, today, outingsActive);
    if (offered) emit({ kind: 'quests_offered', quests: offered });
    const q = work.quests;
    if (q.dayId && !q.doneDay) {
      const quest = catalog.quests.find((x) => x.id === q.dayId);
      if (quest && evalCondition(quest.when, env, { range: { from: today, to: today } }).met) {
        emit({ kind: 'quest_done', questId: quest.id, cadence: 'day', heat: quest.reward.heat, outfitId: quest.reward.outfitId });
        heat += quest.reward.heat;
        reasons.add('quest_day');
        if (quest.reward.outfitId && !work.outfits[quest.reward.outfitId]) {
          emit({ kind: 'outfit_unlocked', outfitId: quest.reward.outfitId, unlockedOn: today, via: 'quest' });
        }
      }
    }
    if (q.weekId && !q.doneWeek && q.weekStart) {
      const quest = catalog.quests.find((x) => x.id === q.weekId);
      const range = { from: q.weekStart, to: addDays(q.weekStart, 6) };
      if (quest && evalCondition(quest.when, env, { range, adjustForOff: true }).met) {
        const first = !work.quests.weeklyDone.includes(quest.id);
        emit({ kind: 'quest_done', questId: quest.id, cadence: 'week', heat: quest.reward.heat, outfitId: quest.reward.outfitId });
        heat += quest.reward.heat;
        reasons.add('quest_week');
        if (first && quest.reward.outfitId && !work.outfits[quest.reward.outfitId]) {
          emit({ kind: 'outfit_unlocked', outfitId: quest.reward.outfitId, unlockedOn: today, via: 'quest' });
        }
      }
    }

    // 6. Chaleur vers l'œuf.
    if (heat > 0) emit({ kind: 'heat', amount: heat, reasons: [...reasons], dayKey: today });
    if (work.egg && work.egg.status === 'incubating' && work.egg.heat >= work.egg.cost) {
      emit({ kind: 'egg_ready', eggId: work.egg.id });
    }

    // 7. Départ, jalons et tenues, en tours (collection_count et co. voient les déblocages du même passage).
    const unlockCreature = (c: Creature, via: 'starter' | 'milestone' | 'event') => {
      emit({
        kind: 'creature_unlocked',
        creatureId: c.id,
        via,
        unlockedOn: today,
        at: now,
        fromId: c.evolvesFrom ?? undefined,
        souvenir: souvenirFor(work.days[today], via),
      });
    };
    for (let round = 0; round < 3; round++) {
      let changed = false;
      for (const c of sortedCreatures) {
        if (work.creatures[c.id]) continue;
        const acq = c.acquisition;
        if (acq.mode === 'starter') {
          unlockCreature(c, 'starter');
          changed = true;
        } else if (acq.mode === 'milestone') {
          if (c.evolvesFrom && !work.creatures[c.evolvesFrom]) continue;
          env.selfId = c.id;
          env.yearly = c.event?.recurrence === 'yearly';
          if (evalCondition(acq.unlockWhen, env).met) {
            unlockCreature(c, c.event ? 'event' : 'milestone');
            changed = true;
          }
        }
      }
      env.selfId = undefined;
      for (const o of sortedOutfits) {
        if (work.outfits[o.id]) continue;
        const acq = o.acquisition;
        if (acq.mode === 'starter') {
          emit({ kind: 'outfit_unlocked', outfitId: o.id, unlockedOn: today, via: 'starter' });
          changed = true;
        } else if (acq.mode === 'milestone') {
          env.yearly = o.event?.recurrence === 'yearly';
          if (evalCondition(acq.unlockWhen, env).met) {
            emit({ kind: 'outfit_unlocked', outfitId: o.id, unlockedOn: today, via: o.event ? 'event' : 'milestone' });
            changed = true;
          }
        }
      }
      env.yearly = false;
      if (!changed) break;
    }

    // 8. Propositions d'œuf quand il n'y a pas d'œuf.
    if (!work.egg && !work.eggOffers) {
      const { offers, notOffered } = drawOffers(work, env);
      if (offers.length > 0) emit({ kind: 'egg_offers', offers, notOffered });
    }

    work.lastEvaluatedAt = now;
    return { state: work, results };
  }

  /** Choisit un œuf parmi les propositions. `offerId` = 'auto' laisse Souffle choisir. Lève une erreur si impossible. */
  function chooseEgg(state: CollectionState, offerId: string | 'auto', now: number): EvalOutput {
    const work = cloneState(state);
    const results: UnlockResult[] = [];
    const emit = (r: UnlockResult) => {
      reduce(work, r, now);
      results.push(r);
    };
    if (work.egg) throw new Error('Un œuf est déjà en cours.');
    if (!work.eggOffers || work.eggOffers.length === 0) throw new Error("Aucun œuf à choisir pour l'instant.");
    const today = todayOf(work, now);
    const offers = work.eggOffers;
    const offer =
      offerId === 'auto'
        ? offers[Math.floor(rngFrom(`${work.installSalt}:eggs:auto:${work.eggsHatched}`)() * offers.length)]
        : offers.find((o) => o.id === offerId);
    if (!offer) throw new Error(`Proposition inconnue : ${offerId}`);
    const index = work.eggsHatched;
    const tier = eggTierForIndex(index);
    const egg: Egg = {
      id: `egg-${pad4(index + 1)}`,
      index,
      tier,
      cost: EGG_COSTS[tier],
      heat: 0,
      creatureId: null,
      startedOn: today,
      status: 'incubating',
    };
    if (offer.kind === 'creature') {
      const env = envFor(work, today);
      let id = offer.creatureId ?? null;
      const taken = reservedCreatureIds(work);
      if (!id || taken.has(id)) {
        // La créature promise a été obtenue entre-temps : une autre du même type, sinon n'importe laquelle.
        const pool = [...eggCreaturePool(work, 'speckled', env), ...eggCreaturePool(work, 'iridescent', env)];
        const same = pool.filter((c) => c.type === offer.type);
        const list = same.length > 0 ? same : pool;
        id = list.length > 0 ? list[Math.floor(rngFrom(`${work.installSalt}:egg:fallback:${index}`)() * list.length)].id : null;
      }
      egg.creatureId = id;
      if (!id) throw new Error('Plus de créature disponible dans les œufs.');
    } else {
      let oid = offer.outfitId;
      if (!oid || work.outfits[oid]) {
        const pool = outfitPool(work).filter((o) => o.slot === offer.slot);
        const list = pool.length > 0 ? pool : outfitPool(work);
        oid = list.length > 0 ? list[Math.floor(rngFrom(`${work.installSalt}:egg:fallback:${index}`)() * list.length)].id : undefined;
      }
      if (!oid) throw new Error('Plus de tenue disponible dans les œufs.');
      egg.outfitId = oid;
    }
    emit({ kind: 'egg_started', egg });
    const started = work.egg as Egg | null; // réducteur : l'œuf reçoit la chaleur en attente
    if (started && started.status === 'incubating' && started.heat >= started.cost) emit({ kind: 'egg_ready', eggId: started.id });
    work.lastEvaluatedAt = now;
    return { state: work, results };
  }

  /** Fait éclore un œuf prêt. Lève une erreur si l'œuf n'est pas prêt. */
  function hatchEgg(state: CollectionState, now: number): EvalOutput {
    const work = cloneState(state);
    const results: UnlockResult[] = [];
    const emit = (r: UnlockResult) => {
      reduce(work, r, now);
      results.push(r);
    };
    const egg = work.egg;
    if (!egg || egg.status !== 'ready') throw new Error("L'œuf n'est pas encore prêt.");
    const today = todayOf(work, now);
    const env = envFor(work, today);
    if (egg.outfitId) {
      let oid = egg.outfitId;
      if (work.outfits[oid]) {
        const pool = outfitPool(work);
        oid = pool.length > 0 ? pool[0].id : oid;
      }
      emit({ kind: 'egg_hatched', eggId: egg.id, on: today });
      if (!work.outfits[oid]) emit({ kind: 'outfit_unlocked', outfitId: oid, unlockedOn: today, via: 'egg' });
    } else {
      let id = egg.creatureId;
      if (!id || work.creatures[id]) {
        const pool = [...eggCreaturePool(work, 'speckled', env), ...eggCreaturePool(work, 'iridescent', env)].filter(
          (c) => c.id !== egg.creatureId,
        );
        id = pool.length > 0 ? pool[0].id : null;
      }
      emit({ kind: 'egg_hatched', eggId: egg.id, on: today });
      if (id) {
        emit({
          kind: 'creature_unlocked',
          creatureId: id,
          via: 'egg',
          unlockedOn: today,
          at: now,
          eggId: egg.id,
          souvenir: souvenirFor(work.days[today], 'egg'),
        });
      }
    }
    work.lastEvaluatedAt = now;
    return { state: work, results };
  }

  /** Choisit la quête du jour parmi les trois propositions. */
  function chooseQuest(state: CollectionState, questId: string, now: number): EvalOutput {
    const work = cloneState(state);
    if (!work.quests.dayOffer.includes(questId)) throw new Error(`Quête non proposée : ${questId}`);
    const r: UnlockResult = { kind: 'quests_offered', quests: { ...work.quests, dayId: questId } };
    reduce(work, r, now);
    return { state: work, results: [r] };
  }

  return { evaluateUnlocks, chooseEgg, hatchEgg, chooseQuest, catalog, byId, outfitsById };
}

/** Type de l'évaluateur lié à un catalogue. */
export type Evaluator = ReturnType<typeof createEvaluator>;

/** Raccourci : évalue avec un catalogue donné (utile en test). */
export function evaluateUnlocks(
  catalog: Catalog,
  state: CollectionState,
  events: readonly GameEvent[],
  now: number,
): EvalOutput {
  return createEvaluator(catalog).evaluateUnlocks(state, events, now);
}
