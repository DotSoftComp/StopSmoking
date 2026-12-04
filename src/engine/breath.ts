/**
 * Cohérence cardiaque : machine à phases pure. À partir du temps écoulé (ms) on déduit la phase, la taille
 * du cercle et le décompte. Aucun minuteur ici : le temps vient toujours d'horodatages, donc aucune dérive
 * si l'application passe en arrière-plan.
 *
 * Un cycle = inspire → retiens (poumons pleins) → expire → retiens (poumons vides). Une phase de 0 s est sautée.
 */
import type { BreathingPattern } from './types';

/** Une retenue ou une phase va de 0 à 8 secondes. */
export const BREATH_MAX_SEC = 8;
/** Un cycle dure au moins 2 s (sinon on revient au rythme classique 5 · 5). */
const MIN_CYCLE_SEC = 2;

/** Rythme complet : les quatre durées sont toujours présentes. */
export interface FullPattern {
  inhale: number;
  holdIn: number;
  exhale: number;
  holdOut: number;
}

export type BreathPhase = 'ready' | 'inhale' | 'holdIn' | 'exhale' | 'holdOut' | 'done';

/** Les phases jouées dans un cycle, dans l'ordre. */
export const CYCLE_PHASES = ['inhale', 'holdIn', 'exhale', 'holdOut'] as const;
export type CyclePhase = (typeof CYCLE_PHASES)[number];

export interface BreathFrame {
  phase: BreathPhase;
  /** Taille du cercle, 0 (dégonflé) à 1 (gonflé). Pleine pendant la retenue qui suit l'inspiration. */
  level: number;
  /** Petite pulsation douce pendant une retenue (0..1, nulle ailleurs, et nulle à l'entrée et à la sortie de la retenue). */
  pulse: number;
  /** Secondes restantes dans la phase en cours (5, 4, 3, 2, 1). En « ready » : décompte avant le départ. */
  count: number;
  /** Cycles entièrement terminés. */
  cycles: number;
  /** Avancement dans la phase en cours, 0..1. */
  progress: number;
}

/** Rythmes proposés. Le premier est le rythme par défaut (5-2-5 : inspire, retiens, expire). */
export interface PatternPreset {
  id: string;
  pattern: FullPattern;
  label: string;
  hint: string;
}

export const BREATH_PRESETS: ReadonlyArray<PatternPreset> = [
  { id: '5-2-5', pattern: { inhale: 5, holdIn: 2, exhale: 5, holdOut: 0 }, label: '5 · 2 · 5', hint: 'Avec une pause' },
  { id: '5-5', pattern: { inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 }, label: '5 · 5', hint: 'Cohérence classique' },
  { id: '4-6', pattern: { inhale: 4, holdIn: 0, exhale: 6, holdOut: 0 }, label: '4 · 6', hint: 'Plus apaisant' },
  { id: '4-4-4-4', pattern: { inhale: 4, holdIn: 4, exhale: 4, holdOut: 4 }, label: '4 · 4 · 4 · 4', hint: 'Respiration carrée' },
];

/** Rythme par défaut. */
export const DEFAULT_PATTERN: FullPattern = BREATH_PRESETS[0].pattern;

const clampSec = (n: unknown, fallback: number): number => {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : fallback;
  return Math.max(0, Math.min(BREATH_MAX_SEC, v));
};

/** Complète et borne un rythme (ancien `{ inhale, exhale }` compris). Ne lève jamais. */
export function normalizePattern(p: Partial<BreathingPattern> | null | undefined): FullPattern {
  const full: FullPattern = {
    inhale: clampSec(p?.inhale, 5),
    holdIn: clampSec(p?.holdIn, 0),
    exhale: clampSec(p?.exhale, 5),
    holdOut: clampSec(p?.holdOut, 0),
  };
  if (full.inhale + full.holdIn + full.exhale + full.holdOut < MIN_CYCLE_SEC) return { inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 };
  return full;
}

/** Rythme à enregistrer : les retenues à 0 sont omises (les anciens formats restent identiques). */
export function toStoredPattern(p: Partial<BreathingPattern>): BreathingPattern {
  const f = normalizePattern(p);
  return { inhale: f.inhale, ...(f.holdIn > 0 ? { holdIn: f.holdIn } : {}), exhale: f.exhale, ...(f.holdOut > 0 ? { holdOut: f.holdOut } : {}) };
}

/** Durée d'un cycle, en secondes. */
export function cycleSeconds(p: Partial<BreathingPattern>): number {
  const f = normalizePattern(p);
  return f.inhale + f.holdIn + f.exhale + f.holdOut;
}

/** Respirations par minute (un cycle = une respiration). 5-5 → 6 ; 5-2-5 → 5 ; 4-4-4-4 → 3,75. */
export function breathsPerMinute(p: Partial<BreathingPattern>): number {
  return 60 / cycleSeconds(p);
}

/** Deux rythmes sont-ils identiques (retenues absentes = 0) ? */
export function samePattern(a: Partial<BreathingPattern>, b: Partial<BreathingPattern>): boolean {
  const x = normalizePattern(a);
  const y = normalizePattern(b);
  return x.inhale === y.inhale && x.holdIn === y.holdIn && x.exhale === y.exhale && x.holdOut === y.holdOut;
}

/** Identifiant du préréglage correspondant, ou `custom` pour un rythme personnalisé. */
export function presetIdOf(p: Partial<BreathingPattern>): string {
  return BREATH_PRESETS.find((x) => samePattern(x.pattern, p))?.id ?? 'custom';
}

/** « 5 · 2 · 5 », « 5 · 5 », « 4 · 4 · 4 · 4 ». Les retenues absentes ne s'affichent pas. */
export function patternLabel(p: Partial<BreathingPattern>): string {
  const f = normalizePattern(p);
  if (f.holdOut > 0) return `${f.inhale} · ${f.holdIn} · ${f.exhale} · ${f.holdOut}`;
  if (f.holdIn > 0) return `${f.inhale} · ${f.holdIn} · ${f.exhale}`;
  return `${f.inhale} · ${f.exhale}`;
}

/** Phrase de description : « Inspire 5 s, retiens 2 s, expire 5 s. » */
export function patternSentence(p: Partial<BreathingPattern>): string {
  const f = normalizePattern(p);
  const parts = [`Inspire ${f.inhale} s`];
  if (f.holdIn > 0) parts.push(`retiens ${f.holdIn} s`);
  parts.push(`expire ${f.exhale} s`);
  if (f.holdOut > 0) parts.push(`retiens ${f.holdOut} s`);
  return `${parts.join(', ')}.`;
}

const ease = (p: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, p)))) / 2;

/** Durées des phases d'un cycle en ms, dans l'ordre : inspire, retenue, expire, retenue. */
function phaseMs(f: FullPattern): [number, number, number, number] {
  return [f.inhale * 1000, f.holdIn * 1000, f.exhale * 1000, f.holdOut * 1000];
}

/**
 * État de la respiration au temps écoulé `elapsedMs` (négatif = compte à rebours avant le départ).
 * `totalMs` borne la séance : au-delà, la phase est `done`.
 */
export function breathFrame(elapsedMs: number, pattern: Partial<BreathingPattern>, totalMs = Infinity): BreathFrame {
  const f = normalizePattern(pattern);
  const ms = phaseMs(f);
  const cycleMs = ms[0] + ms[1] + ms[2] + ms[3];
  if (elapsedMs < 0) return { phase: 'ready', level: 0, pulse: 0, count: Math.ceil(-elapsedMs / 1000), cycles: 0, progress: 0 };
  if (elapsedMs >= totalMs) return { phase: 'done', level: 0, pulse: 0, count: 0, cycles: Math.floor(totalMs / cycleMs), progress: 1 };
  const cycles = Math.floor(elapsedMs / cycleMs);
  let t = elapsedMs - cycles * cycleMs;
  for (let i = 0; i < 4; i++) {
    const d = ms[i];
    if (d === 0) continue; // phase de 0 s : sautée
    if (t < d) {
      const p = t / d;
      const count = Math.max(1, Math.ceil((d - t) / 1000));
      const phase = CYCLE_PHASES[i];
      const hold = phase === 'holdIn' || phase === 'holdOut';
      // Une retenue suit la dernière phase de mouvement : pleine après l'inspiration, vide après l'expiration.
      const level = phase === 'inhale' ? ease(p) : phase === 'exhale' ? 1 - ease(p) : phase === 'holdIn' ? 1 : 0;
      // Pulsation : un gonflement très doux et symétrique, nul au début et à la fin de la retenue (pas de saut).
      const pulse = hold ? (1 - Math.cos(2 * Math.PI * p)) / 2 : 0;
      return { phase, level, pulse, count, cycles, progress: p };
    }
    t -= d;
  }
  // Arrondi flottant en toute fin de cycle : on retombe sur le début du suivant.
  return { phase: f.inhale > 0 ? 'inhale' : 'exhale', level: 0, pulse: 0, count: 1, cycles: cycles + 1, progress: 0 };
}

/** Nombre de cycles entièrement terminés après `elapsedMs`. */
export function completedCycles(elapsedMs: number, pattern: Partial<BreathingPattern>): number {
  return Math.floor(Math.max(0, elapsedMs) / (cycleSeconds(pattern) * 1000));
}

/** Libellé affiché dans le cercle : « Inspire… 4 », « Retiens… 2 », « Expire… 3 ». */
export function phaseText(frame: Pick<BreathFrame, 'phase' | 'count'>, paused = false): string {
  switch (frame.phase) {
    case 'ready':
      return `Prépare-toi… ${frame.count}`;
    case 'inhale':
      return `Inspire… ${frame.count}`;
    case 'holdIn':
    case 'holdOut':
      return `Retiens… ${frame.count}`;
    case 'exhale':
      return `Expire… ${frame.count}`;
    default:
      return paused ? 'Pause' : 'Respire';
  }
}

// ───────────── Horloge de séance par horodatages ─────────────

/**
 * Horloge d'une séance : le temps écoulé est le cumul des tronçons « en marche », calculé depuis des
 * horodatages. Si l'onglet est suspendu (arrière-plan, écran verrouillé), le calcul reste juste au retour.
 * `acc` = temps accumulé quand la séance n'est pas en marche (négatif pendant le compte à rebours) ;
 * `t0` = horodatage du dernier démarrage (null = à l'arrêt).
 */
export interface SessionClock {
  acc: number;
  t0: number | null;
}

export const stoppedClock = (): SessionClock => ({ acc: 0, t0: null });

/** Démarre avec un compte à rebours de `leadInMs` avant le premier souffle. */
export function clockStart(leadInMs: number, now: number): SessionClock {
  return { acc: -leadInMs, t0: now };
}

/** Temps actif écoulé (ms) à l'instant `now`. */
export function clockElapsed(c: SessionClock, now: number): number {
  return c.acc + (c.t0 !== null ? now - c.t0 : 0);
}

export function clockPause(c: SessionClock, now: number): SessionClock {
  return c.t0 === null ? c : { acc: clockElapsed(c, now), t0: null };
}

export function clockResume(c: SessionClock, now: number): SessionClock {
  return c.t0 !== null ? c : { acc: c.acc, t0: now };
}
