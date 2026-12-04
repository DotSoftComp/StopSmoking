import { describe, expect, it } from 'vitest';
import {
  bestSoftStreak,
  buildTimeline,
  computeStats,
  computeTimer,
  currentSoftStreak,
  dayBounds,
  formatDuration,
  healthMilestones,
  type DayCredit,
} from '../src/engine';
import { at, journalWith, mkProfile, smoke, smokes, TZ } from './helpers/fixtures';

const DAY = '2026-05-05';
const H = 3_600_000;

describe('timer de la journée', () => {
  const base = { dayKey: DAY, wakeMin: 480, cutoffMin: 120, tz: TZ, mode: 'regular' as const };
  const wake = at(mkProfile(), DAY, '08:00');

  it('intervalle = durée éveillée ÷ budget, première fenêtre au réveil', () => {
    const t = computeTimer({ ...base, budget: 12, smokeTimes: [], now: wake - H });
    const end = dayBounds(DAY, 120, TZ).end;
    expect(t.wakeAt).toBe(wake);
    expect(t.intervalMs).toBe((end - wake) / 12); // 18 h / 12 = 90 min
    expect(t.intervalMs).toBe(90 * 60_000);
    expect(t.slots).toHaveLength(12);
    expect(t.nextWindowAt).toBe(wake);
    expect(t.status).toBe('early');
    expect(t.msUntilOpen).toBe(H);
  });

  it('une fenêtre s’ouvre à la dernière cigarette + intervalle', () => {
    const last = at(mkProfile(), DAY, '10:00');
    const early = computeTimer({ ...base, budget: 12, smokeTimes: [last], now: last + 30 * 60_000 });
    expect(early.status).toBe('early');
    expect(early.nextWindowAt).toBe(last + 90 * 60_000);
    expect(early.msUntilOpen).toBe(60 * 60_000);
    expect(early.earlyByMs).toBe(60 * 60_000);
    const open = computeTimer({ ...base, budget: 12, smokeTimes: [last], now: last + 91 * 60_000 });
    expect(open.status).toBe('open');
    expect(open.msUntilOpen).toBe(0);
  });

  it('jamais bloquant : budget atteint ou dépassé, le timer décrit sans interdire', () => {
    const times = Array.from({ length: 5 }, (_, i) => wake + i * H);
    const reached = computeTimer({ ...base, budget: 5, smokeTimes: times, now: wake + 6 * H });
    expect(reached.status).toBe('budget_reached');
    expect(reached.over).toBe(false);
    const over = computeTimer({ ...base, budget: 4, smokeTimes: times, now: wake + 6 * H });
    expect(over.over).toBe(true);
    expect(over.remaining).toBe(0);
  });

  it('mode libre : seul le budget restant compte', () => {
    const t = computeTimer({ ...base, mode: 'free', budget: 8, smokeTimes: [wake, wake + H], now: wake + 2 * H });
    expect(t.status).toBe('free');
    expect(t.remaining).toBe(6);
    expect(t.nextWindowAt).toBeNull();
    expect(t.slots).toEqual([]);
  });

  it('sans budget (préparation) ou budget zéro : pas de fenêtres', () => {
    expect(computeTimer({ ...base, budget: null, smokeTimes: [], now: wake }).status).toBe('no_budget');
    expect(computeTimer({ ...base, budget: 0, smokeTimes: [], now: wake }).status).toBe('no_budget');
  });

  it('durée lisible', () => {
    // Espaces insécables : une durée ne se coupe pas en fin de ligne.
    expect(formatDuration(42 * 60_000)).toBe('42 min');
    expect(formatDuration(65 * 60_000)).toBe('1 h 05');
    expect(formatDuration(2 * H)).toBe('2 h');
  });
});

describe('séries douces', () => {
  const seq = (s: string) =>
    [...s].map((ch, i) => [`d${i}`, { followed: ch === 'S', off: ch === 'O' } as Pick<DayCredit, 'followed' | 'off'>] as const);
  it('S S E E S = 3 (tolérance de 2 jours vides)', () => expect(bestSoftStreak(seq('SSEES'))).toBe(3));
  it('S E E E S = deux séries de 1', () => expect(bestSoftStreak(seq('SEEES'))).toBe(1));
  it('S O O S = 2 (jours off transparents)', () => expect(bestSoftStreak(seq('SOOS'))).toBe(2));
  it('off ne compte pas dans la tolérance : S E O E S = 2 (2 vides), S E O E E S = 1', () => {
    expect(bestSoftStreak(seq('SEOES'))).toBe(2);
    expect(bestSoftStreak(seq('SEOEES'))).toBe(1);
  });
  it('la meilleure série reste acquise, la série en cours se termine après 3 jours vides', () => {
    expect(bestSoftStreak(seq('SSSSEEEE'))).toBe(4);
    expect(currentSoftStreak(seq('SSSSEEEE'), 'zz')).toBe(0);
    expect(currentSoftStreak(seq('SSSSEE'), 'zz')).toBe(4);
  });
  it('le jour en cours n’est jamais un trou', () => {
    expect(currentSoftStreak(seq('SSSEEE'), 'd5')).toBe(3); // le dernier E est aujourd'hui
    expect(currentSoftStreak(seq('SSSEE'), 'd4')).toBe(3);
  });
});

describe('statistiques', () => {
  const p = mkProfile({ packPrice: 12, packSize: 20 }, '2026-05-04');
  const d = (n: number) => `2026-05-${String(3 + n).padStart(2, '0')}`; // d(1) = 04
  const now = at(p, d(7), '12:00');
  const j = journalWith({
    smokes: [
      smoke(p, d(1), '08:30', { trigger: 'cafe' }),
      smoke(p, d(1), '13:00', { trigger: 'repas' }),
      ...smokes(p, d(2), 10),
      smoke(p, d(3), '09:15', { trigger: 'cafe' }),
    ],
    days: [{ dayKey: d(4), status: 'off' }],
  });
  const tl = buildTimeline(p, j, now);

  it('cigarettes par jour, plan, jours off transparents', () => {
    const s = computeStats(tl, '7d', now);
    expect(s.curve.find((c) => c.dayKey === d(1))?.count).toBe(2);
    expect(s.curve.find((c) => c.dayKey === d(4))?.off).toBe(true);
    expect(s.curve.find((c) => c.dayKey === d(4))?.count).toBeNull();
    expect(s.daysOff).toBe(1);
    expect(s.totalSmoked).toBe(2 + 10 + 1);
    expect(s.curve.find((c) => c.dayKey === d(2))?.plan).toBe(18);
  });

  it('évitées (jours terminés, par rapport au départ) et argent économisé', () => {
    const s = computeStats(tl, 'all', now);
    expect(s.avoided).toBe(18 + 10 + 19); // 20-2, 20-10, 20-1 ; jour 4 off et jours vides ignorés
    expect(s.moneySaved).toBeCloseTo(47 * 0.6, 5);
  });

  it('heures, déclencheurs et délai avant la première du matin', () => {
    const s = computeStats(tl, 'all', now);
    expect(s.byHour[8]).toBeGreaterThanOrEqual(1);
    expect(s.peakHour).not.toBeNull();
    const cafe = s.triggers.find((t) => t.id === 'cafe');
    expect(cafe?.count).toBe(2);
    expect(s.triggers[0].id).toBe('cafe');
    // Réveil 08:00 : 30 min puis 75 min.
    const first = s.firstMorning.series.find((x) => x.dayKey === d(1));
    expect(first?.minutes).toBe(30);
    expect(s.firstMorning.averageMin).not.toBeNull();
  });

  it('séries : jours off transparents', () => {
    const s = computeStats(tl, 'all', now);
    expect(s.streak.best).toBe(3);
  });

  it('repères de temps sans fumer en wording prudent', () => {
    const m = healthMilestones(tl, at(p, d(7), '12:00'));
    expect(m.find((x) => x.id === 'h8')?.reached).toBe(true);
    expect(m.find((x) => x.id === 'w1')?.reached).toBe(false);
    expect(m.every((x) => !/guéri|cancer|maladie|médic/i.test(x.text))).toBe(true);
  });
});
