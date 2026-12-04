/** Fabriques de données pour les tests du moteur. */
import {
  emptyJournal,
  newProfile,
  tsAtClock,
  type DayKey,
  type Journal,
  type OnboardingInput,
  type Profile,
  type Smoke,
} from '../../src/engine';

export const TZ = 'Europe/Paris';

let n = 0;
export const uid = (p = 'x') => `${p}${++n}`;

/** Profil de test : 20 cigarettes par jour vers 0 en 10 semaines, fuseau Paris, premier jour = `first`. */
export function mkProfile(over: Partial<OnboardingInput> = {}, first: DayKey = '2026-05-04'): Profile {
  const now = tsAtClock(first, '09:00', 120, over.tz ?? TZ);
  // Par défaut un plan à 8 paliers (plans existants) ; les tests à 9 paliers fixent planSteps: 9.
  return { ...newProfile({ baseline: 20, planWeeks: 10, installSalt: 'salt-test', tz: TZ, ...over }, now), planSteps: 8 };
}

export function smoke(p: Profile, dayKey: DayKey, hhmm: string, extra: Partial<Smoke> = {}): Smoke {
  const ts = tsAtClock(dayKey, hhmm, p.cutoffMin, p.tz);
  return { id: uid('s'), ts, dayKey, source: 'live', createdAt: ts, ...extra };
}

/** `count` cigarettes réparties dans la journée. */
export function smokes(p: Profile, dayKey: DayKey, count: number): Smoke[] {
  return Array.from({ length: count }, (_, i) => smoke(p, dayKey, `${String(8 + Math.floor((i * 14) / Math.max(1, count))).padStart(2, '0')}:${String((i * 11) % 60).padStart(2, '0')}`));
}

export function journalWith(...parts: Array<Partial<Journal>>): Journal {
  const j = emptyJournal();
  for (const p of parts) {
    j.smokes.push(...(p.smokes ?? []));
    j.days.push(...(p.days ?? []));
    j.cravings.push(...(p.cravings ?? []));
    j.breathing.push(...(p.breathing ?? []));
    j.reviews.push(...(p.reviews ?? []));
  }
  return j;
}

/** Instant « HH:MM » d'un jour logique pour ce profil. */
export const at = (p: Profile, dayKey: DayKey, hhmm: string) => tsAtClock(dayKey, hhmm, p.cutoffMin, p.tz);
