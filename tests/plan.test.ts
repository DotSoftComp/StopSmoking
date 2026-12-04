import { describe, expect, it } from 'vitest';
import {
  addDays,
  buildTimeline,
  GOAL_MIN_FOLLOWED,
  planBudgets,
  stepDaysOf,
  stepForAdvance,
  tsAtClock,
  type Journal,
  type Profile,
} from '../src/engine';
import { journalWith, mkProfile, smokes, uid, at } from './helpers/fixtures';

const FIRST = '2026-05-04';
const day = (n: number) => addDays(FIRST, n - 1);

/** Un jour suivi (une cigarette) par jour pour les jours demandés. */
function followed(p: Profile, ns: number[], perDay = 1): Journal {
  return journalWith(...ns.map((n) => ({ smokes: smokes(p, day(n), perDay) })));
}
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

describe('budgets des paliers', () => {
  it('8 paliers de 20 vers 0, le dernier est la cible, jamais croissants, le premier est sous le départ', () => {
    const b = planBudgets(20, 0);
    expect(b).toHaveLength(8);
    expect(b[7]).toBe(0);
    expect(b[0]).toBeLessThan(20);
    for (let i = 1; i < 8; i++) expect(b[i]).toBeLessThanOrEqual(b[i - 1]);
  });
  it('petits départs et cibles non nulles', () => {
    expect(planBudgets(4, 0)[7]).toBe(0);
    expect(planBudgets(10, 3)[7]).toBe(3);
    expect(planBudgets(1, 0)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(planBudgets(5, 5).every((x) => x === 5)).toBe(true);
  });
  it('durée d’un palier : plan ÷ 8 en jours suivis', () => {
    expect(stepDaysOf(8)).toBe(7);
    expect(stepDaysOf(10)).toBe(8.75);
    expect(stepDaysOf(12)).toBe(10.5);
  });
});

describe.each([8, 10, 12] as const)('plan de %i semaines', (weeks) => {
  const p = mkProfile({ planWeeks: weeks }, FIRST);
  const stepDays = stepDaysOf(weeks);

  it('le budget du jour 2 ne s’effondre pas', () => {
    const tl = buildTimeline(p, followed(p, [1]), at(p, day(2), '10:00'));
    expect(tl.budget).toBe(planBudgets(20, 0)[0]); // palier 1 : 18
    expect(tl.step).toBe(1);
    expect(tl.budget).toBeGreaterThanOrEqual(17);
  });

  it('5 jours sans ouvrir l’application n’abaissent rien', () => {
    const j = followed(p, range(1, 10));
    const tlJ10 = buildTimeline(p, j, at(p, day(11), '09:00'));
    const tlJ16 = buildTimeline(p, j, at(p, day(16), '09:00'));
    expect(tlJ16.budget).toBe(tlJ10.budget);
    expect(tlJ16.step).toBe(tlJ10.step);
    // Et le budget ne dépend pas de la quantité fumée avant (pas de moyenne glissante).
    const heavy = followed(p, range(1, 10), 25);
    expect(buildTimeline(p, heavy, at(p, day(11), '09:00')).budget).toBe(tlJ10.budget);
  });

  it('le palier avance au nombre de jours suivis (durée du plan ÷ 8)', () => {
    const n = Math.ceil(stepDays) + 1;
    const tl = buildTimeline(p, followed(p, range(1, n)), at(p, day(n + 1), '09:00'));
    expect(tl.step).toBe(stepForAdvance(weeks, n));
    expect(tl.step).toBe(2);
    // Sans jour suivi, le palier reste à 1 même après des semaines.
    const idle = buildTimeline(p, journalWith(), at(p, day(60), '09:00'));
    expect(idle.step).toBe(1);
  });

  it('atteint le palier 8 après 7 paliers de jours suivis, et s’y arrête', () => {
    const need = Math.ceil(7 * stepDays);
    const tl = buildTimeline(p, followed(p, range(1, need + 5)), at(p, day(need + 6), '09:00'));
    expect(tl.step).toBe(8);
    expect(tl.budget).toBe(0);
  });
});

describe('jours off, vides et pauses', () => {
  const p = mkProfile({ planWeeks: 8 }, FIRST); // 7 jours par palier

  it('les jours off n’avancent pas le palier et ne bloquent rien', () => {
    const j = journalWith(
      { smokes: smokes(p, day(1), 1) },
      { days: [day(2), day(3), day(4)].map((d) => ({ dayKey: d, status: 'off' as const })) },
      { smokes: [...range(5, 8)].flatMap((n) => smokes(p, day(n), 1)) },
    );
    const tl = buildTimeline(p, j, at(p, day(9), '09:00'));
    expect(tl.advanceDays).toBe(5); // 1 + 4 jours suivis, 3 jours off ignorés
    expect(tl.step).toBe(1);
    expect(tl.byKey.get(day(3))?.followed).toBe(false);
  });

  it('les jours vides (rien noté) ne comptent pas non plus', () => {
    const tl = buildTimeline(p, followed(p, [1, 2, 3, 10, 11]), at(p, day(12), '09:00'));
    expect(tl.advanceDays).toBe(5);
  });

  it('« rester sur ce palier » retient le palier mais pas les autres compteurs', () => {
    const held: Profile = { ...p, holds: [{ from: day(8), days: 7 }] };
    const j = followed(held, range(1, 21));
    const free = buildTimeline(p, j, at(p, day(22), '09:00'));
    const hold = buildTimeline(held, j, at(held, day(22), '09:00'));
    expect(free.step).toBe(4); // 21 jours = 3 paliers
    expect(hold.step).toBe(3);
    expect(hold.followedTotal).toBe(21);
    expect(hold.advanceDays).toBe(14);
    // La pause finie, le palier repart.
    const later = buildTimeline(held, followed(held, range(1, 30)), at(held, day(31), '09:00'));
    expect(later.holdRemaining).toBe(0);
    expect(later.advanceDays).toBe(23);
  });

  it('le budget d’un jour ne change pas quand on note des cigarettes ce jour-là', () => {
    const base = followed(p, range(1, 7));
    const a = buildTimeline(p, base, at(p, day(8), '08:00'));
    const b = buildTimeline(p, journalWith(base, { smokes: smokes(p, day(8), 3) }), at(p, day(8), '20:00'));
    expect(b.budget).toBe(a.budget);
    expect(a.step).toBe(2);
  });
});

describe('arrêt total à date', () => {
  const stopDay = day(10);
  const p = mkProfile({ goalMode: 'stop', stopDay }, FIRST);

  it('pas de budget avant la date (préparation), budget 0 ensuite', () => {
    const tl = buildTimeline(p, followed(p, range(1, 12), 3), at(p, day(13), '09:00'));
    expect(tl.byKey.get(day(5))?.budget).toBeNull();
    expect(tl.byKey.get(day(5))?.phase).toBe('prep');
    expect(tl.byKey.get(day(11))?.budget).toBe(0);
  });

  it('30 jours sans cigarette cumulés + 40 jours suivis = objectif atteint', () => {
    // Jours 1-9 : fumeuse suivie, puis 31 jours à zéro avec un bilan (suivis).
    const j = journalWith(
      { smokes: range(1, 9).flatMap((n) => smokes(p, day(n), 5)) },
      { reviews: range(10, 42).map((n) => ({ dayKey: day(n), ts: at(p, day(n), '22:00'), mood: null, count: 0 })) },
      { days: range(10, 42).map((n) => ({ dayKey: day(n), status: 'clos' as const })) },
    );
    const tl = buildTimeline(p, j, at(p, day(47), '09:00'));
    expect(tl.goal.followedDays).toBe(GOAL_MIN_FOLLOWED);
    expect(tl.goal.goalDays).toBe(30);
    expect(tl.goal.reachedOn).not.toBeNull();
    // Un jour de rechute ne remet pas le cumul à zéro : il retarde seulement.
    const relapse = journalWith(j, { smokes: [20, 21, 22].flatMap((n) => smokes(p, day(n), 15)) });
    const tl2 = buildTimeline(p, relapse, at(p, day(47), '09:00'));
    expect(tl2.goal.goalDays).toBe(30);
    expect(tl2.goal.reachedOn! > tl.goal.reachedOn!).toBe(true);
  });
});

describe('objectif final en réduction', () => {
  const p = mkProfile({ planWeeks: 8 }, FIRST);

  it('dernier palier + 7 jours à l’objectif + au moins 40 jours suivis', () => {
    // 49 jours suivis -> palier 8 à partir du jour 50 ; 7 jours à zéro ensuite -> jour 56.
    const j = journalWith(
      { smokes: range(1, 49).flatMap((n) => smokes(p, day(n), 1)) },
      { reviews: range(50, 57).map((n) => ({ dayKey: day(n), ts: at(p, day(n), '22:00'), mood: null, count: 0 })) },
      { days: range(50, 57).map((n) => ({ dayKey: day(n), status: 'clos' as const })) },
    );
    const tl = buildTimeline(p, j, at(p, day(58), '09:00'));
    expect(tl.goal.goalDays).toBe(7);
    expect(tl.goal.reachedOn).toBe(day(56));
  });

  it('pas d’objectif tant que les 7 jours ne sont pas faits, ni avant 40 jours suivis', () => {
    const j = journalWith({ smokes: range(1, 49).flatMap((n) => smokes(p, day(n), 1)) });
    const tl = buildTimeline(p, j, at(p, day(55), '09:00'));
    expect(tl.goal.reachedOn).toBeNull();
    expect(tl.step).toBe(8);
  });

  it('un jour au-dessus de l’objectif retarde sans remettre à zéro', () => {
    const base = range(50, 58).flatMap((n) => (n === 52 ? smokes(p, day(n), 4) : []));
    const j = journalWith(
      { smokes: [...range(1, 49).flatMap((n) => smokes(p, day(n), 1)), ...base] },
      { reviews: range(50, 58).map((n) => ({ dayKey: day(n), ts: at(p, day(n), '22:00'), mood: null, count: n === 52 ? 4 : 0 })) },
      { days: range(50, 58).map((n) => ({ dayKey: day(n), status: 'clos' as const })) },
    );
    const tl = buildTimeline(p, j, at(p, day(60), '09:00'));
    expect(tl.goal.reachedOn).toBe(day(57)); // un jour de retard
  });
});

it('ignore les données datées après aujourd’hui (horloge modifiée)', () => {
  const p = mkProfile({}, FIRST);
  const j = journalWith({ smokes: [{ id: uid('s'), ts: tsAtClock(day(30), '10:00', 120, p.tz), dayKey: day(30), source: 'live' }] });
  const tl = buildTimeline(p, j, at(p, day(3), '10:00'));
  expect(tl.days[tl.days.length - 1].dayKey).toBe(day(3));
  expect(tl.followedTotal).toBe(0);
});
