/** Création et validation du profil. */
import { dayKeyOf, isDayKey } from './days';
import { randomId } from './rng';
import { PLAN_STEPS_NEW } from './plan';
import type { BreathingPattern, FirstDelay, GoalMode, Profile, TimerMode } from './types';

export const DEFAULT_CUTOFF_MIN = 120; // 02:00
export const DEFAULT_WAKE_MIN = 480; // 08:00
/** Rythme par défaut : 5-2-5 (inspire 5 s, retiens 2 s, expire 5 s). */
export const DEFAULT_BREATHING: BreathingPattern = { inhale: 5, holdIn: 2, exhale: 5 };

/** Réponses de l'inscription. */
export interface OnboardingInput {
  name?: string;
  /** Cigarettes par jour au départ. */
  baseline: number;
  goalMode?: GoalMode;
  /** Budget visé en fin de réduction (défaut 0). */
  target?: number;
  planWeeks?: 8 | 10 | 12;
  /** Obligatoire en mode arrêt total : « YYYY-MM-DD ». */
  stopDay?: string;
  packPrice?: number;
  packSize?: number;
  cutoffMin?: number;
  wakeMin?: number;
  timerMode?: TimerMode;
  reason?: string;
  breathingPattern?: BreathingPattern;
  /** Délai déclaré entre le réveil et la première cigarette (facultatif). */
  firstDelay?: FirstDelay | null;
  tz?: string;
  installSalt?: string;
}

export const FIRST_DELAYS: readonly FirstDelay[] = ['5min', '30min', '60min', 'long'];

/** Vrai si la valeur est un délai connu. */
export function isFirstDelay(x: unknown): x is FirstDelay {
  return typeof x === 'string' && (FIRST_DELAYS as readonly string[]).includes(x);
}

/** Construit un profil complet depuis l'inscription. Lève une erreur si une réponse est invalide. */
export function newProfile(input: OnboardingInput, now: number): Profile {
  const baseline = Math.round(input.baseline);
  if (!Number.isFinite(baseline) || baseline < 1 || baseline > 60) throw new Error('Cigarettes par jour : entre 1 et 60.');
  const goalMode = input.goalMode ?? 'reduction';
  const target = Math.max(0, Math.min(Math.round(input.target ?? 0), baseline));
  const cutoffMin = input.cutoffMin ?? DEFAULT_CUTOFF_MIN;
  if (cutoffMin < 0 || cutoffMin > 719) throw new Error('Fin de journée : entre 00:00 et 11:59.');
  const wakeMin = input.wakeMin ?? DEFAULT_WAKE_MIN;
  if (wakeMin < 0 || wakeMin > 1439) throw new Error('Heure de réveil invalide.');
  if (goalMode === 'stop' && !isDayKey(input.stopDay)) throw new Error("Arrêt total : la date d'arrêt est obligatoire.");
  const firstDay = dayKeyOf(now, cutoffMin, input.tz);
  return {
    id: 'me',
    name: (input.name ?? '').trim(),
    createdAt: now,
    installSalt: input.installSalt ?? randomId('s'),
    firstDay,
    baseline,
    goalMode,
    target,
    planWeeks: input.planWeeks ?? 10,
    planSteps: PLAN_STEPS_NEW,
    stopDay: goalMode === 'stop' ? (input.stopDay as string) : null,
    packPrice: input.packPrice ?? 12,
    packSize: input.packSize ?? 20,
    cutoffMin,
    wakeMin,
    timerMode: input.timerMode ?? 'regular',
    reason: input.reason ?? '',
    breathingPattern: input.breathingPattern ?? DEFAULT_BREATHING,
    holds: [],
    ...(isFirstDelay(input.firstDelay) ? { firstDelay: input.firstDelay } : {}),
    tz: input.tz,
    v: 1,
  };
}

/** Vrai si la valeur ressemble à un profil valide (utilisé à l'import). */
export function isProfile(p: unknown): p is Profile {
  if (!p || typeof p !== 'object') return false;
  const o = p as Record<string, unknown>;
  const num = (k: string) => typeof o[k] === 'number' && Number.isFinite(o[k] as number);
  return (
    o.id === 'me' &&
    typeof o.name === 'string' &&
    num('createdAt') &&
    typeof o.installSalt === 'string' &&
    o.installSalt.length > 0 &&
    isDayKey(o.firstDay) &&
    num('baseline') &&
    (o.goalMode === 'reduction' || o.goalMode === 'stop') &&
    num('target') &&
    (o.planWeeks === 8 || o.planWeeks === 10 || o.planWeeks === 12) &&
    (o.planSteps === undefined || o.planSteps === 8 || o.planSteps === 9) &&
    (o.stopDay === null || isDayKey(o.stopDay)) &&
    num('packPrice') &&
    num('packSize') &&
    num('cutoffMin') &&
    num('wakeMin') &&
    (o.timerMode === 'regular' || o.timerMode === 'free') &&
    typeof o.reason === 'string' &&
    !!o.breathingPattern &&
    Array.isArray(o.holds) &&
    (o.firstDelay === undefined || isFirstDelay(o.firstDelay))
  );
}
