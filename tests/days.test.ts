import { describe, expect, it } from 'vitest';
import {
  addDays,
  catchUpDays,
  dayBounds,
  dayKeyOf,
  daysBetween,
  diffDays,
  endOfMonth,
  hhmmToMin,
  isDayKey,
  isEditableDay,
  localToTs,
  minToHhmm,
  spreadInRange,
  tsAtClock,
  weekStartOf,
} from '../src/engine';
import { TZ } from './helpers/fixtures';

const H = 3_600_000;

describe('jour logique', () => {
  it('une cigarette à 01:30 avec fin de journée à 02:00 appartient à la veille', () => {
    const ts = localToTs('2026-06-10', 90, TZ); // 10 juin 01:30
    expect(dayKeyOf(ts, 120, TZ)).toBe('2026-06-09');
    expect(dayKeyOf(localToTs('2026-06-10', 120, TZ), 120, TZ)).toBe('2026-06-10'); // 02:00 pile = nouveau jour
    expect(dayKeyOf(localToTs('2026-06-10', 119, TZ), 120, TZ)).toBe('2026-06-09'); // 01:59
  });

  it("n'utilise jamais l'UTC : 23:30 à Paris en été reste le jour local", () => {
    const ts = localToTs('2026-07-14', 23 * 60 + 30, TZ); // 21:30Z
    expect(dayKeyOf(ts, 120, TZ)).toBe('2026-07-14');
    expect(new Date(ts).toISOString().slice(0, 10)).toBe('2026-07-14');
    const early = localToTs('2026-07-15', 30, TZ); // 22:30Z la veille en UTC
    expect(new Date(early).toISOString().slice(0, 10)).toBe('2026-07-14');
    expect(dayKeyOf(early, 0, TZ)).toBe('2026-07-15'); // sans décalage : jour local, pas UTC
  });

  it("suit le fuseau de l'appareil quand `tz` est absent (TZ forcé à Europe/Paris par la config)", () => {
    const ts = new Date(2026, 5, 10, 1, 30).getTime();
    expect(dayKeyOf(ts, 120)).toBe('2026-06-09');
    expect(dayKeyOf(new Date(2026, 5, 10, 2, 0).getTime(), 120)).toBe('2026-06-10');
  });

  it('fin de mois et d’année', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(dayKeyOf(localToTs('2026-03-01', 60, TZ), 120, TZ)).toBe('2026-02-28');
    expect(dayKeyOf(localToTs('2027-01-01', 30, TZ), 120, TZ)).toBe('2026-12-31');
    expect(diffDays('2026-02-27', '2026-03-02')).toBe(3);
    expect(daysBetween('2026-02-27', '2026-03-01')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01']);
  });

  it('semaine : lundi', () => {
    expect(weekStartOf('2026-10-21')).toBe('2026-10-19'); // mercredi
    expect(weekStartOf('2026-10-25')).toBe('2026-10-19'); // dimanche
    expect(weekStartOf('2026-10-19')).toBe('2026-10-19');
  });

  it('valide les clés de jour', () => {
    expect(isDayKey('2026-02-29')).toBe(false);
    expect(isDayKey('2028-02-29')).toBe(true);
    expect(isDayKey('2026-1-1')).toBe(false);
  });
});

describe('changements d’heure (Europe/Paris)', () => {
  it("passage à l'heure d'été : le jour du 29 mars 2026 (qui commence au saut de 02:00 à 03:00) dure 23 h", () => {
    const before = dayBounds('2026-03-28', 120, TZ);
    const spring = dayBounds('2026-03-29', 120, TZ);
    expect(before.end - before.start).toBe(24 * H);
    expect(spring.end - spring.start).toBe(23 * H);
    expect(spring.start).toBe(before.end);
  });

  it("passage à l'heure d'hiver : le jour du 25 octobre 2026 dure 25 h", () => {
    const b = dayBounds('2026-10-25', 120, TZ);
    expect(b.end - b.start).toBe(25 * H);
    const before = dayBounds('2026-10-24', 120, TZ);
    expect(before.end - before.start).toBe(24 * H);
  });

  it('les bornes se raccordent sans trou ni recouvrement autour des deux changements', () => {
    for (const start of ['2026-03-27', '2026-10-23']) {
      let prevEnd: number | null = null;
      for (let i = 0; i < 6; i++) {
        const k = addDays(start, i);
        const b = dayBounds(k, 120, TZ);
        if (prevEnd !== null) expect(b.start).toBe(prevEnd);
        prevEnd = b.end;
        // Un instant à l'intérieur appartient bien à ce jour.
        expect(dayKeyOf(b.start, 120, TZ)).toBe(k);
        expect(dayKeyOf(b.end - 60_000, 120, TZ)).toBe(k);
      }
    }
  });

  it("une cigarette à 01:30 la nuit du passage à l'heure d'été reste sur la veille", () => {
    const ts = localToTs('2026-03-29', 90, TZ); // 29 mars 01:30 CET
    expect(dayKeyOf(ts, 120, TZ)).toBe('2026-03-28');
    expect(dayKeyOf(localToTs('2026-03-29', 3 * 60 + 1, TZ), 120, TZ)).toBe('2026-03-29'); // 03:01 CEST
  });

  it("l'heure répétée du 25 octobre (02:30 deux fois) reste dans le même jour logique", () => {
    const first = Date.UTC(2026, 9, 25, 0, 30); // 02:30 CEST
    const second = Date.UTC(2026, 9, 25, 1, 30); // 02:30 CET
    expect(dayKeyOf(first, 120, TZ)).toBe('2026-10-25');
    expect(dayKeyOf(second, 120, TZ)).toBe('2026-10-25');
  });

  it('tsAtClock place 01:30 le lendemain calendaire', () => {
    const ts = tsAtClock('2026-06-09', '01:30', 120, TZ);
    expect(dayKeyOf(ts, 120, TZ)).toBe('2026-06-09');
    expect(ts).toBe(localToTs('2026-06-10', 90, TZ));
  });
});

describe('heures et rattrapage', () => {
  it('conversions HH:MM', () => {
    expect(hhmmToMin('08:05')).toBe(485);
    expect(minToHhmm(485)).toBe('08:05');
    expect(minToHhmm(-60)).toBe('23:00');
    expect(() => hhmmToMin('25:00')).toThrow();
  });

  it('rattrapage : 30 jours en arrière, rien dans le futur', () => {
    expect(isEditableDay('2026-10-21', '2026-10-21')).toBe(true);
    expect(isEditableDay('2026-09-21', '2026-10-21')).toBe(true); // 30 jours
    expect(isEditableDay('2026-09-20', '2026-10-21')).toBe(false); // 31 jours
    expect(isEditableDay('2026-10-22', '2026-10-21')).toBe(false);
    expect(catchUpDays('2026-10-21')).toHaveLength(31);
    expect(catchUpDays('2026-10-21')[30]).toBe('2026-09-21');
  });

  it('répartit N cigarettes dans une plage', () => {
    const t = spreadInRange('2026-05-05', '08:00', '12:00', 5, 120, TZ);
    expect(t).toHaveLength(5);
    expect(t[0]).toBe(tsAtClock('2026-05-05', '08:00', 120, TZ));
    expect(t[4]).toBe(tsAtClock('2026-05-05', '12:00', 120, TZ));
    expect(t[2] - t[0]).toBe(t[4] - t[2]);
    expect(spreadInRange('2026-05-05', '08:00', '12:00', 1, 120, TZ)).toHaveLength(1);
    // Plage qui passe minuit : 22:00 -> 01:00
    const night = spreadInRange('2026-05-05', '22:00', '01:00', 3, 120, TZ);
    expect(night.every((x) => dayKeyOf(x, 120, TZ) === '2026-05-05')).toBe(true);
  });
});
