/**
 * Palette du ciel selon l'heure de la journée de l'utilisatrice (réveil → fin de journée).
 * Fonctions pures : on interpole entre des repères (aube, jour, crépuscule, nuit) le long de la durée éveillée.
 */

export type SkyPhase = "dawn" | "day" | "dusk" | "night";
export type Stops = readonly [string, string, string];

export const LIGHT: Record<SkyPhase, Stops> = {
  dawn: ["#9DB4F2", "#FFCFC2", "#FFEFC9"],
  day: ["#8CD3FF", "#D9F1FF", "#FFF4DA"],
  dusk: ["#7C78D6", "#B2A6FF", "#FFCBA4"],
  night: ["#141C4A", "#243079", "#4A56A6"],
};

/** En mode sombre le ciel reste un ciel de nuit, avec une nuance par moment de la journée. */
export const DARK: Record<SkyPhase, Stops> = {
  dawn: ["#232F63", "#4D4A8C", "#A5708A"],
  day: ["#15305F", "#23478A", "#3A5F9F"],
  dusk: ["#2A2457", "#4A3A8C", "#A25F76"],
  night: ["#0A1128", "#111C42", "#1B2A5C"],
};

export interface SkyConfig {
  /** Minutes depuis minuit : réveil (défaut 08:00). */
  wake: number;
  /** Minutes depuis minuit : fin de journée, éventuellement après minuit (défaut 02:00). */
  dayEnd: number;
}
export const DEFAULT_SKY_CONFIG: SkyConfig = { wake: 8 * 60, dayEnd: 2 * 60 };

/** Poids de chaque phase (somme = 1). */
export type PhaseWeights = Record<SkyPhase, number>;

const KEYS: ReadonlyArray<readonly [number, SkyPhase]> = [
  [0, "dawn"],
  [0.07, "dawn"],
  [0.17, "day"],
  [0.58, "day"],
  [0.72, "dusk"],
  [0.88, "night"],
  [1, "night"],
];
const WAKE_BLEND_MIN = 60; // la dernière heure avant le réveil glisse de la nuit vers l'aube

function pure(p: SkyPhase): PhaseWeights {
  return { dawn: 0, day: 0, dusk: 0, night: 0, [p]: 1 };
}

/** Poids des phases à `minutes` (depuis minuit) pour la journée décrite par `cfg`. */
export function phaseWeights(minutes: number, cfg: SkyConfig = DEFAULT_SKY_CONFIG): PhaseWeights {
  const wake = ((cfg.wake % 1440) + 1440) % 1440;
  const end = ((cfg.dayEnd % 1440) + 1440) % 1440;
  const span = (end - wake + 1440) % 1440 || 1440;
  const t = (((minutes - wake) % 1440) + 1440) % 1440;

  if (t >= span) {
    // Période de sommeil : nuit, puis fondu vers l'aube juste avant le réveil.
    const untilWake = 1440 - t;
    if (untilWake < WAKE_BLEND_MIN) {
      const k = 1 - untilWake / WAKE_BLEND_MIN;
      return { dawn: k, day: 0, dusk: 0, night: 1 - k };
    }
    return pure("night");
  }
  const f = t / span;
  for (let i = 1; i < KEYS.length; i++) {
    const [f1, p1] = KEYS[i];
    if (f <= f1) {
      const [f0, p0] = KEYS[i - 1];
      const k = f1 === f0 ? 1 : (f - f0) / (f1 - f0);
      const w = pure(p0);
      if (p0 === p1) return w;
      w[p0] = 1 - k;
      w[p1] = k;
      return w;
    }
  }
  return pure("night");
}

/** Phase dominante. */
export function dominantPhase(w: PhaseWeights): SkyPhase {
  let best: SkyPhase = "day";
  for (const p of ["dawn", "day", "dusk", "night"] as const) if (w[p] > w[best]) best = p;
  return best;
}

function hex(c: string): [number, number, number] {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function toHex(rgb: number[]): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

/** Mélange les palettes selon les poids. */
export function blendStops(table: Record<SkyPhase, Stops>, w: PhaseWeights): Stops {
  const out: [string, string, string] = ["", "", ""];
  for (let s = 0; s < 3; s++) {
    const acc = [0, 0, 0];
    for (const p of ["dawn", "day", "dusk", "night"] as const) {
      const rgb = hex(table[p][s]);
      for (let i = 0; i < 3; i++) acc[i] += rgb[i] * w[p];
    }
    out[s] = toHex(acc);
  }
  return out;
}

/** Luminance relative (0 sombre … 1 clair) d'une couleur #RRGGBB. */
export function luminance(color: string): number {
  const [r, g, b] = hex(color).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export interface SkyState {
  phase: SkyPhase;
  weights: PhaseWeights;
  light: Stops;
  dark: Stops;
  /** Texte clair requis sur le ciel clair (nuit profonde) ? En mode sombre, toujours clair. */
  lightText: boolean;
}

/** État complet du ciel à `minutes` depuis minuit, ou figé sur `forced`. */
export function skyAt(minutes: number, cfg: SkyConfig = DEFAULT_SKY_CONFIG, forced?: SkyPhase): SkyState {
  const weights = forced ? pure(forced) : phaseWeights(minutes, cfg);
  const light = blendStops(LIGHT, weights);
  const dark = blendStops(DARK, weights);
  return { phase: dominantPhase(weights), weights, light, dark, lightText: (luminance(light[0]) + luminance(light[1]) + luminance(light[2])) / 3 < 0.12 };
}
