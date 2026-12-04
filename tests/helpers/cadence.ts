/** Aide du test de cadence : joue N parcours et compare les moyennes aux fourchettes de SYSTEM.md §4.2. */
import { expect } from 'vitest';
import { CATALOG } from '../../src/data';
import { mean, simulate, type SimOptions } from './simulate';

/** Jours de contrôle. */
export type Checkpoint = 1 | 7 | 14 | 30 | 60 | 84 | 90 | 120 | 140 | 180;

/** Fourchettes de la moyenne de créatures possédées (Souffle compris) à chaque jour de contrôle. */
export type Ranges = Partial<Record<Checkpoint, [number, number]>>;

export const BAD_WEEKS: SimOptions['badRanges'] = [[22, 28], [43, 49]];
export const OFF_DAYS = [18, 19, 45];

export function runCadence(opts: Omit<SimOptions, 'seed'>, runs: number, seedBase: number) {
  const all: number[][] = [];
  const goals: number[] = [];
  for (let i = 0; i < runs; i++) {
    const r = simulate({ ...opts, seed: seedBase + i, days: 185 });
    all.push(r.counts);
    if (r.goalDay) goals.push(r.goalDay);
  }
  return { all, goals, at: (d: number) => mean(all.map((c) => c[d - 1])) };
}

export function expectRanges(res: ReturnType<typeof runCadence>, ranges: Ranges, label: string) {
  for (const [d, [lo, hi]] of Object.entries(ranges)) {
    const v = res.at(Number(d));
    expect(v, `${label} : J${d} = ${v.toFixed(1)} attendu entre ${lo} et ${hi}`).toBeGreaterThanOrEqual(lo);
    expect(v, `${label} : J${d} = ${v.toFixed(1)} attendu entre ${lo} et ${hi}`).toBeLessThanOrEqual(hi);
  }
  // Rien ne recule, aucune collection complète avant J140 (toutes les créatures du catalogue, collection Kawaii comprise).
  for (const c of res.all) {
    for (let i = 1; i < c.length; i++) expect(c[i]).toBeGreaterThanOrEqual(c[i - 1]);
    expect(c[139]).toBeLessThan(CATALOG.creatures.length);
  }
}
