import { describe, expect, it } from 'vitest';
import { addDays, outingStats, smokeLinks, tsAtClock, type Smoke, type Wellbeing } from '../src/engine';
import { CUTOFF, TZ, acquire, at, episode, ladder5, outing, wellbeing } from './helpers/outings';

const TODAY = '2026-06-10';
const NOW = at(TODAY, '18:00');
const day = (n: number) => addDays(TODAY, -n);

let sid = 0;
function smoke(dayKey: string, hhmm: string, extra: Partial<Smoke> = {}): Smoke {
  const ts = tsAtClock(dayKey, hhmm, CUTOFF, TZ);
  return { id: `sm${++sid}`, ts, dayKey, source: 'live', portion: 1, ...extra };
}
const stats = (w: Wellbeing, smokes: Smoke[] = []) => outingStats({ wellbeing: w, smokes, now: NOW, cutoffMin: CUTOFF, tz: TZ });

describe('statistiques des sorties : peu de données', () => {
  it('tout est vide mais jamais cassé', () => {
    const s = stats(wellbeing());
    expect(s.attempted).toBe(0);
    expect(s.weeks).toHaveLength(8);
    expect(s.weeks.every((w) => w.attempted === 0)).toBe(true);
    expect(s.progress.ready).toBe(false);
    expect(s.anticipation.ready).toBe(false);
    expect(s.anticipation.insight).toBeNull();
    expect(s.helps.ready).toBe(false);
    expect(s.tobacco.week.text).toBeNull();
    expect(s.tobacco.around.ready).toBe(false);
  });

  it('une seule sortie : le chiffre brut s’affiche, aucune phrase d’interprétation', () => {
    const l = ladder5();
    const s = stats(wellbeing({ ladder: l, outings: [outing(l[0], { day: day(1), before: 8, peak: 3 })] }));
    expect(s.attempted).toBe(1);
    expect(s.weeks[7].attempted).toBe(1);
    expect(s.anticipation.n).toBe(1);
    expect(s.anticipation.insight).toBeNull();
  });
});

describe('sorties par semaine, progression, durée', () => {
  const l = ladder5();
  const outs = [
    ...acquire(l[0], day(20), day(19)),
    ...acquire(l[1], day(12), day(11)),
    outing(l[2], { day: day(2), outcome: 'tentee', peak: null, durationMin: 2 }),
    outing(l[2], { day: day(1), outcome: 'partielle', peak: 7, durationMin: 10 }),
    outing(l[2], { day: day(1), hhmm: '16:00', outcome: 'reportee', peak: null }),
  ];
  const s = stats(wellbeing({ ladder: l, outings: outs }));

  it('compte les sorties tentées et menées par semaine (la remise à plus tard ne compte pas)', () => {
    expect(s.attempted).toBe(6);
    expect(s.done).toBe(5); // 4 faites + 1 partielle
    const total = s.weeks.reduce((n, w) => n + w.attempted, 0);
    expect(total).toBe(6);
    expect(s.weeks[7].attempted).toBe(2); // semaine en cours (lundi 8 juin) : hier et avant-hier
  });

  it('niveau confortable dans le temps', () => {
    expect(s.progress.ready).toBe(true);
    expect(s.progress.acquired).toBe(2);
    expect(s.progress.total).toBe(5);
    expect(s.progress.comfort).toBe(3);
    const levels = s.progress.series.map((p) => p.level);
    expect(levels[levels.length - 1]).toBe(3);
    expect(levels.filter((x) => x !== null).length).toBeGreaterThan(0);
    // jamais de recul d'un niveau dans le temps (une situation acquise le reste)
    const nums = levels.filter((x): x is number => x !== null);
    expect(nums).toEqual([...nums].sort((a, b) => a - b));
  });

  it('durée moyenne', () => {
    expect(s.duration.n).toBe(6);
    expect(s.duration.avgMin).toBeGreaterThan(0);
  });
});

describe('anxiété prévue contre vécue', () => {
  const l = ladder5();
  it('à partir de 5 sorties : une phrase prudente quand l’attente pèse plus que la sortie', () => {
    const outs = [8, 7, 8, 9, 7].map((b, i) => outing(l[0], { day: day(9 - i), before: b, peak: b - 3 }));
    const s = stats(wellbeing({ ladder: l, outings: outs }));
    expect(s.anticipation.ready).toBe(true);
    expect(s.anticipation.avgBefore!).toBeGreaterThan(s.anticipation.avgPeak!);
    expect(s.anticipation.insight?.text).toMatch(/Il semble que/);
    expect(s.anticipation.insight?.text).toMatch(/souvent/);
    expect(s.anticipation.insight?.text).not.toMatch(/donc|à cause|prouve/);
  });

  it('avec 4 sorties seulement : les points existent, pas de phrase', () => {
    const outs = [8, 7, 8, 9].map((b, i) => outing(l[0], { day: day(9 - i), before: b, peak: b - 3 }));
    const s = stats(wellbeing({ ladder: l, outings: outs }));
    expect(s.anticipation.points).toHaveLength(4);
    expect(s.anticipation.ready).toBe(false);
    expect(s.anticipation.insight).toBeNull();
  });

  it('quand le vécu dépasse le prévu, c’est dit sans drame ; quand ils se ressemblent, aussi', () => {
    const above = [3, 3, 4, 3, 3].map((b, i) => outing(l[0], { day: day(9 - i), before: b, peak: b + 3 }));
    expect(stats(wellbeing({ ladder: l, outings: above })).anticipation.insight?.title).toBe('Parfois plus haut que prévu');
    const same = [3, 4, 5, 4, 3].map((b, i) => outing(l[0], { day: day(9 - i), before: b, peak: b }));
    expect(stats(wellbeing({ ladder: l, outings: same })).anticipation.insight?.title).toBe('Ce que tu prévois, ce que tu vis');
  });

  it('les sorties sans pic noté sont ignorées dans la comparaison', () => {
    const outs = [8, 7, 8, 9, 7].map((b, i) => outing(l[0], { day: day(9 - i), before: b, peak: null }));
    expect(stats(wellbeing({ ladder: l, outings: outs })).anticipation.n).toBe(0);
  });
});

describe('ce qui aide, déclencheurs, lieux et heures', () => {
  const l = ladder5();
  it('seuil de 5 occurrences avant toute phrase', () => {
    const four = Array.from({ length: 4 }, (_, i) => outing(l[0], { day: day(i + 1), helped: ['respiration'] }));
    const s4 = stats(wellbeing({ ladder: l, outings: four }));
    expect(s4.helps.items[0]).toMatchObject({ id: 'respiration', count: 4 });
    expect(s4.helps.ready).toBe(false);
    expect(s4.helps.insight).toBeNull();
    const six = Array.from({ length: 6 }, (_, i) => outing(l[0], { day: day(i + 1), helped: i < 5 ? ['respiration'] : ['musique'] }));
    const s6 = stats(wellbeing({ ladder: l, outings: six }));
    expect(s6.helps.ready).toBe(true);
    expect(s6.helps.insight?.text).toMatch(/Respirer/);
  });

  it('les épisodes comptent aussi dans ce qui aide', () => {
    const eps = Array.from({ length: 5 }, (_, i) => episode(day(i + 1), 6, '15:00', { helped: ['ancrage'] }));
    const s = stats(wellbeing({ episodes: eps }));
    expect(s.helps.items[0].id).toBe('ancrage');
    expect(s.helps.ready).toBe(true);
  });

  it('déclencheur, lieu et moment net : une phrase seulement avec écart et 5 occurrences', () => {
    const eps = [
      ...Array.from({ length: 6 }, (_, i) => episode(day(i + 1), 6, '19:30', { trigger: 'foule', place: 'magasin' })),
      episode(day(8), 4, '10:00', { trigger: 'seule', place: 'maison' }),
      episode(day(9), 4, '10:00', { trigger: 'clos', place: 'maison' }),
    ];
    const s = stats(wellbeing({ episodes: eps }));
    expect(s.episodes).toBe(8);
    expect(s.triggers.insight?.text).toMatch(/Beaucoup de monde/);
    expect(s.places.insight?.text).toMatch(/Magasin/);
    expect(s.hours.insight?.text).toMatch(/le soir/);
    expect(s.triggers.insight?.text).toMatch(/pas une explication/);
  });

  it('égalité = pas de phrase', () => {
    const eps = [
      ...Array.from({ length: 5 }, (_, i) => episode(day(i + 1), 6, '19:30', { trigger: 'foule' })),
      ...Array.from({ length: 5 }, (_, i) => episode(day(i + 7), 6, '19:30', { trigger: 'seule' })),
    ];
    expect(stats(wellbeing({ episodes: eps })).triggers.insight).toBeNull();
  });

  it('un déclencheur « je ne sais pas » n’est jamais mis en avant', () => {
    const eps = Array.from({ length: 7 }, (_, i) => episode(day(i + 1), 6, '19:30', { trigger: 'inconnu' }));
    expect(stats(wellbeing({ episodes: eps })).triggers.insight).toBeNull();
  });
});

describe('liens avec les cigarettes', () => {
  const l = ladder5();
  it('place chaque cigarette par rapport à une sortie ou un épisode, par horodatage', () => {
    const o = outing(l[0], { day: day(1), hhmm: '10:00', durationMin: 30 });
    const ep = episode(day(2), 7, '15:00');
    const before = smoke(day(1), '09:30');
    const during = smoke(day(1), '10:15');
    const after = smoke(day(1), '10:50');
    const far = smoke(day(1), '14:00');
    const afterEp = smoke(day(2), '15:40');
    const noted = smoke(day(3), '12:00', { context: { emotion: 'anxiete' } });
    const place = smoke(day(4), '12:00', { context: { place: 'sortie' } });
    const calm = smoke(day(4), '16:00', { context: { emotion: 'calme' } });
    const links = smokeLinks([before, during, after, far, afterEp, noted, place, calm], [o], [ep]);
    expect(links.get(before.id)).toEqual({ outing: 'before' });
    expect(links.get(during.id)).toEqual({ outing: 'during' });
    expect(links.get(after.id)).toEqual({ outing: 'after' });
    expect(links.has(far.id)).toBe(false);
    expect(links.get(afterEp.id)).toEqual({ episode: true });
    expect(links.get(noted.id)).toEqual({ noted: true });
    expect(links.get(place.id)).toEqual({ noted: true });
    expect(links.has(calm.id)).toBe(false);
  });

  it('une sortie remise à plus tard ou sans bilan ne lie aucune cigarette', () => {
    const o = { ...outing(l[0], { day: day(1), hhmm: '10:00', outcome: 'reportee' as const, peak: null }) };
    expect(smokeLinks([smoke(day(1), '10:10')], [o], []).size).toBe(0);
  });

  it('« X cigarettes cette semaine ont suivi un moment d’anxiété ou une sortie » (portions comprises)', () => {
    const o = outing(l[0], { day: day(1), hhmm: '10:00', durationMin: 30 });
    const smokes = [
      smoke(day(1), '10:50', { portion: 0.5 }),
      smoke(day(1), '10:55'),
      smoke(day(2), '12:00', { context: { emotion: 'anxiete' } }),
      smoke(day(2), '17:00'),
      smoke(day(2), '18:00'),
      smoke(day(12), '11:00', { context: { emotion: 'anxiete' } }), // hors semaine
    ];
    const s = stats(wellbeing({ ladder: l, outings: [o] }), smokes);
    expect(s.tobacco.week.linked).toBe(2.5);
    expect(s.tobacco.week.total).toBe(4.5);
    expect(s.tobacco.week.text).toMatch(/2,5 cigarette est arrivée|2,5 cigarettes sont arrivées|2,5 cigarette/);
    expect(s.tobacco.week.text).toMatch(/pas une cause/);
    // 4 cigarettes dans la plage de 30 jours : pas encore de phrase de tendance
    expect(s.tobacco.range.ready).toBe(false);
    expect(s.tobacco.range.insight).toBeNull();
  });

  it('aucune cigarette liée cette semaine : phrase neutre ; aucune cigarette du tout : rien', () => {
    expect(stats(wellbeing(), [smoke(day(1), '12:00')]).tobacco.week.text).toMatch(/aucune cigarette notée/);
    expect(stats(wellbeing(), []).tobacco.week.text).toBeNull();
  });

  it('à partir de 5 cigarettes liées sur 30 jours : une phrase prudente sans cause', () => {
    const smokes = Array.from({ length: 6 }, (_, i) => smoke(day(i + 1), '12:00', { context: { emotion: 'anxiete' } }));
    const s = stats(wellbeing(), [...smokes, smoke(day(1), '20:00')]);
    expect(s.tobacco.range.ready).toBe(true);
    expect(s.tobacco.range.insight?.text).toMatch(/C'est un repère/);
    expect(s.tobacco.range.insight?.text).toMatch(/sans que l'on puisse dire que l'un cause l'autre/);
  });

  it('une petite part de cigarettes liées (moins de 15 %) ne donne aucune phrase', () => {
    const linked = Array.from({ length: 5 }, (_, i) => smoke(day(i + 1), '12:00', { context: { emotion: 'anxiete' } }));
    const others = Array.from({ length: 60 }, (_, i) => smoke(day((i % 20) + 1), '16:00'));
    const s = stats(wellbeing(), [...linked, ...others]);
    expect(s.tobacco.range.linked).toBe(5);
    expect(s.tobacco.range.ready).toBe(false);
    expect(s.tobacco.range.insight).toBeNull();
  });

  it('avant, pendant, après les sorties : seuil de 5 puis phrase', () => {
    const outs = Array.from({ length: 6 }, (_, i) => outing(l[0], { day: day(i + 1), hhmm: '10:00', durationMin: 20 }));
    const smokes = outs.map((o) => ({ ...smoke(o.dayKey, '10:40') })); // 20 minutes après le retour
    const s = stats(wellbeing({ ladder: l, outings: outs }), smokes.slice(0, 4));
    expect(s.tobacco.around.after).toBe(4);
    expect(s.tobacco.around.ready).toBe(false);
    const s6 = stats(wellbeing({ ladder: l, outings: outs }), smokes);
    expect(s6.tobacco.around.ready).toBe(true);
    expect(s6.tobacco.around.insight?.text).toMatch(/après le retour/);
  });
});
