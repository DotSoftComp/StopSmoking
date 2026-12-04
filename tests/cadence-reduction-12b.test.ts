/** Cadence : 100 parcours de réduction (2/2) sur 12 semaines (20 -> 0, 2 mauvaises semaines, 3 jours off, une pause de palier). */
import { describe, expect, it } from 'vitest';
import { BAD_WEEKS, OFF_DAYS, expectRanges, runCadence } from './helpers/cadence';

describe('cadence : réduction, plan de 12 semaines', () => {
  it('100 parcours restent dans les fourchettes de SYSTEM.md', () => {
    const res = runCadence({ planWeeks: 12, badRanges: BAD_WEEKS, offDays: OFF_DAYS, holdOn: 43 }, 100, 11_000);
    // Cible SYSTEM.md pour la collection d'origine (48 créatures) : 3 / 7 / 10 / 13 / 21 / 28 (J84) / 30 (J90) / 36 (J120) / 39 (J140).
    // Catalogue 1.2.0 (70 créatures, collection Kawaii) : J1 et J7 inchangés (une seule nouvelle créature la première semaine) ; J14 et J30 gagnent
    // 1 à 2 créatures (guimauvet, macaronet) ; la fin s'allonge : les 22 nouvelles arrivent de J5 à J210 et les jalons "collection_count" (Cumulon, Halo...) tombent plus tôt.
    expectRanges(res, { 1: [2.8, 3.2], 7: [5.5, 8.5], 14: [8, 12.5], 30: [11, 16], 60: [21, 30], 84: [28, 38], 90: [30, 40], 120: [44, 57], 140: [49, 61], 180: [57, 68] }, '12 semaines');
    const goal = res.goals.reduce((a, b) => a + b, 0) / res.goals.length;
    expect(res.goals.length).toBeGreaterThan(95); // l'objectif est atteint par (presque) tous
    expect(goal).toBeGreaterThan(85); // ~J84-J90 + pause de palier
    expect(goal).toBeLessThan(105);
  });
});
