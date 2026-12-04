/**
 * Vues pures du module « Sorties » (aucun React). Les écrans passent par les hooks de `src/features/outings/hooks.ts`,
 * qui appellent ces sélecteurs ; les tests peuvent les appeler directement avec `useApp.getState()`.
 */
import {
  buildRungs,
  comfortLevel,
  dayKeyForProfile,
  ladderProgress,
  outingStats,
  planOutingDay,
  type CheckIn,
  type OutingPlan,
  type OutingStats,
  type RungView,
  type Wellbeing,
} from '../engine';
import type { AppState } from './index';

type Src = Pick<AppState, 'profile' | 'wellbeing' | 'journal'>;

/** Le check-in d'aujourd'hui, le cas échéant. */
export function selectCheckin(st: Pick<AppState, 'profile' | 'wellbeing'>, now: number): CheckIn | null {
  if (!st.profile) return null;
  const today = dayKeyForProfile(st.profile, now);
  return st.wellbeing.checkins.find((c) => c.dayKey === today) ?? null;
}

/** Plan de la journée : propositions « tout doux », « un cran au-dessus » et « à la maison ». Null tant qu'il n'y a pas de profil. */
export function selectOutingPlan(st: Pick<AppState, 'profile' | 'wellbeing'>, now: number): OutingPlan | null {
  if (!st.profile) return null;
  const w = st.wellbeing;
  const today = dayKeyForProfile(st.profile, now);
  const ideas = w.settings.ideas && w.settings.ideas.dayKey === today ? w.settings.ideas : undefined;
  return planOutingDay(w.ladder, w.outings, w.episodes, selectCheckin(st, now), now, {
    cutoffMin: st.profile.cutoffMin,
    tz: st.profile.tz,
    salt: st.profile.installSalt,
    ideas,
  });
}

/** L'échelle avec l'état de chaque situation, le niveau confortable et l'avancement. */
export function selectLadder(w: Wellbeing): { rungs: RungView[]; level: number | null; progress: { acquired: number; total: number } } {
  const rungs = buildRungs(w.ladder, w.outings);
  return { rungs, level: comfortLevel(rungs), progress: ladderProgress(rungs) };
}

/** Statistiques du module (sorties, épisodes, carnet, liens avec le tabac). */
export function selectOutingStats(st: Src, now: number): OutingStats | null {
  if (!st.profile) return null;
  return outingStats({ wellbeing: st.wellbeing, smokes: st.journal.smokes, now, cutoffMin: st.profile.cutoffMin, tz: st.profile.tz });
}
