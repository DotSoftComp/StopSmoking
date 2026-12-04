import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  HEAT_BINS,
  MIN_DETAILED,
  MIN_OCCURRENCES,
  addDays,
  alternativesFor,
  bandOfHour,
  dayWhy,
  heatBinOf,
  insights,
  rankByUse,
  tsAtClock,
  type Craving,
  type Insight,
  type InsightId,
  type InsightsResult,
  type Smoke,
  type SmokeContext,
} from '../src/engine';
import { StoreError, configureStore, resetStoreForTests, selectInsights, setClock, useApp } from '../src/store';
import { TZ } from './helpers/fixtures';

const TO = '2026-05-31';
const FROM28 = addDays(TO, -27);
const NOW = tsAtClock(TO, '22:00', 120, TZ);
const range = { from: FROM28, to: TO };

let n = 0;
/** Une cigarette à une heure donnée d'un jour logique (fuseau de Paris, fin de journée à 02:00). */
function sm(dayKey: string, hhmm: string, extra: { trigger?: string; portion?: Smoke['portion']; context?: SmokeContext } = {}): Smoke {
  const ts = tsAtClock(dayKey, hhmm, 120, TZ);
  return { id: `s${++n}`, ts, dayKey, source: 'live', createdAt: ts, ...extra };
}
function cr(dayKey: string, outcome: 'resisted' | 'smoked', extra: Partial<Craving> = {}): Craving {
  return { id: `c${++n}`, dayKey, startedAt: tsAtClock(dayKey, '15:00', 120, TZ), durationSec: 200, outcome, ...extra };
}
const run = (smokes: Smoke[], cravings: Craving[] = [], r = range, now = NOW): InsightsResult => insights(smokes, cravings, r, now, { tz: TZ });
const find = (res: InsightsResult, id: InsightId): Insight | undefined => res.items.find((i) => i.id === id);
/** `k` jours consécutifs finissant à `to`, du plus ancien au plus récent. */
const lastDays = (k: number, to = TO) => Array.from({ length: k }, (_, i) => addDays(to, -(k - 1 - i)));

/** Jeu de données riche : 14 jours, un café du matin presque tous les jours, du stress le soir. */
function richData(): Smoke[] {
  const out: Smoke[] = [];
  for (const d of lastDays(14)) {
    out.push(sm(d, '08:40', { trigger: 'cafe', context: { emotion: 'calme', place: 'maison', intensity: 3 } }));
    out.push(sm(d, '12:30', { trigger: 'repas', context: { emotion: 'calme', intensity: 2 } }));
    out.push(sm(d, '20:15', { trigger: 'stress', context: { emotion: 'stress', place: 'maison', intensity: 4 } }));
    out.push(sm(d, '21:30', { trigger: 'stress', context: { emotion: 'stress', intensity: 5 } }));
  }
  return out;
}

describe('seuils de confiance : jamais de faux positif avec peu de données', () => {
  it('aucune cigarette : état d’attente encourageant, aucun constat', () => {
    const r = run([]);
    expect(r.state).toBe('waiting');
    expect(r.items).toEqual([]);
    expect(r.alternatives).toEqual([]);
    expect(r.need).toBe(MIN_DETAILED);
    expect(r.detailed).toBe(0);
  });

  it('4 cigarettes détaillées : toujours en attente, même si elles disent toutes la même chose', () => {
    const d = lastDays(4).map((day) => sm(day, '09:00', { trigger: 'cafe', context: { emotion: 'stress', automatic: true } }));
    const r = run(d);
    expect(r.state).toBe('waiting');
    expect(r.detailed).toBe(4);
    expect(r.items).toHaveLength(0);
  });

  it('beaucoup de cigarettes sans aucun détail : on attend les détails, on ne devine rien', () => {
    const r = run(lastDays(14).flatMap((d) => [sm(d, '09:00'), sm(d, '14:00'), sm(d, '20:00')]));
    expect(r.state).toBe('waiting');
    expect(r.smokes).toBe(42);
    expect(r.detailed).toBe(0);
    expect(r.items).toHaveLength(0);
  });

  it('5 cigarettes détaillées mais aucun motif ne se détache : rien n’est affiché', () => {
    const triggers = ['cafe', 'stress', 'pause', 'repas', 'ennui'];
    const r = run(triggers.map((t, i) => sm(lastDays(5)[i], '10:00', { trigger: t })));
    expect(r.state).toBe('nothing'); // et « le moment le plus chargé » n'est pas affirmé avec moins de 8 cigarettes
    expect(r.items).toHaveLength(0);
    expect(r.alternatives).toHaveLength(0);
  });

  it('un motif à 4 occurrences ne suffit pas, à 5 il suffit', () => {
    const other = ['stress', 'pause', 'repas'].map((t, i) => sm(lastDays(3)[i], '15:00', { trigger: t }));
    const four = run([...lastDays(4).map((d) => sm(d, '09:00', { trigger: 'cafe' })), ...other, sm(TO, '16:00', { trigger: 'ennui' })]);
    expect(find(four, 'main_trigger')).toBeUndefined();
    const five = run([...lastDays(5).map((d) => sm(d, '09:00', { trigger: 'cafe' })), ...other]);
    expect(find(five, 'main_trigger')?.text).toContain('le café');
  });

  it('écart net exigé : 6 cafés contre 5 stress ne désigne personne, 9 contre 5 oui', () => {
    const mix = (cafe: number, stress: number) => [
      ...Array.from({ length: cafe }, (_, i) => sm(lastDays(14)[i % 14], '09:00', { trigger: 'cafe' })),
      ...Array.from({ length: stress }, (_, i) => sm(lastDays(14)[i % 14], '15:00', { trigger: 'stress' })),
    ];
    expect(find(run(mix(6, 5)), 'main_trigger')).toBeUndefined();
    const clear = find(run(mix(9, 5)), 'main_trigger');
    expect(clear?.text).toContain('le café');
    expect(clear?.n).toBe(9);
  });

  it('les portions comptent : 6 demi-cafés (3) pèsent moins que 5 stress entiers (5)', () => {
    const cafes = Array.from({ length: 6 }, (_, i) => sm(lastDays(14)[i], '09:00', { trigger: 'cafe', portion: 0.5 }));
    const stress = Array.from({ length: 5 }, (_, i) => sm(lastDays(14)[i], '15:00', { trigger: 'stress' }));
    const it = find(run([...cafes, ...stress]), 'main_trigger');
    expect(it?.text).toContain('le stress');
    expect(it?.text).toContain('5 cigarettes sur 8'); // 5 + 3 demi
    expect(it?.figure).toBe('63 %');
    // sans portions, c'est l'inverse (le café aurait 6 occurrences contre 5, sans écart net)
    const asWhole = [...cafes.map((c) => ({ ...c, portion: 1 as const })), ...stress];
    expect(find(run(asWhole), 'main_trigger')).toBeUndefined();
  });

  it('les cigarettes hors plage ou dans le futur sont ignorées', () => {
    const old = Array.from({ length: 10 }, () => sm(addDays(FROM28, -5), '09:00', { trigger: 'cafe', context: { emotion: 'stress' } }));
    const future = Array.from({ length: 10 }, () => sm(TO, '23:30', { trigger: 'cafe', context: { emotion: 'stress' } }));
    const r = run([...old, ...future], [], range, tsAtClock(TO, '10:00', 120, TZ));
    expect(r.smokes).toBe(0);
    expect(r.state).toBe('waiting');
  });

  it('pas d’effondrement sur des données absurdes (champs inconnus, plage inversée)', () => {
    const weird = [sm(TO, '09:00', { trigger: 'inconnu-total', context: { emotion: 'bizarre' as never } })];
    expect(() => run(weird)).not.toThrow();
    expect(() => run(weird, [], { from: TO, to: FROM28 })).not.toThrow();
    expect(run(weird, [], { from: TO, to: FROM28 }).smokes).toBe(0);
  });
});

describe('constats avec assez de données', () => {
  const data = richData();
  const res = run(data);

  it('état prêt, formulations prudentes et chiffrées', () => {
    expect(res.state).toBe('ready');
    expect(res.smokes).toBe(56);
    expect(res.detailed).toBe(56);
    for (const it of res.items) {
      expect(it.text.length).toBeGreaterThan(20);
      expect(it.figure.length).toBeGreaterThan(0);
      expect(it.n).toBeGreaterThanOrEqual(MIN_OCCURRENCES);
      // ton : jamais d'ordre, jamais de culpabilité, aucune allégation médicale
      expect(it.text).not.toMatch(/(tu dois|il faut|interdit|honte|faute|mauvais|santé|médic|cancer|nicotine|maladie)/i);
    }
  });

  it('motif principal : le stress (28 cigarettes sur 56 = 50 %)', () => {
    const it = find(res, 'main_trigger');
    expect(it).toBeDefined();
    expect(it?.text.startsWith("Souvent, c'est le stress")).toBe(true);
    expect(it?.text).toContain('le stress');
    expect(it?.text).toContain('28 cigarettes sur 56');
    expect(it?.text).toContain('14 derniers jours');
    expect(it?.figure).toBe('50 %');
    expect(it?.tone).toBe('neutral');
  });

  it('moment le plus chargé : le soir, avec son motif dominant', () => {
    const it = find(res, 'busiest_band');
    expect(it?.figure).toBe('Soir');
    expect(it?.text).toContain('le soir');
    expect(it?.text).toContain('28 cigarettes sur 56');
    expect(it?.text).toContain('surtout autour du stress');
  });

  it('émotion du soir : le stress', () => {
    const it = find(res, 'evening_emotion');
    expect(it?.text).toContain('Le soir, il semble que le stress');
    expect(it?.figure).toBe('Stress');
  });

  it('forte envie contre réflexe : 28 fortes, aucun réflexe', () => {
    const it = find(res, 'craving_vs_automatic');
    expect(it?.text).toContain('vraie envie forte');
    expect(it?.text).toContain('(28)');
  });

  it('pas de constat sur les automatiques quand il n’y en a pas', () => {
    expect(find(res, 'automatic_share')).toBeUndefined();
    expect(find(res, 'automatic_trend')).toBeUndefined();
    expect(find(res, 'trigger_trend')).toBeUndefined(); // rien ne bouge d'une semaine à l'autre
  });

  it('pure et déterministe : mêmes entrées, mêmes sorties, entrées intactes', () => {
    const before = JSON.stringify(data);
    const a = run(data);
    const b = run([...data].reverse());
    expect(JSON.stringify(data)).toBe(before);
    expect(a.items.map((i) => i.text)).toEqual(b.items.map((i) => i.text));
    expect(a.charts.triggers).toEqual(b.charts.triggers);
  });

  it('idées liées au motif dominant, une phrase chacune, au plus trois, avec lien vers la cohérence cardiaque quand c’est pertinent', () => {
    expect(res.alternatives.length).toBeGreaterThan(0);
    expect(res.alternatives.length).toBeLessThanOrEqual(3);
    const stress = res.alternatives.find((a) => a.id === 'trigger:stress');
    expect(stress?.forLabel).toBe('Pour le stress');
    expect(stress?.link).toEqual({ href: '/craving', label: 'Respirer avec Souffle' });
    for (const a of res.alternatives) {
      expect(a.text.split(/[.!?]\s/).length).toBe(1); // une seule phrase
      expect(a.text).not.toMatch(/(tu dois|il faut|interdit|honte|faute|mauvais|santé|médic|cancer|nicotine|maladie)/i);
    }
  });
});

describe('automatiques et leur évolution', () => {
  it('part d’automatiques : à partir de 5 cigarettes automatiques', () => {
    const mk = (auto: number) => lastDays(14).slice(0, 12).map((d, i) => sm(d, '15:00', { context: { emotion: 'ennui', automatic: i < auto ? true : undefined } }));
    expect(find(run(mk(4)), 'automatic_share')).toBeUndefined();
    const it = find(run(mk(6)), 'automatic_share');
    expect(it?.text).toContain('50 %');
    expect(it?.figure).toBe('50 %');
  });

  it('évolution : de 60 % à 25 % d’une semaine à l’autre = en baisse, ton encourageant', () => {
    const days = lastDays(14);
    const prev: Smoke[] = Array.from({ length: 10 }, (_, i) => sm(days[i % 7], '14:00', { context: { emotion: 'ennui', automatic: i < 6 ? true : undefined } }));
    const recent: Smoke[] = Array.from({ length: 8 }, (_, i) => sm(days[7 + (i % 7)], '14:00', { context: { emotion: 'ennui', automatic: i < 2 ? true : undefined } }));
    const it = find(run([...prev, ...recent]), 'automatic_trend');
    expect(it?.tone).toBe('good');
    expect(it?.text).toContain('25 %');
    expect(it?.text).toContain('60 %');
    expect(it?.text).toContain('baisser');
    expect(it?.figure).toBe('−35 pts');
  });

  it('évolution à la hausse : formulée sans alarme', () => {
    const days = lastDays(14);
    const prev: Smoke[] = Array.from({ length: 8 }, (_, i) => sm(days[i % 7], '14:00', { context: { emotion: 'ennui', automatic: i < 2 ? true : undefined } }));
    const recent: Smoke[] = Array.from({ length: 10 }, (_, i) => sm(days[7 + (i % 7)], '14:00', { context: { emotion: 'ennui', automatic: i < 7 ? true : undefined } }));
    const it = find(run([...prev, ...recent]), 'automatic_trend');
    expect(it?.tone).toBe('neutral');
    expect(it?.text).toContain('remonter');
  });

  it('pas d’évolution sans deux semaines de recul ni assez de données dans chaque semaine', () => {
    const days = lastDays(14);
    const only7 = run(days.slice(7).flatMap((d) => [sm(d, '14:00', { context: { automatic: true } }), sm(d, '16:00', { context: { automatic: true } })]), [], { from: days[7], to: TO });
    expect(find(only7, 'automatic_trend')).toBeUndefined();
    const thin = run([...days.slice(0, 7).map((d) => sm(d, '14:00', { context: { automatic: true } })).slice(0, 3), ...days.slice(7).map((d) => sm(d, '14:00', { context: { emotion: 'calme' } }))]);
    expect(find(thin, 'automatic_trend')).toBeUndefined();
  });
});

describe('autres constats', () => {
  it('une émotion « rien de particulier » n’est jamais mise en avant', () => {
    const d = lastDays(14);
    const flat = Array.from({ length: 10 }, (_, i) => sm(d[i], '20:30', { context: { emotion: 'rien' } }));
    expect(find(run(flat), 'evening_emotion')).toBeUndefined();
  });

  it('réflexe plus fréquent que l’envie forte', () => {
    const d = lastDays(14);
    const mixed = [
      ...Array.from({ length: 9 }, (_, i) => sm(d[i], '11:00', { context: { automatic: true } })),
      ...Array.from({ length: 2 }, (_, i) => sm(d[i], '15:00', { context: { intensity: 5 } })),
    ];
    const it = find(run(mixed), 'craving_vs_automatic');
    expect(it?.text).toContain("d'un réflexe (9)");
    expect(it?.text).toContain('pause d\'une minute');
    // les deux ensemble, sans écart : rien
    const tie = [
      ...Array.from({ length: 6 }, (_, i) => sm(d[i], '11:00', { context: { automatic: true } })),
      ...Array.from({ length: 6 }, (_, i) => sm(d[i], '15:00', { context: { intensity: 5 } })),
    ];
    expect(find(run(tie), 'craving_vs_automatic')).toBeUndefined();
  });

  it('un motif qui baisse d’une semaine à l’autre : bonne nouvelle', () => {
    const d = lastDays(14);
    const prev = Array.from({ length: 6 }, (_, i) => sm(d[i], '10:00', { trigger: 'cafe' }));
    const recent = [sm(d[8], '10:00', { trigger: 'cafe' }), ...Array.from({ length: 4 }, (_, i) => sm(d[8 + i], '16:00', { trigger: 'pause' }))];
    const it = find(run([...prev, ...recent]), 'trigger_trend');
    expect(it?.tone).toBe('good');
    expect(it?.text).toContain('Bonne nouvelle');
    expect(it?.text).toContain('le café');
    expect(it?.text).toContain('1 contre 6');
  });

  it('un motif qui monte : formulé avec prudence', () => {
    const d = lastDays(14);
    const prev = [sm(d[1], '10:00', { trigger: 'stress' }), ...Array.from({ length: 5 }, (_, i) => sm(d[i], '16:00', { trigger: 'pause' }))];
    const recent = [
      ...Array.from({ length: 6 }, (_, i) => sm(d[8 + (i % 6)], '10:00', { trigger: 'stress' })),
      ...Array.from({ length: 5 }, (_, i) => sm(d[8 + i], '16:00', { trigger: 'pause' })),
    ];
    const it = find(run([...prev, ...recent]), 'trigger_trend');
    expect(it?.text).toContain('Il semble que le stress revienne plus');
    expect(it?.tone).toBe('neutral');
  });

  it('pas de tendance quand la semaine d’avant est presque vide (début d’usage)', () => {
    const d = lastDays(14);
    const recent = Array.from({ length: 8 }, (_, i) => sm(d[8 + (i % 6)], '10:00', { trigger: 'cafe' }));
    expect(find(run(recent), 'trigger_trend')).toBeUndefined();
  });

  it('ce qui aide à tenir une envie : l’activité et le déclencheur, seulement avec 5 envies ou plus', () => {
    const d = lastDays(14);
    const withBreath = (i: number, held: boolean) => cr(d[i], held ? 'resisted' : 'smoked', { activities: ['breath'], trigger: i % 2 ? 'ennui' : 'stress' });
    const without = (i: number, held: boolean) => cr(d[i], held ? 'resisted' : 'smoked', { trigger: 'pause' });
    const cravings = [
      ...Array.from({ length: 8 }, (_, i) => withBreath(i, i < 7)),
      ...Array.from({ length: 6 }, (_, i) => without(i, i < 2)),
    ];
    const smokes = lastDays(5).map((day) => sm(day, '10:00', { trigger: 'cafe' }));
    const r = run(smokes, cravings);
    const act = find(r, 'held_activity');
    expect(act?.tone).toBe('good');
    expect(act?.text).toContain('respirer');
    expect(act?.text).toContain('7 envies tenues sur 8');
    const trig = find(r, 'held_trigger');
    expect(trig).toBeUndefined(); // ennui : 4 envies, stress : 4 envies → pas assez
    // trop peu d'envies : rien
    expect(find(run(smokes, cravings.slice(0, 4)), 'held_activity')).toBeUndefined();
    // 6 envies à la pause dont 5 tenues, contre des autres qui échouent : le déclencheur ressort
    const pause = [...Array.from({ length: 6 }, (_, i) => cr(d[i], i < 5 ? 'resisted' : 'smoked', { trigger: 'pause' })), ...Array.from({ length: 6 }, (_, i) => cr(d[i], i < 2 ? 'resisted' : 'smoked', { trigger: 'ennui' }))];
    const t2 = find(run(smokes, pause), 'held_trigger');
    expect(t2?.text).toContain('Face aux pauses, tu as tenu 5 envies sur 6');
  });
});

describe('graphiques : agrégations', () => {
  const r = run(richData());

  it('répartition des motifs : parts en cigarettes-équivalents', () => {
    const t = r.charts.triggers;
    expect(t[0]).toMatchObject({ id: 'stress', count: 28 });
    expect(t.map((x) => x.id)).toEqual(['stress', 'cafe', 'repas']);
    expect(t.reduce((a, x) => a + x.share, 0)).toBeCloseTo(1, 10);
    expect(t.find((x) => x.id === 'cafe')?.share).toBeCloseTo(0.25, 10);
  });

  it('carte heure × motif : colonnes de 3 h, cases pondérées', () => {
    const h = r.charts.heatTrigger;
    expect(h.cols).toHaveLength(8);
    expect(h.cols[0].from).toBe(6);
    expect(h.rows[0]).toMatchObject({ id: 'stress', total: 28 });
    // 20:15 et 21:30 : colonne 18-21 (index 4) et 21-24 (index 5)
    expect(h.cells[0][heatBinOf(20)]).toBe(14);
    expect(h.cells[0][heatBinOf(21)]).toBe(14);
    expect(heatBinOf(6)).toBe(0);
    expect(heatBinOf(5)).toBe(7);
    expect(heatBinOf(2)).toBe(6);
    expect(h.max).toBe(14);
    expect(HEAT_BINS.map((b) => b.from)).toEqual([6, 9, 12, 15, 18, 21, 0, 3]);
    const e = r.charts.heatEmotion;
    expect(e.kind).toBe('emotion');
    expect(e.rows.map((x) => x.id).sort()).toEqual(['calme', 'stress']);
  });

  it('tranches : 5 h à 11 h matin, nuit après 22 h', () => {
    expect(bandOfHour(5).id).toBe('matin');
    expect(bandOfHour(10).id).toBe('matin');
    expect(bandOfHour(11).id).toBe('midi');
    expect(bandOfHour(17).id).toBe('apres_midi');
    expect(bandOfHour(18).id).toBe('soir');
    expect(bandOfHour(22).id).toBe('nuit');
    expect(bandOfHour(3).id).toBe('nuit');
    expect(bandOfHour(4).id).toBe('nuit');
  });

  it('émotion contre intensité : moyenne par émotion', () => {
    const e = r.charts.emotionIntensity;
    expect(e[0]).toMatchObject({ id: 'stress', n: 28 });
    expect(e[0].mean).toBeCloseTo(4.5, 10);
    expect(e[0].counts).toEqual([0, 0, 0, 14, 14]);
    expect(e.find((x) => x.id === 'calme')?.mean).toBeCloseTo(2.5, 10);
  });

  it('évolution des automatiques : par semaine au-delà de 14 jours, par jour sinon', () => {
    expect(r.charts.automatic.unit).toBe('week');
    expect(r.charts.automatic.buckets).toHaveLength(4);
    expect(r.charts.automatic.buckets.reduce((a, b) => a + b.total, 0)).toBe(56);
    const short = run(richData(), [], { from: addDays(TO, -6), to: TO });
    expect(short.charts.automatic.unit).toBe('day');
    expect(short.charts.automatic.buckets).toHaveLength(7);
    expect(short.charts.automatic.buckets.every((b) => b.total === 4)).toBe(true);
    const withAuto = run([...richData(), sm(TO, '21:50', { context: { automatic: true }, portion: 0.5 })], [], { from: addDays(TO, -6), to: TO });
    const last = withAuto.charts.automatic.buckets[6];
    expect(last.automatic).toBe(0.5);
    expect(last.total).toBe(4.5);
  });

  it('les portions sont comptées dans les cartes', () => {
    const half = run(richData().map((s) => ({ ...s, portion: 0.5 as const })));
    expect(half.charts.triggers[0].count).toBe(14);
    expect(half.charts.heatTrigger.max).toBe(7);
  });
});

describe('récapitulatif d’une journée et utilitaires', () => {
  it('dayWhy : motifs, émotions, automatiques, intensité moyenne', () => {
    const day = [
      sm(TO, '09:00', { trigger: 'cafe', context: { emotion: 'stress', intensity: 4 } }),
      sm(TO, '10:00', { trigger: 'cafe', context: { automatic: true, intensity: 3 } }),
      sm(TO, '15:00', { trigger: 'pause' }),
      sm(TO, '16:00'),
    ];
    const w = dayWhy(day)!;
    expect(w.detailed).toBe(3);
    expect(w.parts).toEqual(['Café ×2', 'Pause', 'Stress', '1 automatique', 'envie moyenne 3,5/5']);
    expect(dayWhy([sm(TO, '16:00')])).toBeNull();
    expect(dayWhy([])).toBeNull();
  });

  it('rankByUse : les choix fréquents d’abord, l’ordre d’origine départage', () => {
    const opts = ['cafe', 'stress', 'pause', 'repas'] as const;
    expect(rankByUse(opts, [])).toEqual(['cafe', 'stress', 'pause', 'repas']);
    expect(rankByUse(opts, ['pause', 'pause', 'repas', undefined])).toEqual(['pause', 'repas', 'cafe', 'stress']);
    // à fréquence égale, le plus récent passe devant
    expect(rankByUse(opts, ['repas', 'stress'])).toEqual(['stress', 'repas', 'cafe', 'pause']);
    // l'historique ancien (au-delà de la fenêtre) ne compte plus
    const old = Array.from({ length: 80 }, () => 'repas');
    expect(rankByUse(opts, [...old, ...Array.from({ length: 60 }, () => 'pause')])[0]).toBe('pause');
  });

  it('alternativesFor : jamais plus de trois idées, doublons écartés, ennui = pas de lien', () => {
    expect(alternativesFor({})).toEqual([]);
    const a = alternativesFor({ trigger: 'stress', emotion: 'stress', automatic: true });
    expect(a.map((x) => x.id)).toEqual(['trigger:stress', 'automatic']); // même idée pour le stress et l'émotion : une seule fois
    expect(alternativesFor({ trigger: 'ennui' })[0].link).toBeUndefined();
    expect(alternativesFor({ emotion: 'anxiete' })[0].link?.href).toBe('/craving');
    expect(alternativesFor({ trigger: 'inconnu' })).toEqual([]);
  });
});

describe('store : « Pourquoi je fume » ignore les jours off', () => {
  beforeEach(() => setClock());

  it('selectInsights lit le journal, hors jours off', async () => {
    resetStoreForTests();
    configureStore({ dbName: `ins-${++n}-${Math.random().toString(36).slice(2)}`, storage: null });
    const day = '2026-05-10';
    setClock(() => tsAtClock(day, '21:00', 120, TZ));
    await useApp.getState().init();
    useApp.getState().completeOnboarding({ baseline: 20, tz: TZ, installSalt: 'ins' });
    for (let i = 0; i < 6; i++) useApp.getState().addSmokeAt(day, `1${i}:00`, 'cafe', { context: { emotion: 'ennui' } });
    let r = selectInsights(useApp.getState(), '30d', useApp.getState().now)!;
    expect(r.smokes).toBe(6);
    expect(r.state).toBe('ready');
    expect(r.items.some((i) => i.id === 'main_trigger')).toBe(true);
    useApp.getState().setDayStatus(day, 'off');
    r = selectInsights(useApp.getState(), '30d', useApp.getState().now)!;
    expect(r.smokes).toBe(0);
    expect(r.state).toBe('waiting');
    expect(() => useApp.getState().setCravingContext('nope', {})).toThrowError(StoreError);
  });
});
