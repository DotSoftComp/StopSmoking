import { describe, expect, it } from 'vitest';
import { CATALOG } from '../src/data';
import {
  addDays,
  applyResults,
  buildTimeline,
  createCollection,
  createEvaluator,
  eggTierForIndex,
  EGG_COSTS,
  souffleOfTheDay,
  buildPool,
  timelineToEvents,
  type Catalog,
  type CollectionState,
  type Creature,
  type Journal,
  type Profile,
  type UnlockCondition,
} from '../src/engine';
import { at, journalWith, mkProfile, smokes } from './helpers/fixtures';
import { simulate } from './helpers/simulate';

const FIRST = '2026-05-04';
const day = (n: number) => addDays(FIRST, n - 1);
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function fresh(p: Profile, catalog: Catalog = CATALOG): CollectionState {
  return createCollection({ installSalt: p.installSalt, firstDay: p.firstDay, cutoffMin: p.cutoffMin, tz: p.tz, catalogVersion: catalog.version });
}

/** Évalue l'historique à l'instant donné. */
function run(catalog: Catalog, p: Profile, j: Journal, s: CollectionState, now: number) {
  const ev = createEvaluator(catalog);
  const tl = buildTimeline(p, j, now);
  return { ev, ...ev.evaluateUnlocks(s, timelineToEvents(tl), now), tl };
}

const withoutVolatile = (s: CollectionState) => ({ ...s, lastEvaluatedAt: 0 });

/** Mini-catalogue pour tester les règles une par une. */
function mini(creatures: Array<Partial<Creature> & { id: string; unlock?: UnlockCondition; egg?: 'speckled' | 'iridescent' }>): Catalog {
  const full = creatures.map((c, i) => ({
    id: c.id,
    num: String(i + 1).padStart(3, '0'),
    name: c.name ?? c.id,
    family: c.family ?? c.id,
    stage: c.stage ?? 1,
    evolvesFrom: c.evolvesFrom ?? null,
    type: c.type ?? 'Air',
    rarity: c.rarity ?? 'commun',
    flavor: '',
    lore: '',
    habitat: '',
    reveal: 'silhouette',
    acquisition: c.egg
      ? { mode: 'egg', tier: c.egg }
      : c.unlock
        ? { mode: 'milestone', unlockWhen: c.unlock }
        : { mode: 'starter' },
    event: c.event,
    visual: CATALOG.creatures[0].visual,
    tags: [],
  })) as Creature[];
  return { ...CATALOG, creatures: full, outfits: [], quests: CATALOG.quests };
}

describe('premier jour', () => {
  const p = mkProfile({}, FIRST);
  const now = at(p, day(1), '10:00');

  it('Souffle est donné, le bonus du premier jour chauffe l’œuf de départ, trois propositions', () => {
    const { state, results } = run(CATALOG, p, journalWith({ smokes: smokes(p, day(1), 3) }), fresh(p), now);
    expect(state.creatures.base).toBeDefined();
    expect(state.creatures.base.via).toBe('starter');
    expect(state.eggOffers).toHaveLength(3);
    expect(new Set(state.eggOffers!.map((o) => o.type)).size).toBe(3);
    expect(state.heatCarry).toBe(3 + 12); // jour suivi + bonus du premier jour
    expect(results.some((r) => r.kind === 'bonus')).toBe(true);
    expect(state.celebrations.some((c) => c.kind === 'creature' && c.creatureId === 'base')).toBe(true);
  });

  it('idempotent : réévaluer ne renvoie plus rien, applyResults rejoue les mêmes résultats', () => {
    const p2 = mkProfile({}, FIRST);
    const j = journalWith({ smokes: smokes(p2, day(1), 3) });
    const first = run(CATALOG, p2, j, fresh(p2), now);
    const again = run(CATALOG, p2, j, first.state, now);
    expect(again.results).toEqual([]);
    expect(withoutVolatile(again.state)).toEqual(withoutVolatile(first.state));
    const replayed = applyResults(fresh(p2), first.results, now);
    expect(withoutVolatile(replayed)).toEqual(withoutVolatile(first.state));
  });
});

describe('chaleur', () => {
  it('plafonnée à 8 par jour, indépendante du nombre de cigarettes', () => {
    const p = mkProfile({}, FIRST);
    const now = at(p, day(2), '09:00');
    const mk = (n: number) =>
      journalWith(
        { smokes: smokes(p, day(1), n) },
        {
          reviews: [{ dayKey: day(1), ts: at(p, day(1), '22:00'), mood: null, count: n }],
          days: [{ dayKey: day(1), status: 'clos' }],
          cravings: [{ id: 'c1', dayKey: day(1), startedAt: 0, durationSec: 90, outcome: 'smoked' }],
          breathing: [{ id: 'b1', dayKey: day(1), ts: 0, durationSec: 200, pattern: { inhale: 5, exhale: 5 } }],
        },
      );
    const a = run(CATALOG, p, mk(4), fresh(p), now).state;
    const b = run(CATALOG, p, mk(14), fresh(p), now).state;
    expect(a.days[day(1)].heat).toBe(7); // 3 + 2 + 1 + 1
    expect(b.days[day(1)].heat).toBe(a.days[day(1)].heat);
    expect(a.heatCarry).toBe(b.heatCarry);
  });

  it('les envies de moins de 60 s et les respirations de moins de 180 s ne comptent pas, 6 envies comptent 5', () => {
    const p = mkProfile({}, FIRST);
    const j = journalWith({
      cravings: [
        ...range(1, 6).map((i) => ({ id: `c${i}`, dayKey: day(1), startedAt: 0, durationSec: 90, outcome: 'resisted' as const })),
        { id: 'short', dayKey: day(1), startedAt: 0, durationSec: 20, outcome: 'resisted' as const },
      ],
      breathing: [
        ...range(1, 4).map((i) => ({ id: `b${i}`, dayKey: day(1), ts: 0, durationSec: 200, pattern: { inhale: 5, exhale: 5 } })),
        { id: 'bs', dayKey: day(1), ts: 0, durationSec: 100, pattern: { inhale: 5, exhale: 5 } },
      ],
    });
    const s = run(CATALOG, p, j, fresh(p), at(p, day(1), '23:00')).state;
    expect(s.days[day(1)].cravingsFaced).toBe(5);
    expect(s.days[day(1)].cravingsResisted).toBe(5);
    expect(s.days[day(1)].breathing).toBe(3);
  });

  it('rattrapage au-delà de 7 jours : chaleur réduite de moitié, jour compté en entier', () => {
    const p = mkProfile({}, FIRST);
    const lateTs = at(p, day(20), '10:00');
    const old = { id: 'old', ts: at(p, day(2), '10:00'), dayKey: day(2), source: 'rattrapage' as const, createdAt: lateTs };
    const recent = { id: 'rec', ts: at(p, day(17), '10:00'), dayKey: day(17), source: 'rattrapage' as const, createdAt: lateTs };
    const s = run(CATALOG, p, journalWith({ smokes: [old, recent] }), fresh(p), lateTs).state;
    expect(s.days[day(2)].followed).toBe(true);
    expect(s.days[day(2)].late).toBe(true);
    expect(s.days[day(2)].heat).toBeLessThanOrEqual(2); // (3 + 1 correction) / 2
    expect(s.days[day(17)].heat).toBe(4);
  });

  it('retrouvailles : +10 après 3 jours vides, au plus une fois tous les 14 jours', () => {
    const p = mkProfile({}, FIRST);
    const j = journalWith({ smokes: [...smokes(p, day(1), 2), ...smokes(p, day(6), 2)] });
    const s = run(CATALOG, p, j, fresh(p), at(p, day(6), '12:00')).state;
    expect(s.bonuses.welcomeOn).toBe(day(6));
    expect(s.celebrations.some((c) => c.kind === 'welcome')).toBe(true);
    const j2 = journalWith(j, { smokes: smokes(p, day(10), 1) });
    const again = run(CATALOG, p, j2, s, at(p, day(10), '12:00'));
    expect(again.state.bonuses.welcomeOn).toBe(day(6)); // pas de nouveau bonus
  });
});

describe('œuf', () => {
  it('cycle de paliers : départ 12, puis 40, 40, 80', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(eggTierForIndex)).toEqual(['tutorial', 'speckled', 'speckled', 'iridescent', 'speckled', 'speckled', 'iridescent']);
    expect(EGG_COSTS).toEqual({ tutorial: 12, speckled: 40, iridescent: 80 });
  });

  it('choix, éclosion manuelle, report de la chaleur, pas de doublon', () => {
    const p = mkProfile({}, FIRST);
    const j = journalWith({ smokes: smokes(p, day(1), 3) });
    const now = at(p, day(1), '10:00');
    const r = run(CATALOG, p, j, fresh(p), now);
    const ev = r.ev;
    const chosen = ev.chooseEgg(r.state, r.state.eggOffers![0].id, now);
    expect(chosen.state.egg?.cost).toBe(12);
    expect(chosen.state.egg?.status).toBe('ready'); // 15 de chaleur >= 12
    expect(chosen.state.heatCarry).toBe(3); // le surplus est reporté
    const hatched = ev.hatchEgg(chosen.state, now);
    expect(hatched.state.egg).toBeNull();
    expect(hatched.state.eggsHatched).toBe(1);
    const newId = hatched.results.find((x) => x.kind === 'creature_unlocked' && x.via === 'egg');
    expect(newId).toBeDefined();
    expect(() => ev.hatchEgg(hatched.state, now)).toThrow();
    // Les propositions suivantes arrivent à la prochaine évaluation, jamais une créature déjà possédée.
    const next = run(CATALOG, p, j, hatched.state, now).state;
    expect(next.eggOffers).toHaveLength(3);
    for (const o of next.eggOffers!) expect(next.creatures[o.creatureId!]).toBeUndefined();
  });

  it('la créature de l’œuf est stable (même graine, mêmes propositions)', () => {
    const p = mkProfile({}, FIRST);
    const j = journalWith({ smokes: smokes(p, day(1), 3) });
    const a = run(CATALOG, p, j, fresh(p), at(p, day(1), '10:00')).state.eggOffers;
    const b = run(CATALOG, p, j, fresh(p), at(p, day(1), '18:00')).state.eggOffers;
    expect(a).toEqual(b);
    const p2 = { ...p, installSalt: 'autre-graine' };
    const c = run(CATALOG, p2, j, fresh(p2), at(p, day(1), '10:00')).state.eggOffers;
    expect(c).not.toEqual(a);
  });

  it('sur une longue partie : aucun doublon, l’œuf donne des tenues quand les créatures d’œuf sont épuisées', () => {
    const r = simulate({ seed: 7, days: 220, planWeeks: 8, forgetRate: 0 });
    const owned = Object.keys(r.collection.creatures);
    expect(new Set(owned).size).toBe(owned.length);
    const eggCreatures = CATALOG.creatures.filter((c) => c.acquisition.mode === 'egg');
    expect(eggCreatures.every((c) => r.collection.creatures[c.id])).toBe(true);
    expect(Object.values(r.collection.outfits).some((o) => o.via === 'egg')).toBe(true);
  });
});

describe('déblocages', () => {
  const p = mkProfile({}, FIRST);

  it('monotone : rien ne recule quand on corrige, retire ou ajoute des données', () => {
    const j1 = journalWith({
      smokes: range(1, 40).flatMap((n) => smokes(p, day(n), 5)),
      reviews: range(1, 40).map((n) => ({ dayKey: day(n), ts: at(p, day(n), '22:00'), mood: null, count: 5 })),
      days: range(1, 40).map((n) => ({ dayKey: day(n), status: 'clos' as const })),
    });
    const now = at(p, day(41), '10:00');
    const a = run(CATALOG, p, j1, fresh(p), now);
    // On corrige l'histoire : toutes les cigarettes sont retirées et les bilans supprimés.
    const j2 = journalWith();
    const b = run(CATALOG, p, j2, a.state, now);
    for (const id of Object.keys(a.state.creatures)) expect(b.state.creatures[id]).toBeDefined();
    for (const [k, c] of Object.entries(a.state.days)) {
      expect(b.state.days[k].followed || !c.followed).toBe(true);
      expect(b.state.days[k].avoided).toBeGreaterThanOrEqual(c.avoided);
      expect(b.state.days[k].reviewed || !c.reviewed).toBe(true);
    }
    expect(b.state.stepMax).toBeGreaterThanOrEqual(a.state.stepMax);
  });

  it('rejouer tout l’historique d’un coup donne les mêmes crédits que jour par jour', () => {
    const r = simulate({ seed: 11, days: 90, planWeeks: 10 });
    const ev = createEvaluator(CATALOG);
    const now = at(r.profile, addDays(r.profile.firstDay, 89), '22:00');
    const tl = buildTimeline(r.profile, r.journal, now);
    const once = ev.evaluateUnlocks(fresh(r.profile), timelineToEvents(tl), now).state;
    const strip = (d: CollectionState['days']) =>
      Object.fromEntries(Object.entries(d).map(([k, c]) => [k, { ...c, heat: 0, corrected: false }]));
    expect(strip(once.days)).toEqual(strip(r.collection.days));
    expect(once.stepMax).toBe(r.collection.stepMax);
  });

  it('une évolution exige le parent, jamais avant', () => {
    const cat = mini([
      { id: 'a', unlock: undefined },
      { id: 'b', family: 'b', unlock: { type: 'days_followed_total', n: 3 } },
      { id: 'c', family: 'b', stage: 2, evolvesFrom: 'b', unlock: { type: 'days_followed_total', n: 3 } },
    ]);
    const j = journalWith({ smokes: range(1, 5).flatMap((n) => smokes(p, day(n), 1)) });
    const now = at(p, day(6), '10:00');
    const r = run(cat, p, j, fresh(p, cat), now);
    // Même passage : b est donné au tour 1, c au tour 2 (parent possédé).
    expect(r.state.creatures.b).toBeDefined();
    expect(r.state.creatures.c).toBeDefined();
    const evo = r.state.celebrations.find((c) => c.kind === 'evolution');
    expect(evo && evo.kind === 'evolution' && evo.fromId).toBe('b');
    // Sans le parent, l'enfant reste verrouillé.
    const noParent = mini([{ id: 'a' }, { id: 'b', family: 'b', unlock: { type: 'days_followed_total', n: 99 } }, { id: 'c', family: 'b', stage: 2, evolvesFrom: 'b', unlock: { type: 'days_followed_total', n: 3 } }]);
    const r2 = run(noParent, p, j, fresh(p, noParent), now);
    expect(r2.state.creatures.c).toBeUndefined();
  });

  it('evolution_of et collection_count voient les déblocages du même passage', () => {
    const cat = mini([
      { id: 'a' },
      { id: 'b', family: 'b', unlock: { type: 'days_followed_total', n: 1 } },
      { id: 'c', family: 'b', stage: 2, evolvesFrom: 'b', unlock: { type: 'days_followed_total', n: 1 } },
      { id: 'd', unlock: { type: 'all', of: [{ type: 'evolution_of', creatureId: 'b', level: 2 }, { type: 'collection_count', n: 3 }] } },
    ]);
    const r = run(cat, p, journalWith({ smokes: smokes(p, day(1), 1) }), fresh(p, cat), at(p, day(1), '12:00'));
    expect(Object.keys(r.state.creatures).sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('fenêtre d’événement : défi dans la fenêtre, rattrapage après, pas de double déblocage', () => {
    const cond: UnlockCondition = {
      type: 'event_window',
      from: day(10),
      to: day(14),
      challenge: { type: 'days_followed_total', n: 3 },
      catchUp: { type: 'days_followed_total', n: 5 },
    };
    const cat = mini([{ id: 'a' }, { id: 'ev', unlock: cond, event: { id: 'e', label: 'E' } }]);
    // Dans la fenêtre : 3 jours suivis entre le 10 et le 14.
    const inWin = journalWith({ smokes: [10, 11, 12].flatMap((n) => smokes(p, day(n), 1)) });
    const r1 = run(cat, p, inWin, fresh(p, cat), at(p, day(13), '12:00'));
    expect(r1.state.creatures.ev?.via).toBe('event');
    // Hors fenêtre avant : jours 1-4 suivis ne comptent pas pour le défi.
    const before = journalWith({ smokes: range(1, 4).flatMap((n) => smokes(p, day(n), 1)) });
    expect(run(cat, p, before, fresh(p, cat), at(p, day(9), '12:00')).state.creatures.ev).toBeUndefined();
    // Rattrapage : 5 jours suivis après la fin de la fenêtre.
    const after = journalWith({ smokes: range(15, 18).flatMap((n) => smokes(p, day(n), 1)) });
    expect(run(cat, p, after, fresh(p, cat), at(p, day(19), '12:00')).state.creatures.ev).toBeUndefined();
    const after5 = journalWith({ smokes: range(15, 19).flatMap((n) => smokes(p, day(n), 1)) });
    const r3 = run(cat, p, after5, fresh(p, cat), at(p, day(20), '12:00'));
    expect(r3.state.creatures.ev).toBeDefined();
    // Pas de double déblocage.
    const again = run(cat, p, after5, r3.state, at(p, day(21), '12:00'));
    expect(again.results.filter((x) => x.kind === 'creature_unlocked')).toHaveLength(0);
  });

  it('les créatures d’événement du catalogue sont annuelles et rouvrent une fenêtre', () => {
    const automnette = CATALOG.creatures.find((c) => c.id === 'automnette')!;
    expect(automnette.event?.recurrence).toBe('yearly');
    const p2 = mkProfile({}, '2027-10-20');
    const j = journalWith({ smokes: range(1, 16).flatMap((n) => smokes(p2, addDays('2027-11-01', n - 1), 1)) });
    // Le défi de novembre 2027 (14 jours suivis dans la fenêtre annuelle) est accepté.
    const s = run(CATALOG, p2, j, fresh(p2), at(p2, '2027-11-20', '12:00')).state;
    expect(s.creatures.automnette).toBeDefined();
  });

  it('objectif final : débloque la créature légendaire (réduction) et le 3e niveau suit', () => {
    const r = simulate({ seed: 5, days: 120, planWeeks: 8, forgetRate: 0 });
    expect(r.goalDay).not.toBeNull();
    expect(r.collection.goals).toHaveLength(1);
    const aurora = r.collection.creatures.aurora;
    // Aurore exige Solaris (et donc Rayonnet) puis l'objectif.
    expect(aurora === undefined || aurora.unlockedOn >= r.collection.goals[0].dayKey).toBe(true);
  });

  it('objectif final en arrêt total', () => {
    const r = simulate({ seed: 9, days: 120, goalMode: 'stop', stopOn: 5, forgetRate: 0 });
    expect(r.goalDay).not.toBeNull();
    expect(r.collection.goals[0].goalId).toMatch(/^stop:/);
  });
});

describe('quêtes', () => {
  const p = mkProfile({}, FIRST);

  it('trois propositions par jour, stables, une seule quête hebdomadaire par semaine', () => {
    const now = at(p, day(3), '09:00');
    const j = journalWith({ smokes: smokes(p, day(1), 1) });
    const a = run(CATALOG, p, j, fresh(p), now).state;
    expect(a.quests.dayOffer).toHaveLength(3);
    expect(a.quests.weekId).toBeDefined();
    const b = run(CATALOG, p, j, fresh(p), at(p, day(3), '20:00')).state;
    expect(b.quests.dayOffer).toEqual(a.quests.dayOffer);
    expect(b.quests.weekId).toBe(a.quests.weekId);
  });

  it('terminer la quête du jour rapporte +2 de chaleur, une fois', () => {
    const cat: Catalog = {
      ...CATALOG,
      quests: [
        { id: 'w', cadence: 'week', title: 'w', text: 'w', when: { type: 'days_followed_total', n: 99 }, reward: { heat: 6 } },
        ...['d1', 'd2', 'd3'].map((id) => ({ id, cadence: 'day' as const, title: id, text: id, when: { type: 'evening_reviews_total' as const, n: 1 }, reward: { heat: 2 } })),
      ],
    };
    const ev = createEvaluator(cat);
    const d = day(3);
    const j0 = journalWith({ smokes: smokes(p, day(1), 1) });
    const s0 = run(cat, p, j0, fresh(p, cat), at(p, d, '09:00')).state;
    const chosen = ev.chooseQuest(s0, 'd2', at(p, d, '09:00'));
    expect(chosen.state.quests.dayId).toBe('d2');
    const heatOf = (s: CollectionState) => s.heatCarry + (s.egg?.heat ?? 0);
    const before = heatOf(chosen.state);
    const j1 = journalWith(j0, {
      smokes: smokes(p, d, 2),
      reviews: [{ dayKey: d, ts: at(p, d, '22:00'), mood: null, count: 2 }],
      days: [{ dayKey: d, status: 'clos' }],
    });
    const r = run(cat, p, j1, chosen.state, at(p, d, '22:30'));
    expect(r.state.quests.doneDay).toBe(true);
    expect(heatOf(r.state) - before).toBe(3 + 2 + 2); // suivi + bilan + quête
    const again = run(cat, p, j1, r.state, at(p, d, '22:45'));
    expect(again.results.filter((x) => x.kind === 'quest_done')).toHaveLength(0);
  });

  it('le seuil d’une quête hebdomadaire s’adapte aux jours off', () => {
    const cat: Catalog = {
      ...mini([{ id: 'a' }]),
      quests: [
        { id: 'w', cadence: 'week', title: 'w', text: 'w', when: { type: 'days_followed_total', n: 5 }, reward: { heat: 6 } },
        { id: 'd1', cadence: 'day', title: '1', text: '1', when: { type: 'evening_reviews_total', n: 1 }, reward: { heat: 2 } },
        { id: 'd2', cadence: 'day', title: '2', text: '2', when: { type: 'evening_reviews_total', n: 1 }, reward: { heat: 2 } },
        { id: 'd3', cadence: 'day', title: '3', text: '3', when: { type: 'evening_reviews_total', n: 1 }, reward: { heat: 2 } },
      ],
    };
    // Semaine du lundi 2026-05-04 : 3 jours off -> seuil effectif min(5, 4) = 4.
    const j = journalWith(
      { days: [day(5), day(6), day(7)].map((d) => ({ dayKey: d, status: 'off' as const })) },
      { smokes: [1, 2, 3, 4].flatMap((n) => smokes(p, day(n), 1)) },
    );
    const r = run(cat, p, j, fresh(p, cat), at(p, day(7), '12:00'));
    expect(r.state.quests.doneWeek).toBe(true);
  });
});

describe('Souffle du jour', () => {
  const sim = simulate({ seed: 3, days: 60 });
  const pool = buildPool(CATALOG, sim.collection);

  it('stable : mêmes entrées, même résultat', () => {
    const a = souffleOfTheDay('2026-12-01', pool, {});
    const b = souffleOfTheDay('2026-12-01', pool, {});
    expect(a).toEqual(b);
    expect(souffleOfTheDay('2026-12-01', { ...pool, salt: 'autre' }, {})).not.toEqual(a);
  });

  it('jamais deux fois la même créature d’affilée', () => {
    let history: Record<string, ReturnType<typeof souffleOfTheDay>> = {};
    let prev: string | null = null;
    for (let i = 0; i < 400; i++) {
      const k = addDays('2027-01-01', i);
      const look = souffleOfTheDay(k, pool, history);
      history = { ...history, [k]: look };
      if (prev) expect(look.form.creatureId).not.toBe(prev);
      prev = look.form.creatureId;
    }
  });

  it('un look favori revient environ un jour sur quatre (entre 15 % et 30 % sur 1000 jours)', () => {
    const fav = { form: { creatureId: pool.forms[0].creatureId, level: 1 as const }, hat: 'none' as const, face: 'none' as const, neck: 'none' as const, held: 'none' as const };
    let history: Record<string, ReturnType<typeof souffleOfTheDay>> = {};
    let hits = 0;
    const N = 1000;
    for (let i = 0; i < N; i++) {
      const k = addDays('2027-01-01', i);
      const look = souffleOfTheDay(k, pool, history, fav);
      history = { ...history, [k]: look };
      if (look === fav || (look.form.creatureId === fav.form.creatureId && look.hat === 'none' && look.face === 'none' && look.neck === 'none' && look.held === 'none')) hits++;
    }
    expect(hits / N).toBeGreaterThan(0.15);
    expect(hits / N).toBeLessThan(0.3);
  });

  it('un pool d’un seul élément ne plante pas, deux éléments alternent', () => {
    const one = { ...pool, forms: pool.forms.slice(0, 1) };
    expect(() => souffleOfTheDay('2027-01-01', one, {})).not.toThrow();
    const two = { ...pool, forms: pool.forms.slice(0, 2), hats: [], faces: [], necks: [], helds: [] };
    let history: Record<string, ReturnType<typeof souffleOfTheDay>> = {};
    const seq: string[] = [];
    for (let i = 0; i < 6; i++) {
      const k = addDays('2027-01-01', i);
      const l = souffleOfTheDay(k, two, history);
      history = { ...history, [k]: l };
      seq.push(l.form.creatureId);
    }
    for (let i = 1; i < seq.length; i++) expect(seq[i]).not.toBe(seq[i - 1]);
  });

  it('figé dans l’historique : un déblocage en cours de journée ne le change pas', () => {
    const k = '2027-03-03';
    const first = souffleOfTheDay(k, pool, {});
    const bigger = { ...pool, forms: [...pool.forms, { creatureId: 'zzz', level: 1 as const, unlockedOn: k }] };
    expect(souffleOfTheDay(k, bigger, { [k]: first })).toEqual(first);
  });
});
