/** Cadence : 100 parcours de réduction sur 8 semaines. */
import { describe, expect, it } from 'vitest';
import { BAD_WEEKS, OFF_DAYS, expectRanges, runCadence } from './helpers/cadence';

describe('cadence : réduction, plan de 8 semaines', () => {
  it('100 parcours restent dans les fourchettes de SYSTEM.md', () => {
    const res = runCadence({ planWeeks: 8, badRanges: BAD_WEEKS, offDays: OFF_DAYS, holdOn: 43 }, 100, 20_000);
    // Catalogue 1.2.0 (70 créatures) : mêmes débuts, fin allongée (voir cadence-reduction-12.test.ts).
    expectRanges(res, { 1: [2.8, 3.2], 7: [5.5, 8.5], 14: [8, 12.5], 30: [11, 16.5], 60: [21, 31], 90: [30, 41], 120: [44, 57], 140: [49, 62], 180: [57, 68] }, '8 semaines');
    const goal = res.goals.reduce((a, b) => a + b, 0) / res.goals.length;
    expect(res.goals.length).toBeGreaterThan(95);
    expect(goal).toBeGreaterThan(58);
    expect(goal).toBeLessThan(78);
  });
});
