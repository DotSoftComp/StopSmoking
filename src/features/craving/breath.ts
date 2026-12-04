/**
 * Cohérence cardiaque côté écran : la machine à phases vit dans `src/engine/breath.ts` (pure, testée) ;
 * ici, seulement les durées de séance et les formats d'affichage.
 */
export {
  BREATH_MAX_SEC,
  BREATH_PRESETS,
  DEFAULT_PATTERN,
  breathFrame,
  breathsPerMinute,
  completedCycles,
  cycleSeconds,
  normalizePattern,
  patternLabel,
  patternSentence,
  phaseText,
  presetIdOf,
  samePattern,
  toStoredPattern,
} from "@/engine";
export type { BreathFrame, BreathPhase, FullPattern, PatternPreset } from "@/engine";

export const DURATIONS_MIN: readonly number[] = [3, 5, 10];

/** 125 → « 2:05 ». */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 125 → « 2 min 05 s » (pour les phrases). */
export function spokenDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  // Espaces insécables : « 3 min 05 s » ne se coupe jamais en fin de ligne.
  if (m === 0) return `${r} s`;
  return r === 0 ? `${m} min` : `${m} min ${String(r).padStart(2, "0")} s`;
}
