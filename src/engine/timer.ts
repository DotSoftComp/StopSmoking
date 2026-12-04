/**
 * Timer de la journée. Le budget est réparti entre le réveil et la fin de journée :
 * intervalle = durée éveillée ÷ budget. Une fenêtre s'ouvre à (dernière cigarette + intervalle).
 * C'est un repère visuel, jamais une interdiction : rien ici ne bloque le bouton « J'ai fumé ».
 */
import { dayBounds, tsAtClock, minToHhmm } from './days';
import { fromQuarters, quartersOf } from './portion';
import type { DayKey, TimerMode } from './types';

/** Entrées du calcul (toutes en paramètres : fonction pure). */
export interface TimerInput {
  dayKey: DayKey;
  wakeMin: number;
  cutoffMin: number;
  tz?: string;
  mode: TimerMode;
  /** Budget du jour (null ou 0 = pas de fenêtres). */
  budget: number | null;
  /** Instants des cigarettes du jour logique. */
  smokeTimes: readonly number[];
  /**
   * Portions des cigarettes, dans le même ordre que `smokeTimes` (manquant = 1 chacune).
   * Une demi-cigarette compte pour 0,5 dans le budget ; la fenêtre suivante s'ouvre quand même
   * à (dernière cigarette + intervalle normal).
   */
  smokePortions?: ReadonlyArray<number | undefined>;
  now: number;
}

/**
 * Situation :
 * - free : mode libre, seul le budget restant compte
 * - early : en avance sur la prochaine fenêtre
 * - open : dans la fenêtre
 * - budget_reached : le budget du jour est consommé (ou dépassé : voir `over`)
 * - no_budget : pas de budget (préparation) ou budget zéro
 */
export type TimerStatus = 'free' | 'early' | 'open' | 'budget_reached' | 'no_budget';

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  /** Réveil du jour logique (ms) et fin de journée (ms). */
  wakeAt: number;
  dayEnd: number;
  budget: number | null;
  /** Cigarettes prises : somme des portions (2,5 pour une demie et deux entières). */
  count: number;
  /** Cigarettes restantes dans le budget (jamais négatif, par quarts). */
  remaining: number;
  /** Dépassement du budget (pour une teinte lavande, jamais un blocage). */
  over: boolean;
  /** Intervalle régulier en ms (mode régulier avec budget > 0). */
  intervalMs: number | null;
  /** Fenêtres idéales de la journée (mode régulier) : ouverture de chaque créneau. */
  slots: number[];
  /** Prochaine ouverture de fenêtre ; null si aucune avant la fin de journée ou en mode libre. */
  nextWindowAt: number | null;
  /** Durée avant l'ouverture (0 si déjà ouverte). */
  msUntilOpen: number;
  /** Mode régulier : combien de temps on est en avance (0 si dans la fenêtre). */
  earlyByMs: number;
}

/** Calcule l'état du timer de la journée à l'instant `now`. */
export function computeTimer(i: TimerInput): TimerState {
  const { start: _logicalStart, end: dayEnd } = dayBounds(i.dayKey, i.cutoffMin, i.tz);
  void _logicalStart;
  const wakeAt = tsAtClock(i.dayKey, minToHhmm(i.wakeMin), i.cutoffMin, i.tz);
  const count = fromQuarters(i.smokeTimes.reduce((q, _t, k) => q + quartersOf({ portion: i.smokePortions?.[k] }), 0));
  const budget = i.budget;
  const base = {
    mode: i.mode,
    wakeAt,
    dayEnd,
    budget,
    count,
    remaining: budget === null ? 0 : Math.max(0, budget - count),
    over: budget !== null && count > budget,
    intervalMs: null as number | null,
    slots: [] as number[],
    nextWindowAt: null as number | null,
    msUntilOpen: 0,
    earlyByMs: 0,
  };
  if (budget === null || budget <= 0) return { ...base, status: 'no_budget' };
  if (i.mode === 'free') return { ...base, status: count >= budget ? 'budget_reached' : 'free' };

  const awake = Math.max(1, dayEnd - wakeAt);
  const intervalMs = awake / budget;
  const slotCount = Math.max(1, Math.ceil(budget));
  const slots = Array.from({ length: slotCount }, (_, k) => Math.round(wakeAt + k * intervalMs));
  const last = count > 0 ? Math.max(...i.smokeTimes) : null;
  let next = last === null ? wakeAt : Math.max(wakeAt, last + intervalMs);
  next = Math.round(next);
  const state = { ...base, intervalMs, slots };
  if (count >= budget) return { ...state, status: 'budget_reached' };
  if (next >= dayEnd) return { ...state, status: 'early', nextWindowAt: null, msUntilOpen: 0 };
  if (i.now >= next) return { ...state, status: 'open', nextWindowAt: next, msUntilOpen: 0, earlyByMs: 0 };
  return { ...state, status: 'early', nextWindowAt: next, msUntilOpen: next - i.now, earlyByMs: next - i.now };
}

/** Texte court en français pour la durée avant la fenêtre (« 42 min », « 1 h 05 »). */
export function formatDuration(ms: number): string {
  const totalMin = Math.max(0, Math.ceil(ms / 60_000));
  // Espaces insécables : la durée ne se coupe pas en fin de ligne.
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}
