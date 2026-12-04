import { describe, expect, it } from 'vitest';
import { newProfile, planBudgets, planStepsOf, stepDaysOf, stepForAdvance, isProfile } from '../src/engine';

describe('plan à 9 paliers', () => {
  it('14 → 5 en 9 paliers : une cigarette de moins à chaque palier', () => {
    expect(planBudgets(14, 5, 9)).toEqual([13, 12, 11, 10, 9, 8, 7, 6, 5]);
  });
  it('les plans existants (sans planSteps) gardent 8 paliers et leurs budgets', () => {
    expect(planStepsOf({})).toBe(8);
    expect(planBudgets(14, 5)).toEqual([13, 12, 11, 10, 8, 7, 6, 5]);
    expect(planBudgets(14, 5, 8)).toEqual(planBudgets(14, 5));
  });
  it('la durée d’un palier dépend du nombre de paliers', () => {
    expect(stepDaysOf(10, 8)).toBe(8.75);
    expect(stepDaysOf(10, 9)).toBeCloseTo(7.778, 3);
  });
  it('stepForAdvance reste borné au nombre de paliers du plan', () => {
    expect(stepForAdvance(10, 1000, 9)).toBe(9);
    expect(stepForAdvance(10, 1000)).toBe(8);
    expect(stepForAdvance(10, 8, 9)).toBe(2);
  });
  it('un nouveau profil reçoit 9 paliers et reste valide ; une valeur inconnue est refusée', () => {
    const p = newProfile({ baseline: 14, target: 5, planWeeks: 10 }, Date.parse('2026-10-23T10:00:00Z'));
    expect(p.planSteps).toBe(9);
    expect(isProfile(p)).toBe(true);
    expect(isProfile({ ...p, planSteps: 7 })).toBe(false);
    const { planSteps: _omit, ...legacy } = p;
    expect(isProfile(legacy)).toBe(true);
  });
});
