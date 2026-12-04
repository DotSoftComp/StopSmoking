/**
 * Pipeline : journal + profil + collection -> chronologie, évaluation des déblocages, look du jour.
 * Utilisé tel quel par le store et par les simulations de test.
 */
import type { Evaluator } from './collection';
import { ensureLook } from './souffle';
import { wellbeingEvents } from './outings';
import { buildTimeline, timelineToEvents } from './timeline';
import type { CollectionState, Journal, Profile, Timeline, UnlockResult } from './types';
import type { Wellbeing } from './wellbeing';

/** Résultat d'un rafraîchissement. */
export interface RefreshOutput {
  timeline: Timeline;
  collection: CollectionState;
  results: UnlockResult[];
}

/** Aligne les réglages de la collection sur le profil. */
export function syncPrefs(c: CollectionState, profile: Profile): CollectionState {
  if (c.prefs.cutoffMin === profile.cutoffMin && c.prefs.tz === profile.tz) return c;
  return { ...c, prefs: { cutoffMin: profile.cutoffMin, tz: profile.tz } };
}

/**
 * Recalcule la chronologie et réévalue la collection. Le look du jour est figé AVANT les nouveaux déblocages
 * (un déblocage en cours de journée ne le change pas), sauf au tout premier jour où la collection est vide.
 */
export function refresh(ev: Evaluator, profile: Profile, journal: Journal, collection: CollectionState, now: number, wellbeing?: Wellbeing): RefreshOutput {
  const timeline = buildTimeline(profile, journal, now);
  let c = syncPrefs(collection, profile);
  const hasAny = Object.keys(c.creatures).length > 0;
  if (hasAny) c = ensureLook(ev.catalog, c, timeline.today);
  const events = wellbeing ? [...timelineToEvents(timeline), ...wellbeingEvents(wellbeing)] : timelineToEvents(timeline);
  const out = ev.evaluateUnlocks(c, events, now);
  c = ensureLook(ev.catalog, out.state, timeline.today);
  return { timeline, collection: c, results: out.results };
}
