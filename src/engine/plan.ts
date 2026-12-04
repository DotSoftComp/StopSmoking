/**
 * Plan : 8 paliers de budget quotidien, de « cigarettes par jour au départ » à la cible.
 * Règles clés :
 * - un palier dure (durée du plan en semaines × 7 / 8) JOURS SUIVIS ; les jours off et les jours vides n'avancent rien ;
 * - le budget d'un jour ne dépend que des jours suivis AVANT lui : jamais d'une moyenne glissante ;
 * - cinq jours sans ouvrir l'application n'abaissent rien.
 */
import type { GoalMode, Profile } from './types';

/** Paliers des plans existants (sans champ planSteps) : 8. Ne pas changer : ce sont les données déjà enregistrées. */
export const PLAN_STEPS = 8;
/** Paliers des nouveaux plans : 9, pour qu'aucune baisse ne dépasse une cigarette entre deux paliers (ex. 10 → 9 → 8). */
export const PLAN_STEPS_NEW = 9;

/** Nombre de paliers d'un profil : 9 si le plan a été créé avec 9, sinon 8 (plans existants). */
export function planStepsOf(p: { planSteps?: number }): number {
  return p.planSteps === 9 ? 9 : PLAN_STEPS;
}
/** Jours « à l'objectif » cumulés pour valider une réduction. */
export const GOAL_DAYS_REDUCTION = 7;
/** Jours sans cigarette cumulés pour valider un arrêt total. */
export const GOAL_DAYS_STOP = 30;
/** Plancher de jours suivis avant de pouvoir atteindre l'objectif. */
export const GOAL_MIN_FOLLOWED = 40;
/** Jours suivis après lesquels la consommation de départ est verrouillée. */
export const BASELINE_LOCK_DAYS = 7;

/** Durée d'un palier en jours suivis (peut être fractionnaire : 7, 8,75 ou 10,5). */
export function stepDaysOf(planWeeks: number, steps: number = PLAN_STEPS): number {
  return (planWeeks * 7) / steps;
}

/** Budgets des 8 paliers (réduction). Palier 8 = cible exacte, jamais croissant, palier 1 sous la consommation de départ. */
export function planBudgets(baseline: number, target: number, steps: number = PLAN_STEPS): number[] {
  const b = Math.max(0, Math.round(baseline));
  const t = Math.max(0, Math.min(Math.round(target), b));
  const out: number[] = [];
  let prev = b;
  for (let k = 1; k <= steps; k++) {
    let v = k === steps ? t : Math.round(b - ((b - t) * k) / steps);
    if (b > t && k === 1) v = Math.min(v, b - 1);
    v = Math.max(t, Math.min(v, prev));
    out.push(v);
    prev = v;
  }
  return out;
}

/** Palier (1..8) atteint après `advance` jours suivis de progression. */
export function stepForAdvance(planWeeks: number, advance: number, steps: number = PLAN_STEPS): number {
  return Math.max(1, Math.min(steps, 1 + Math.floor(advance / stepDaysOf(planWeeks, steps) + 1e-9)));
}

/** Palier équivalent (1..8) d'un arrêt total selon les jours sans cigarette depuis la date d'arrêt. */
export function stopStep(smokeFreeDays: number): number {
  return 1 + Math.floor(7 * Math.min(1, smokeFreeDays / GOAL_DAYS_STOP));
}

/** Identifiant stable de l'objectif courant (un nouvel objectif plus strict émet un nouvel événement). */
export function goalIdOf(p: Pick<Profile, 'goalMode' | 'target' | 'stopDay'>): string {
  return p.goalMode === 'stop' ? `stop:${p.stopDay ?? 'none'}` : `reduction:${p.target}`;
}

/** Nombre de jours « à l'objectif » nécessaires selon le mode. */
export function goalDaysNeeded(mode: GoalMode): number {
  return mode === 'stop' ? GOAL_DAYS_STOP : GOAL_DAYS_REDUCTION;
}

/** Prix d'une cigarette en euros. */
export function pricePerCigarette(p: Pick<Profile, 'packPrice' | 'packSize'>): number {
  return p.packSize > 0 ? p.packPrice / p.packSize : 0;
}
