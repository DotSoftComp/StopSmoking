import { CATALOG } from "@/data";
import { createCollection, emptyJournal, newProfile, refresh } from "@/engine";
import type { EggOffer, FirstDelay, GoalMode, OnboardingInput, TimerMode } from "@/engine";
import { evaluator } from "@/store";
import { parseHHMM } from "@/ui";

export type StepId = "welcome" | "install" | "name" | "reason" | "count" | "cost" | "delay" | "goal" | "rhythm" | "egg" | "final";

export type DelayId = FirstDelay;

/** Les réponses en cours de saisie (texte brut pour les champs libres : la validation est douce). */
export interface Draft {
  name: string;
  reason: string;
  baseline: number;
  packPrice: string;
  packSize: string;
  firstDelay: DelayId | null;
  goalMode: GoalMode;
  target: number;
  planWeeks: 8 | 10 | 12;
  /** Jour d'arrêt « YYYY-MM-DD » (mode arrêt total). */
  stopDay: string;
  wake: string;
  cutoff: string;
  timerMode: TimerMode;
  /** Identifiant d'une proposition d'œuf, ou « auto ». */
  eggChoice: string | null;
  /** Graine d'installation, fixée dès le début pour que les œufs proposés ne changent plus. */
  installSalt: string;
}

export function makeDraft(installSalt: string): Draft {
  return {
  name: "",
  reason: "",
  baseline: 12,
  packPrice: "12",
  packSize: "20",
  firstDelay: null,
  goalMode: "reduction",
  target: 0,
  planWeeks: 10,
  stopDay: "",
  wake: "08:00",
  cutoff: "02:00",
  timerMode: "regular",
  eggChoice: null,
  installSalt,
  };
}

/** Nombre saisi (virgule ou point) ; null si illisible. */
export function parseNumber(s: string): number | null {
  const n = Number(s.replace(",", ".").replace(/\s/g, ""));
  return s.trim() !== "" && Number.isFinite(n) ? n : null;
}

export const DELAYS: ReadonlyArray<{ id: DelayId; label: string; note: string }> = [
  { id: "5min", label: "Dans les 5 minutes", note: "Le matin est un moment clé : on le gardera à l'œil, doucement." },
  { id: "30min", label: "Entre 5 et 30 minutes", note: "Bon à savoir, ça aide à repérer ton moment fort du matin." },
  { id: "60min", label: "Entre 30 et 60 minutes", note: "Tu as déjà un peu d'avance sur le matin." },
  { id: "long", label: "Plus d'une heure après", note: "Super, le matin n'est pas ton point sensible." },
];

/** Minutes d'éveil entre le réveil et la fin de journée (fin de journée après minuit comprise). */
export function awakeMinutes(wake: string, cutoff: string): number {
  const w = parseHHMM(wake) ?? 480;
  const c = parseHHMM(cutoff) ?? 120;
  return ((c + 1440 - w) % 1440) || 1440;
}

/** Vrai si l'heure de fin de journée est acceptée par le moteur (entre 00:00 et 11:59). */
export function cutoffValid(cutoff: string): boolean {
  const c = parseHHMM(cutoff);
  return c !== null && c >= 0 && c <= 719;
}

/** « 1 h 30 » à partir de minutes. */
export function spokenMinutes(total: number): string {
  const m = Math.round(total);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} h` : `${h} h ${String(r).padStart(2, "0")}`;
}

/** Les trois œufs proposés avec cette graine (même calcul que celui du moteur à la création du profil : mêmes résultats). */
export function previewOffers(salt: string): EggOffer[] {
  try {
    const now = Date.now();
    const profile = newProfile({ baseline: 10, installSalt: salt }, now);
    const col = createCollection({
      installSalt: salt,
      firstDay: profile.firstDay,
      cutoffMin: profile.cutoffMin,
      tz: profile.tz,
      catalogVersion: CATALOG.version,
    });
    return refresh(evaluator, profile, emptyJournal(), col, now).collection.eggOffers ?? [];
  } catch {
    return [];
  }
}

/** Convertit les réponses en entrée du store. */
export function toInput(d: Draft): OnboardingInput {
  const price = parseNumber(d.packPrice);
  const size = parseNumber(d.packSize);
  const wake = parseHHMM(d.wake) ?? 480;
  const cutoff = parseHHMM(d.cutoff) ?? 120;
  const isStop = d.goalMode === "stop";
  return {
    name: d.name.trim(),
    baseline: d.baseline,
    goalMode: d.goalMode,
    target: isStop ? 0 : Math.min(d.target, Math.max(0, d.baseline - 1)),
    planWeeks: d.planWeeks,
    stopDay: isStop ? d.stopDay : undefined,
    packPrice: price !== null && price >= 0 ? price : 12,
    packSize: size !== null && size >= 1 ? Math.round(size) : 20,
    wakeMin: wake,
    cutoffMin: cutoff,
    timerMode: d.timerMode,
    reason: d.reason.trim(),
    firstDelay: d.firstDelay,
    installSalt: d.installSalt,
  };
}
