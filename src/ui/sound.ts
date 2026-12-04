/**
 * Petits sons synthétisés (WebAudio, aucun fichier). DÉSACTIVÉS par défaut : `setSoundEnabled(true)` pour activer.
 * Ne lève jamais d'erreur si l'audio est indisponible.
 */

const KEY = "nuageou:sound";
let enabled = false;
let loaded = false;
let ctx: AudioContext | null = null;

function load(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    enabled = window.localStorage.getItem(KEY) === "on";
  } catch {
    /* ignoré */
  }
}

export function setSoundEnabled(on: boolean): void {
  load();
  enabled = on;
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* ignoré */
  }
}

export function isSoundEnabled(): boolean {
  load();
  return enabled;
}

export type SoundName = "tap" | "pop" | "success" | "chime";

const NOTES: Record<SoundName, Array<[freq: number, at: number, len: number]>> = {
  tap: [[520, 0, 0.06]],
  pop: [[420, 0, 0.05], [640, 0.04, 0.08]],
  success: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.22]],
  chime: [[880, 0, 0.35], [1175, 0.12, 0.5]],
};

/** Joue un son (silencieux si le son est coupé, ce qui est le cas par défaut). */
export function playSound(name: SoundName): void {
  load();
  if (!enabled || typeof window === "undefined") return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime;
    for (const [freq, at, len] of NOTES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t0 + at);
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + len + 0.02);
    }
  } catch {
    /* ignoré */
  }
}
