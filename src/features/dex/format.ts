/** Mise en forme française du Nuagédex : dates, pluriels, conditions de déblocage avec la progression réelle. */
import type { Leaf, Creature, OwnedCreature, UnlockCondition } from "@/engine";

type LeafType = Leaf["type"];

import { plural } from "@/ui/plural";
export { plural };

/** Date « YYYY-MM-DD » (jour logique) vers un Date local à midi, sans passer par UTC. */
export function parseDay(dayKey: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12);
}

const short = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
const shortYear = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const weekdayShort = new Intl.DateTimeFormat("fr-FR", { weekday: "short" });
const weekdayLong = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** « 12 nov. » */
export function frDate(dayKey: string, withYear = false): string {
  return (withYear ? shortYear : short).format(parseDay(dayKey));
}
/** « jeu. » */
export function frWeekday(dayKey: string): string {
  return weekdayShort.format(parseDay(dayKey));
}
/** « jeudi 12 novembre » */
export function frDateLong(dayKey: string): string {
  return weekdayLong.format(parseDay(dayKey));
}

export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Minuscules sans accents, pour la recherche par nom. */
export function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

const UNITS: Partial<Record<LeafType, [one: string, many: string]>> = {
  days_followed_total: ["jour suivi", "jours suivis"],
  streak_followed_days: ["jour de série", "jours de série"],
  cravings_resisted_total: ["envie tenue", "envies tenues"],
  cravings_faced_total: ["envie regardée en face", "envies regardées en face"],
  evening_reviews_total: ["bilan du soir", "bilans du soir"],
  breathing_sessions_total: ["séance de respiration", "séances de respiration"],
  cigarettes_avoided_total: ["cigarette évitée", "cigarettes évitées"],
  days_under_budget_total: ["jour dans ton budget", "jours dans ton budget"],
  days_backfilled_total: ["jour remis à jour", "jours remis à jour"],
  outings_attempted_total: ["sortie tentée ou faite", "sorties tentées ou faites"],
  outings_done_total: ["sortie menée", "sorties menées"],
  collection_count: ["créature", "créatures"],
};

export interface LeafLine {
  /** « 12 / 30 jours suivis » */
  text: string;
  /** « Encore 18 jours suivis » (null si déjà fait ou sans compteur) */
  remaining: string | null;
  ratio: number;
  done: boolean;
}

/** Traduit une feuille de comptage du DSL en phrase avec la progression réelle. */
export function leafLine(leaf: Leaf): LeafLine {
  const { current, target } = leaf;
  const ratio = target > 0 ? Math.min(1, current / target) : 0;
  const done = current >= target;
  const left = Math.max(0, target - current);
  switch (leaf.type) {
    case "plan_step_reached":
      return { text: `Palier ${current} sur ${target} du plan`, remaining: done ? null : `Encore ${plural(left, "palier", "paliers")}`, ratio, done };
    case "goal_reached":
      return { text: done ? "Objectif final atteint" : "Atteindre ton objectif final", remaining: null, ratio, done };
    case "evolution_of":
      return { text: `Niveau ${current} sur ${target} de sa lignée`, remaining: null, ratio, done };
    default: {
      const u = UNITS[leaf.type] ?? ["étape", "étapes"];
      return {
        text: `${current} / ${target} ${target > 1 ? u[1] : u[0]}`,
        remaining: done ? null : `Encore ${plural(left, u[0], u[1])}`,
        ratio,
        done,
      };
    }
  }
}

/** Fenêtre d'événement saisonnier trouvée dans une condition (pour afficher les dates). */
export function findEventWindow(c: UnlockCondition): { from: string; to: string } | null {
  if (c.type === "event_window") return { from: c.from, to: c.to };
  if (c.type === "all" || c.type === "any") {
    for (const x of c.of) {
      const w = findEventWindow(x);
      if (w) return w;
    }
  }
  return null;
}

export const VIA_LABEL: Record<OwnedCreature["via"], string> = {
  starter: "Là depuis le tout début",
  egg: "Éclose",
  milestone: "Jalon atteint",
  event: "Défi saisonnier relevé",
  collection: "Offerte",
};

/** « Éclose le 12 nov. » / « Jalon atteint le 3 déc. » */
export function arrivalText(o: OwnedCreature): string {
  if (o.via === "starter") return VIA_LABEL.starter;
  return `${VIA_LABEL[o.via]} le ${frDate(o.unlockedOn, true)}`;
}

/** Texte « comment l'obtenir » d'une créature non possédée, hors progression chiffrée. */
export function acquisitionText(cr: Creature): string {
  const a = cr.acquisition;
  if (a.mode === "starter") return "Elle est là depuis le début.";
  if (a.mode === "egg") return a.tier === "iridescent" ? "Elle sort d'un œuf irisé, couvé avec ta chaleur." : "Elle sort d'un œuf tacheté, couvé avec ta chaleur.";
  return "Elle se réveille quand tu atteins un jalon.";
}

export const SLOT_LABEL = { hat: "Tête", face: "Visage", neck: "Cou et dos", held: "Objet tenu" } as const;
export const SLOT_ORDER = ["hat", "face", "neck", "held"] as const;
export type Slot = (typeof SLOT_ORDER)[number];

export const MOOD_NAMES = { happy: "Content", cheer: "Ravi", calm: "Serein", comfort: "Câlin", sleepy: "Endormi" } as const;

/** Indice sans le nom du parent (« (après Rosée) ») : une créature cachée ne doit pas en trahir une autre. */
export function cleanHint(hint: string | null): string | null {
  return hint ? hint.replace(/\s*\(après [^)]*\)\s*$/, "") : hint;
}
