/** Cadence : 100 parcours d'arrêt total (arrêt au jour 8, 2 mauvaises périodes, 3 jours off). */
import { describe, expect, it } from 'vitest';
import { BAD_WEEKS, OFF_DAYS, expectRanges, runCadence } from './helpers/cadence';

describe('cadence : arrêt total', () => {
  it('100 parcours restent dans les fourchettes de SYSTEM.md', () => {
    const res = runCadence({ goalMode: 'stop', stopOn: 8, badRanges: BAD_WEEKS, offDays: OFF_DAYS }, 100, 30_000);
    // Catalogue 1.2.0 (70 créatures) : mêmes débuts, fin allongée (voir cadence-reduction-12.test.ts).
    expectRanges(res, { 1: [2.8, 3.2], 7: [5.5, 8.5], 14: [8, 12.5], 30: [11, 17], 60: [21, 31], 90: [31, 42], 120: [45, 58], 140: [49, 62], 180: [57, 68] }, 'arrêt total');
    const goal = res.goals.reduce((a, b) => a + b, 0) / res.goals.length;
    expect(res.goals.length).toBeGreaterThan(95);
    expect(goal).toBeGreaterThan(40);
    expect(goal).toBeLessThan(70);
  });
});
