import { describe, expect, it } from 'vitest';
import { CATALOG } from '../src/data';
import {
  CAP_OUTINGS,
  DAILY_HEAT_CAP,
  OUTING_HEAT,
  addDays,
  createCollection,
  createEvaluator,
  describeCondition,
  evalCondition,
  isOutingsActive,
  makeEnv,
  refresh,
  weekStartOf,
  wellbeingEvents,
  type CollectionState,
  type GameEvent,
  type Journal,
  type Profile,
  type Wellbeing,
} from '../src/engine';
import { journalWith, mkProfile, smokes, at as pat } from './helpers/fixtures';
import { ladder5, outing, wellbeing } from './helpers/outings';

const FIRST = '2026-05-04';
const D = (n: number) => addDays(FIRST, n);
const ev = createEvaluator(CATALOG);

function fresh(p: Profile): CollectionState {
  return createCollection({ installSalt: p.installSalt, firstDay: p.firstDay, cutoffMin: p.cutoffMin, tz: p.tz, catalogVersion: CATALOG.version });
}
const active = (over: Partial<Wellbeing> = {}) => wellbeing({ settings: { introSeenAt: 1 }, ...over });

/** Une passe complète du vrai pipeline. */
function pass(p: Profile, j: Journal, c: CollectionState, w: Wellbeing, dayKey: string, hhmm = '12:00') {
  return refresh(ev, p, j, c, pat(p, dayKey, hhmm), w);
}
const env = (c: CollectionState, today: string) => makeEnv(CATALOG, c, today);

describe('conditions DSL : outings_attempted_total et outings_done_total', () => {
  const p = mkProfile({}, FIRST);
  const l = ladder5();
  const w = active({
    ladder: l,
    outings: [
      outing(l[0], { day: D(1), outcome: 'faite' }),
      outing(l[0], { day: D(2), outcome: 'partielle', peak: 7 }),
      outing(l[1], { day: D(3), outcome: 'tentee', peak: null }),
      outing(l[1], { day: D(3), hhmm: '16:00', outcome: 'reportee', peak: null }),
    ],
  });
  const out = pass(p, journalWith({ smokes: smokes(p, D(3), 2) }), fresh(p), w, D(3));

  it('tentée ou faite compte pareil pour « tentées » ; « menées » exclut la sortie tentée sans départ', () => {
    const e = env(out.collection, D(3));
    expect(evalCondition({ type: 'outings_attempted_total', n: 3 }, e).met).toBe(true);
    expect(evalCondition({ type: 'outings_attempted_total', n: 4 }, e).met).toBe(false);
    expect(evalCondition({ type: 'outings_done_total', n: 2 }, e).met).toBe(true);
    expect(evalCondition({ type: 'outings_done_total', n: 3 }, e).met).toBe(false);
  });

  it('la sortie remise à plus tard ne compte pour rien', () => {
    const c = out.collection.days[D(3)];
    expect(c.outingsAttempted).toBe(1);
    expect(c.outingsDone).toBe(0);
  });

  it('la plage de jours et la progression chiffrée fonctionnent', () => {
    const e = env(out.collection, D(3));
    const day1 = evalCondition({ type: 'outings_attempted_total', n: 1 }, e, { range: { from: D(1), to: D(1) } });
    expect(day1.met).toBe(true);
    const weekly = evalCondition({ type: 'outings_attempted_total', n: 5 }, e);
    expect(weekly.leaves[0]).toMatchObject({ type: 'outings_attempted_total', current: 3, target: 5 });
    expect(weekly.progress).toBeCloseTo(0.6);
  });

  it('les jours sans sortie et les anciens registres (sans le champ) valent 0', () => {
    const c = createCollection({ installSalt: 's', firstDay: FIRST, cutoffMin: 120, catalogVersion: '1' });
    c.days[D(1)] = { followed: true, off: false, reviewed: false, underBudget: false, avoided: 0, cravingsFaced: 0, cravingsResisted: 0, breathing: 0, backfilled: false, late: false, corrected: false, heat: 3 };
    expect(evalCondition({ type: 'outings_attempted_total', n: 1 }, env(c, D(1))).met).toBe(false);
  });

  it('ces conditions se décrivent en français (indices, quêtes)', () => {
    expect(describeCondition({ type: 'outings_attempted_total', n: 1 })).toBe('1 sortie tentée ou faite');
    expect(describeCondition({ type: 'outings_attempted_total', n: 3 })).toBe('3 sorties tentées ou faites');
    expect(describeCondition({ type: 'outings_done_total', n: 2 })).toBe('2 sorties menées');
  });
});

describe('chaleur d’œuf des sorties', () => {
  const p = mkProfile({}, FIRST);
  const l = ladder5();
  const heatOf = (outcome: 'faite' | 'partielle' | 'tentee' | 'reportee', extra: Partial<Journal> = {}, w0: Partial<Wellbeing> = {}) => {
    const w = active({ ladder: l, outings: [outing(l[0], { day: D(1), outcome, peak: outcome === 'tentee' || outcome === 'reportee' ? null : 4 })], ...w0 });
    const out = pass(p, journalWith(extra), fresh(p), w, D(2));
    return out.collection.days[D(1)]?.heat ?? 0;
  };

  it('une sortie tentée donne autant que faite : deux points, sans rien d’autre à noter', () => {
    expect(heatOf('faite')).toBe(OUTING_HEAT);
    expect(heatOf('tentee')).toBe(OUTING_HEAT);
    expect(heatOf('partielle')).toBe(OUTING_HEAT);
    expect(OUTING_HEAT).toBe(2);
  });

  it('remise à plus tard : rien, mais rien non plus de négatif', () => {
    expect(heatOf('reportee')).toBe(0);
  });

  it('dans le plafond quotidien (8) avec tous les autres gestes', () => {
    const j: Partial<Journal> = {
      smokes: smokes(p, D(1), 4),
      reviews: [{ dayKey: D(1), ts: pat(p, D(1), '22:00'), mood: null, count: 4 }],
      days: [{ dayKey: D(1), status: 'clos' }],
      cravings: [{ id: 'c1', dayKey: D(1), startedAt: 0, durationSec: 90, outcome: 'resisted' }],
      breathing: [{ id: 'b1', dayKey: D(1), ts: 0, durationSec: 200, pattern: { inhale: 5, exhale: 5 } }],
    };
    expect(heatOf('faite', j)).toBe(DAILY_HEAT_CAP);
    // sans la sortie : 3 + 2 + 1 + 1 = 7 ; avec : plafonné à 8
    const without = pass(p, journalWith(j), fresh(p), active(), D(2)).collection.days[D(1)].heat;
    expect(without).toBe(7);
  });

  it('plusieurs sorties le même jour : plafonné, jamais de chaleur multipliée', () => {
    const many = Array.from({ length: 6 }, (_, i) => outing(l[0], { day: D(1), hhmm: `${8 + i}:00`.padStart(5, '0'), outcome: 'tentee', peak: null }));
    const out = pass(p, journalWith(), fresh(p), active({ ladder: l, outings: many }), D(2));
    const c = out.collection.days[D(1)];
    expect(c.outingsAttempted).toBe(CAP_OUTINGS);
    expect(c.heat).toBe(OUTING_HEAT);
  });

  it('un jour mis de côté (off) crédite quand même l’essai', () => {
    const w = active({ ladder: l, outings: [outing(l[0], { day: D(1), outcome: 'tentee', peak: null })] });
    const out = pass(p, journalWith({ days: [{ dayKey: D(1), status: 'off' }] }), fresh(p), w, D(2));
    expect(out.collection.days[D(1)]).toMatchObject({ off: true, outingsAttempted: 1, heat: 2 });
  });

  it('une sortie d’un jour absent de la chronologie est créditée sans planter', () => {
    const w = active({ ladder: l, outings: [outing(l[0], { day: addDays(FIRST, -3), outcome: 'faite' })] });
    const out = pass(p, journalWith(), fresh(p), w, D(1));
    expect(out.collection.days[addDays(FIRST, -3)]?.outingsAttempted).toBe(1);
  });

  it('les sorties à venir (date dans le futur) sont ignorées', () => {
    const w = active({ ladder: l, outings: [outing(l[0], { day: D(9), outcome: 'faite' })] });
    const out = pass(p, journalWith(), fresh(p), w, D(1));
    expect(out.collection.days[D(9)]).toBeUndefined();
  });

  it('idempotent : réévaluer ne crédite pas deux fois', () => {
    const w = active({ ladder: l, outings: [outing(l[0], { day: D(1), outcome: 'faite' })] });
    const first = pass(p, journalWith(), fresh(p), w, D(2));
    const again = pass(p, journalWith(), first.collection, w, D(2));
    expect(again.results).toEqual([]);
    expect(again.collection.days[D(1)].heat).toBe(2);
  });

  it('les égalités d’identifiant ne comptent qu’une fois', () => {
    const o = outing(l[0], { day: D(1), outcome: 'faite' });
    const out = pass(p, journalWith(), fresh(p), active({ ladder: l, outings: [o, { ...o }] }), D(2));
    expect(out.collection.days[D(1)].outingsAttempted).toBe(1);
  });
});

describe('événements du module', () => {
  it('seules les sorties tentées, partielles ou faites deviennent des événements', () => {
    const l = ladder5();
    const w = active({
      ladder: l,
      outings: [
        outing(l[0], { day: D(1), outcome: 'faite' }),
        outing(l[0], { day: D(1), outcome: 'tentee', peak: null }),
        outing(l[0], { day: D(1), outcome: 'reportee', peak: null }),
        { ...outing(l[0], { day: D(1) }), outcome: null },
      ],
    });
    const evs = wellbeingEvents(w);
    expect(evs.filter((e) => e.type === 'outing')).toHaveLength(2);
    expect(evs[0]).toEqual({ type: 'module', module: 'outings', active: true });
  });

  it('le module est actif seulement s’il a été ouvert ou alimenté, et pas masqué', () => {
    expect(isOutingsActive(wellbeing())).toBe(false);
    expect(isOutingsActive(wellbeing({ settings: { introSeenAt: 1 } }))).toBe(true);
    expect(isOutingsActive(wellbeing({ ladder: ladder5() }))).toBe(true);
    expect(isOutingsActive(wellbeing({ ladder: ladder5(), settings: { cardHidden: true } }))).toBe(false);
  });
});

describe('quêtes « une petite sortie » et « trois sorties dans la semaine »', () => {
  const p = mkProfile({}, FIRST);
  const l = ladder5();

  /** Offre du jour / de la semaine pour un module actif ou non, sur une collection neuve évaluée ce jour-là. */
  function offers(isActive: boolean, dayKey: string) {
    const events: GameEvent[] = [{ type: 'module', module: 'outings', active: isActive }];
    const out = ev.evaluateUnlocks(fresh(p), events, pat(p, dayKey, '12:00'));
    return out.state.quests;
  }

  it('le catalogue contient les deux quêtes, marquées « module Sorties »', () => {
    const day = CATALOG.quests.find((q) => q.id === 'q-petite-sortie')!;
    const week = CATALOG.quests.find((q) => q.id === 'q-trois-sorties')!;
    expect(day).toMatchObject({ cadence: 'day', requires: 'outings', when: { type: 'outings_attempted_total', n: 1 } });
    expect(week).toMatchObject({ cadence: 'week', requires: 'outings', when: { type: 'outings_attempted_total', n: 3 } });
    expect(day.title).toBe('Une petite sortie, même courte');
  });

  it('module masqué ou jamais ouvert : jamais proposées', () => {
    for (let i = 0; i < 60; i++) {
      const q = offers(false, addDays(FIRST, i * 3));
      expect(q.dayOffer).not.toContain('q-petite-sortie');
      expect(q.weekId).not.toBe('q-trois-sorties');
    }
  });

  it('module utilisé : elles font partie des propositions', () => {
    let dayHit = 0;
    let weekHit = 0;
    for (let i = 0; i < 80; i++) {
      const q = offers(true, addDays(FIRST, i * 7));
      if (q.dayOffer.includes('q-petite-sortie')) dayHit++;
      if (q.weekId === 'q-trois-sorties') weekHit++;
    }
    expect(dayHit).toBeGreaterThan(10);
    expect(weekHit).toBeGreaterThan(3);
  });

  function findDay(pred: (q: ReturnType<typeof offers>) => boolean) {
    for (let i = 0; i < 400; i++) {
      const dayKey = addDays(FIRST, i);
      if (pred(offers(true, dayKey))) return dayKey;
    }
    throw new Error('jour introuvable');
  }

  it('la quête du jour se valide avec une sortie tentée (même sans l’avoir faite)', () => {
    const dayKey = findDay((q) => q.dayOffer.includes('q-petite-sortie'));
    const now = pat(p, dayKey, '12:00');
    const w = active({ ladder: l, outings: [] });
    const first = refresh(ev, p, journalWith(), fresh(p), now, w);
    const chosen = ev.chooseQuest(first.collection, 'q-petite-sortie', now);
    const w2 = active({ ladder: l, outings: [outing(l[0], { day: dayKey, outcome: 'tentee', peak: null })] });
    const done = refresh(ev, p, journalWith(), chosen.state, now, w2);
    const qd = done.results.find((r) => r.kind === 'quest_done');
    expect(qd).toMatchObject({ kind: 'quest_done', questId: 'q-petite-sortie', cadence: 'day', heat: 2 });
    expect(done.collection.quests.doneDay).toBe(true);
    // chaleur : 2 de la sortie + 2 de la quête
    const heat = done.results.find((r) => r.kind === 'heat');
    expect(heat).toMatchObject({ amount: expect.any(Number) });
    expect(done.collection.days[dayKey].heat).toBe(OUTING_HEAT);
  });

  it('la quête de la semaine se valide à 3 sorties tentées ou faites, mélangées', () => {
    const dayKey = findDay((q) => q.weekId === 'q-trois-sorties');
    const ws = weekStartOf(dayKey);
    const mk = (n: number) =>
      active({
        ladder: l,
        outings: [
          outing(l[0], { day: ws, outcome: 'tentee', peak: null }),
          outing(l[0], { day: addDays(ws, 1), outcome: 'faite' }),
          outing(l[0], { day: addDays(ws, 2), outcome: 'partielle', peak: 6 }),
        ].slice(0, n),
      });
    const now = pat(p, addDays(ws, 3), '12:00');
    // le weekId est celui de la semaine de `dayKey` ; on évalue plus tard dans la même semaine
    const base = refresh(ev, p, journalWith(), fresh(p), pat(p, dayKey, '09:00'), active({ ladder: l }));
    expect(base.collection.quests.weekId).toBe('q-trois-sorties');
    const two = refresh(ev, p, journalWith(), base.collection, now, mk(2));
    expect(two.results.some((r) => r.kind === 'quest_done' && r.cadence === 'week')).toBe(false);
    const three = refresh(ev, p, journalWith(), base.collection, now, mk(3));
    const done = three.results.find((r) => r.kind === 'quest_done' && r.cadence === 'week');
    expect(done).toMatchObject({ questId: 'q-trois-sorties', heat: 6 });
  });
});
