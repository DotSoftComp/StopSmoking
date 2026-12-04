import { describe, expect, it } from 'vitest';
import {
  BREATH_PRESETS,
  breathFrame,
  breathsPerMinute,
  clockElapsed,
  clockPause,
  clockResume,
  clockStart,
  completedCycles,
  cycleSeconds,
  normalizePattern,
  patternLabel,
  patternSentence,
  phaseText,
  presetIdOf,
  samePattern,
  toStoredPattern,
  type BreathPhase,
} from '../src/engine';

const P525 = { inhale: 5, holdIn: 2, exhale: 5 };
const P55 = { inhale: 5, exhale: 5 };
const P46 = { inhale: 4, exhale: 6 };
const BOX = { inhale: 4, holdIn: 4, exhale: 4, holdOut: 4 };

describe('rythmes', () => {
  it('durée de cycle : 5-2-5 = 12 s, 5-5 = 10 s, 4-6 = 10 s, carré = 16 s, personnalisé', () => {
    expect(cycleSeconds(P525)).toBe(12);
    expect(cycleSeconds(P55)).toBe(10);
    expect(cycleSeconds(P46)).toBe(10);
    expect(cycleSeconds(BOX)).toBe(16);
    expect(cycleSeconds({ inhale: 3, holdIn: 1, exhale: 6, holdOut: 2 })).toBe(12);
  });

  it('respirations par minute : 6 pour 5-5 seulement, 5 pour 5-2-5, 3,75 pour le carré', () => {
    expect(breathsPerMinute(P55)).toBe(6);
    expect(breathsPerMinute(P525)).toBe(5);
    expect(breathsPerMinute(BOX)).toBe(3.75);
  });

  it('les cinq préréglages : 5-2-5 par défaut en tête, reconnus par leur identifiant', () => {
    expect(BREATH_PRESETS.map((p) => p.id)).toEqual(['5-2-5', '5-5', '4-6', '4-4-4-4']);
    expect(presetIdOf(P525)).toBe('5-2-5');
    expect(presetIdOf({ inhale: 5, exhale: 5, holdIn: 0, holdOut: 0 })).toBe('5-5'); // retenues à 0 = absentes
    expect(presetIdOf(BOX)).toBe('4-4-4-4');
    expect(presetIdOf({ inhale: 3, holdIn: 1, exhale: 6, holdOut: 2 })).toBe('custom');
    expect(samePattern(P55, { inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 })).toBe(true);
    expect(samePattern(P55, P525)).toBe(false);
  });

  it('libellés : les retenues absentes ne s’affichent pas', () => {
    expect(patternLabel(P55)).toBe('5 · 5');
    expect(patternLabel(P525)).toBe('5 · 2 · 5');
    expect(patternLabel(BOX)).toBe('4 · 4 · 4 · 4');
    expect(patternLabel({ inhale: 4, exhale: 6, holdOut: 3 })).toBe('4 · 0 · 6 · 3');
    expect(patternSentence(P525)).toBe('Inspire 5 s, retiens 2 s, expire 5 s.');
    expect(patternSentence(P55)).toBe('Inspire 5 s, expire 5 s.');
  });

  it('un ancien rythme { inhale, exhale } reste valide ; les valeurs sont bornées de 0 à 8 s', () => {
    expect(normalizePattern(P55)).toEqual({ inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 });
    expect(normalizePattern({ inhale: 12, holdIn: -3, exhale: 5.4, holdOut: 99 })).toEqual({ inhale: 8, holdIn: 0, exhale: 5, holdOut: 8 });
    expect(normalizePattern(null)).toEqual({ inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 });
    expect(normalizePattern({ inhale: Number.NaN, exhale: 4 })).toEqual({ inhale: 5, holdIn: 0, exhale: 4, holdOut: 0 });
    // un cycle d'au moins 2 s : sinon retour au rythme classique
    expect(normalizePattern({ inhale: 0, holdIn: 0, exhale: 1, holdOut: 0 })).toEqual({ inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 });
  });

  it('rythme enregistré : les retenues à 0 sont omises (anciennes séances inchangées)', () => {
    expect(toStoredPattern({ inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 })).toEqual({ inhale: 5, exhale: 5 });
    expect(toStoredPattern(P525)).toEqual({ inhale: 5, holdIn: 2, exhale: 5 });
    expect(toStoredPattern(BOX)).toEqual(BOX);
  });
});

describe('machine à phases', () => {
  it('5-2-5 : inspire, retiens, expire, puis le cycle suivant', () => {
    const f = (ms: number) => breathFrame(ms, P525);
    expect(f(0)).toMatchObject({ phase: 'inhale', level: 0, count: 5, cycles: 0 });
    expect(f(2500).level).toBeCloseTo(0.5, 5);
    expect(f(2500).phase).toBe('inhale');
    expect(f(4999)).toMatchObject({ phase: 'inhale', count: 1 });
    // la retenue : le cercle reste plein
    expect(f(5000)).toMatchObject({ phase: 'holdIn', level: 1, count: 2 });
    expect(f(6000)).toMatchObject({ phase: 'holdIn', level: 1, count: 1 });
    expect(f(6999).level).toBe(1);
    // expire
    expect(f(7000)).toMatchObject({ phase: 'exhale', count: 5 });
    expect(f(7000).level).toBeCloseTo(1, 5);
    expect(f(9500).level).toBeCloseTo(0.5, 5);
    // cycle suivant
    expect(f(12_000)).toMatchObject({ phase: 'inhale', level: 0, cycles: 1, count: 5 });
  });

  it('pulsation douce pendant la retenue : nulle à l’entrée et à la sortie, jamais ailleurs', () => {
    const f = (ms: number) => breathFrame(ms, P525);
    expect(f(5000).pulse).toBe(0);
    expect(f(6000).pulse).toBeCloseTo(1, 5);
    expect(f(6999).pulse).toBeLessThan(0.001);
    expect(f(2000).pulse).toBe(0); // inspire
    expect(f(8000).pulse).toBe(0); // expire
    // le niveau n'est jamais modifié par la pulsation : c'est une valeur à part
    expect(f(6000).level).toBe(1);
  });

  it('respiration carrée : quatre phases, la seconde retenue est cercle vide', () => {
    const f = (ms: number) => breathFrame(ms, BOX);
    const phases: BreathPhase[] = [f(0), f(4000), f(8000), f(12_000)].map((x) => x.phase);
    expect(phases).toEqual(['inhale', 'holdIn', 'exhale', 'holdOut']);
    expect(f(4000).level).toBe(1);
    expect(f(12_000).level).toBe(0);
    expect(f(15_999)).toMatchObject({ phase: 'holdOut', count: 1, cycles: 0 });
    expect(f(16_000)).toMatchObject({ phase: 'inhale', cycles: 1 });
  });

  it('5-5 et 4-6 : aucune retenue, les phases de 0 s sont sautées', () => {
    expect(breathFrame(5000, P55).phase).toBe('exhale');
    expect(breathFrame(4000, P46).phase).toBe('exhale');
    expect(breathFrame(9999, P46)).toMatchObject({ phase: 'exhale', count: 1 });
    expect(breathFrame(10_000, P46)).toMatchObject({ phase: 'inhale', cycles: 1 });
    for (let ms = 0; ms < 40_000; ms += 250) {
      const p = breathFrame(ms, P55).phase;
      expect(p === 'inhale' || p === 'exhale').toBe(true);
    }
  });

  it('plusieurs cycles : la phase et le nombre de cycles restent justes très loin dans la séance', () => {
    // 7 cycles de 12 s + 3 s d'inspiration
    const f = breathFrame(7 * 12_000 + 3000, P525);
    expect(f).toMatchObject({ phase: 'inhale', cycles: 7, count: 2 });
    // 10 minutes : 50 cycles pile
    expect(breathFrame(600_000, P525).cycles).toBe(50);
    expect(completedCycles(600_000, P525)).toBe(50);
    expect(completedCycles(599_999, P525)).toBe(49);
    expect(completedCycles(-5, P525)).toBe(0);
  });

  it('rythme personnalisé : 3-1-6-2, seule la retenue demandée apparaît', () => {
    const p = { inhale: 3, holdIn: 1, exhale: 6, holdOut: 2 };
    const seq = [0, 3000, 4000, 10_000].map((ms) => breathFrame(ms, p).phase);
    expect(seq).toEqual(['inhale', 'holdIn', 'exhale', 'holdOut']);
    expect(breathFrame(12_000, p)).toMatchObject({ phase: 'inhale', cycles: 1 });
    // retenue après l'expiration seulement
    const q = { inhale: 4, exhale: 4, holdOut: 3 };
    expect([0, 4000, 8000, 11_000].map((ms) => breathFrame(ms, q).phase)).toEqual(['inhale', 'exhale', 'holdOut', 'inhale']);
    // inspiration nulle : on commence par la retenue
    expect(breathFrame(0, { inhale: 0, holdIn: 3, exhale: 4 }).phase).toBe('holdIn');
  });

  it('compte à rebours avant le départ, puis fin de séance', () => {
    expect(breathFrame(-3000, P525)).toMatchObject({ phase: 'ready', count: 3, level: 0, cycles: 0 });
    expect(breathFrame(-2999, P525).count).toBe(3);
    expect(breathFrame(-1, P525).count).toBe(1);
    expect(breathFrame(180_000, P525, 180_000)).toMatchObject({ phase: 'done', cycles: 15 });
    expect(breathFrame(500_000, P525, 180_000).phase).toBe('done');
  });

  it('le cercle ne saute jamais : niveau continu à travers toutes les phases', () => {
    for (const p of [P525, P55, P46, BOX, { inhale: 3, holdIn: 1, exhale: 6, holdOut: 2 }]) {
      let prev = breathFrame(0, p).level;
      for (let ms = 25; ms < 80_000; ms += 25) {
        const l = breathFrame(ms, p).level;
        expect(Math.abs(l - prev)).toBeLessThan(0.06);
        prev = l;
      }
    }
  });

  it('libellés affichés dans le cercle : « Retiens… 2 »', () => {
    expect(phaseText(breathFrame(5000, P525))).toBe('Retiens… 2');
    expect(phaseText(breathFrame(1000, P525))).toBe('Inspire… 4');
    expect(phaseText(breathFrame(8000, P525))).toBe('Expire… 4');
    expect(phaseText(breathFrame(12_000, BOX))).toBe('Retiens… 4'); // seconde retenue (poumons vides)
    expect(phaseText(breathFrame(13_000, BOX))).toBe('Retiens… 3');
    expect(phaseText(breathFrame(-2000, P525))).toBe('Prépare-toi… 2');
    expect(phaseText({ phase: 'done', count: 0 }, true)).toBe('Pause');
  });
});

describe('séance par horodatages (dérive en arrière-plan)', () => {
  const T = 1_700_000_000_000;

  it('le temps écoulé vient des horloges, pas des minuteurs : une séance suspendue reste juste', () => {
    let c = clockStart(3000, T);
    expect(clockElapsed(c, T)).toBe(-3000); // compte à rebours
    expect(clockElapsed(c, T + 3000)).toBe(0);
    // l'onglet part en arrière-plan 5 minutes sans aucun tick : au retour, le calcul est exact
    const back = T + 3000 + 300_000;
    expect(clockElapsed(c, back)).toBe(300_000);
    expect(breathFrame(clockElapsed(c, back), P525)).toMatchObject({ phase: 'inhale', cycles: 25, level: 0 });
    // et en plein milieu d'un cycle
    expect(breathFrame(clockElapsed(c, back + 6200), P525)).toMatchObject({ phase: 'holdIn', cycles: 25 });
    c = clockPause(c, back);
    expect(c.t0).toBeNull();
  });

  it('pause et reprise : le temps en pause ne compte pas, même très long', () => {
    let c = clockStart(0, T);
    c = clockPause(c, T + 10_000);
    expect(clockElapsed(c, T + 999_999_999)).toBe(10_000); // en pause : figé
    c = clockResume(c, T + 60_000);
    expect(clockElapsed(c, T + 65_000)).toBe(15_000);
    // reprendre deux fois, ou mettre en pause deux fois, ne change rien
    expect(clockResume(c, T + 70_000)).toBe(c);
    const p1 = clockPause(c, T + 70_000);
    expect(clockPause(p1, T + 90_000)).toBe(p1);
    expect(clockElapsed(p1, T + 1e9)).toBe(20_000);
  });

  it('une séance de 5 min dont l’appli dort 2 min compte 5 min d’horloge, et la phase finale est la bonne', () => {
    const c = clockStart(0, T);
    const total = 300_000;
    // aucun tick pendant 2 min, puis un seul tick à 200 s
    const f = breathFrame(clockElapsed(c, T + 200_000), P525, total);
    expect(200_000 % 12_000).toBe(8000); // 8 s dans le cycle de 12 s : on expire
    expect(f).toMatchObject({ phase: 'exhale', cycles: 16, count: 4 });
  });
});
