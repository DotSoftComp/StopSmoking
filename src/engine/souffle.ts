/**
 * Souffle du jour : une forme et des tenues tirées de la date parmi ce qui est possédé.
 * Même graine d'installation + même date = même résultat. Jamais deux fois la même créature d'affilée
 * (sauf s'il n'y en a qu'une). Le look du jour est figé dans l'historique à la première ouverture.
 */
import { addDays, diffDays } from './days';
import { fnv1a, mulberry32, weightedPick } from './rng';
import type { Catalog, CollectionState, CreatureId, DayKey, OutfitId, SouffleLook } from './types';

type Form = SouffleLook['form'];

/** Ce dont le tirage dispose. */
export interface LookPool {
  salt: string;
  forms: Array<Form & { unlockedOn: DayKey }>;
  hats: Array<{ id: OutfitId; unlockedOn: DayKey }>;
  faces: Array<{ id: OutfitId; unlockedOn: DayKey }>;
  necks: Array<{ id: OutfitId; unlockedOn: DayKey }>;
  helds: Array<{ id: OutfitId; unlockedOn: DayKey }>;
}

/** Historique des looks par jour. */
export type LookHistory = Record<DayKey, SouffleLook>;

/** Jours d'historique conservés. */
export const LOOK_HISTORY_DAYS = 60;
/** Probabilité de base de reprendre le look favori. */
export const FAVORITE_PROBABILITY = 0.25;

/** Construit le pool de tirage depuis la collection. */
export function buildPool(catalog: Catalog, state: CollectionState): LookPool {
  const forms: LookPool['forms'] = [];
  for (const c of catalog.creatures) {
    const own = state.creatures[c.id];
    if (own) forms.push({ creatureId: c.id, level: c.stage, unlockedOn: own.unlockedOn });
  }
  const bySlot = (slot: string) =>
    catalog.outfits
      .filter((o) => o.slot === slot && state.outfits[o.id])
      .map((o) => ({ id: o.id, unlockedOn: state.outfits[o.id].unlockedOn }));
  return { salt: state.installSalt, forms, hats: bySlot('hat'), faces: bySlot('face'), necks: bySlot('neck'), helds: bySlot('held') };
}

function pickOptional(
  list: Array<{ id: OutfitId; unlockedOn: DayKey }>,
  dayKey: DayKey,
  rnd: () => number,
  noneProbability: number,
): OutfitId | 'none' {
  if (list.length === 0 || rnd() < noneProbability) return 'none';
  const it = weightedPick(list, (o) => (diffDays(o.unlockedOn, dayKey) <= 3 ? 2 : 1), rnd);
  return it.id;
}

/**
 * Tire le look d'un jour. Pur : l'appelant écrit le résultat dans l'historique.
 * `forcedForm` impose la forme (jour de l'objectif atteint).
 */
export function souffleOfTheDay(
  dayKey: DayKey,
  pool: LookPool,
  history: LookHistory,
  favorite?: SouffleLook,
  forcedForm?: Form,
): SouffleLook {
  const existing = history[dayKey];
  if (existing) return existing;
  if (pool.forms.length === 0) {
    return { form: { creatureId: 'base', level: 1 }, hat: 'none', face: 'none', neck: 'none', held: 'none' };
  }
  const rnd = mulberry32(fnv1a(`${pool.salt}:souffle:${dayKey}`));
  const prev: CreatureId | undefined = history[addDays(dayKey, -1)]?.form.creatureId;
  const owns = (id: CreatureId) => pool.forms.some((f) => f.creatureId === id);

  // Look favori : environ un jour sur quatre, jamais deux jours d'affilée sur la même créature.
  const favRoll = rnd();
  if (!forcedForm && favorite && owns(favorite.form.creatureId) && favRoll < FAVORITE_PROBABILITY && favorite.form.creatureId !== prev) {
    return { ...favorite };
  }

  let form: Form;
  if (forcedForm) form = forcedForm;
  else {
    const candidates = pool.forms.length < 2 ? pool.forms : pool.forms.filter((f) => f.creatureId !== prev);
    const recent = new Set<CreatureId>();
    for (let i = 1; i <= 6; i++) {
      const h = history[addDays(dayKey, -i)];
      if (h) recent.add(h.form.creatureId);
    }
    const f = weightedPick(
      candidates,
      (x) => (recent.has(x.creatureId) ? 0.35 : 1) * (diffDays(x.unlockedOn, dayKey) <= 3 ? 2.5 : 1),
      rnd,
    );
    form = { creatureId: f.creatureId, level: f.level };
  }
  const hat = pickOptional(pool.hats, dayKey, rnd, pool.hats.length > 0 ? 1 / (pool.hats.length + 1) : 1);
  const face = pickOptional(pool.faces, dayKey, rnd, 0.5);
  const neck = pickOptional(pool.necks, dayKey, rnd, 0.5);
  const held = pickOptional(pool.helds, dayKey, rnd, 0.6);
  return { form, hat, face, neck, held };
}

/** Écrit le look du jour dans l'état s'il n'y est pas encore (figé). Renvoie le même objet si rien ne change. */
export function ensureLook(catalog: Catalog, state: CollectionState, dayKey: DayKey): CollectionState {
  if (state.looks[dayKey]) return state;
  const pool = buildPool(catalog, state);
  let forced: Form | undefined;
  if (state.goals.some((g) => g.dayKey === dayKey)) {
    const leg = catalog.creatures.find((c) => c.rarity === 'legendaire' && state.creatures[c.id]?.unlockedOn === dayKey);
    if (leg) forced = { creatureId: leg.id, level: leg.stage };
  }
  const look = souffleOfTheDay(dayKey, pool, state.looks, state.favoriteLook, forced);
  return withLook(state, dayKey, look);
}

/** Remplace le look d'un jour (« La mettre aujourd'hui »). Compte les jours de compagnie. */
export function withLook(state: CollectionState, dayKey: DayKey, look: SouffleLook): CollectionState {
  const s: CollectionState = { ...state, looks: { ...state.looks }, creatures: { ...state.creatures } };
  const old = s.looks[dayKey];
  if (old && s.creatures[old.form.creatureId]) {
    const o = s.creatures[old.form.creatureId];
    s.creatures[old.form.creatureId] = { ...o, companionDays: Math.max(0, o.companionDays - 1) };
  }
  s.looks[dayKey] = look;
  const own = s.creatures[look.form.creatureId];
  if (own) s.creatures[look.form.creatureId] = { ...own, companionDays: own.companionDays + 1 };
  // Purge de l'historique ancien.
  for (const k of Object.keys(s.looks)) if (diffDays(k, dayKey) > LOOK_HISTORY_DAYS) delete s.looks[k];
  return s;
}

/** Humeur affichée de Souffle, indépendante du tirage : elle suit l'état du jour. */
export type Mood = 'happy' | 'cheer' | 'calm' | 'comfort' | 'sleepy';

/** Humeur de Souffle. Jamais triste ni en reproche : un jour lourd donne « comfort ». */
export function moodFor(input: {
  /** Minutes depuis minuit (heure locale). */
  minutes: number;
  wakeMin: number;
  cutoffMin: number;
  over: boolean;
  closed: boolean;
  yesterdayHeavy: boolean;
  gestureToday: boolean;
  celebrating: boolean;
}): Mood {
  const { minutes, wakeMin, cutoffMin } = input;
  if (input.over) return 'comfort';
  if (input.celebrating || input.closed) return 'cheer';
  if (input.yesterdayHeavy && !input.gestureToday) return 'comfort';
  // Sommeil : les 2 dernières heures avant la fin de journée, puis jusqu'au réveil.
  const end = cutoffMin <= wakeMin ? cutoffMin + 1440 : cutoffMin;
  const pos = minutes < wakeMin ? minutes + 1440 : minutes;
  if (pos >= end - 120) return 'sleepy';
  return pos < wakeMin + 240 ? 'happy' : 'calm';
}
