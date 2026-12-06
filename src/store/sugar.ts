/**
 * Actions du module « Sucre » (ajouts du jour, réglages : poids, part retenue, limite personnelle).
 * Séparées de `index.ts` comme le module Sorties : ce fichier reçoit les outils internes du store et renvoie les
 * actions, que `index.ts` fusionne dans `useApp`. Les règles (repère, totaux, messages) vivent dans `src/engine/sugar.ts`.
 */
import {
  SUGAR_PRESETS_BY_ID,
  cleanSugarLabel,
  gramsError,
  randomId,
  weightError,
  isValidWeight,
  type DayKey,
  type Profile,
  type Sugar,
  type SugarEntry,
  type SugarRatio,
  type SugarSettings,
  SUGAR_RATIOS,
} from '../engine';
import type { Mutation } from '../db';

type Fail = (code: 'invalid' | 'not_found', message: string) => never;

/** Outils internes fournis par `index.ts`. */
export interface SugarDeps {
  need(): { profile: Profile; sugar: Sugar; now: number; today: DayKey };
  /** Applique un nouveau module (état + écriture), unique chemin d'écriture du module. */
  write(next: Sugar, mutation: Mutation, now: number): void;
  fail: Fail;
}

export type SugarAddInput = { presetId: string } | { grams: number; label?: string };

export interface SugarSettingsPatch {
  /** `null` efface le poids. */
  weightKg?: number | null;
  ratio?: SugarRatio;
  /** `null` efface la limite personnelle. */
  manualLimitG?: number | null;
}

export interface SugarActions {
  /** Ajoute un aliment de la liste rapide (une portion) ou un ajout libre, pour aujourd'hui. Renvoie son id. */
  addSugar(input: SugarAddInput): string;
  /** Supprime un ajout. `false` si l'ajout n'existe pas. */
  removeSugar(id: string): boolean;
  /** Met à jour les réglages (seuls les champs fournis changent). Lève `invalid` si une valeur est impossible. */
  setSugarSettings(patch: SugarSettingsPatch): void;
}

const round1 = (x: number): number => Math.round(x * 10) / 10;

export function createSugarActions(deps: SugarDeps): SugarActions {
  return {
    addSugar(input) {
      const { sugar, now, today } = deps.need();
      let entry: SugarEntry;
      if ('presetId' in input) {
        const p = SUGAR_PRESETS_BY_ID[input.presetId];
        if (!p) deps.fail('invalid', 'Cet aliment ne fait pas partie de la liste.');
        entry = { id: randomId('g'), ts: now, dayKey: today, label: p.label, grams: p.grams, presetId: p.id };
      } else {
        const err = gramsError(input.grams);
        if (err) deps.fail('invalid', err);
        entry = { id: randomId('g'), ts: now, dayKey: today, label: cleanSugarLabel(input.label) || 'Ajout libre', grams: round1(input.grams) };
      }
      deps.write({ ...sugar, entries: [...sugar.entries, entry] }, { sugar: { put: [entry] } }, now);
      return entry.id;
    },

    removeSugar(id) {
      const { sugar, now } = deps.need();
      if (!sugar.entries.some((e) => e.id === id)) return false;
      deps.write({ ...sugar, entries: sugar.entries.filter((e) => e.id !== id) }, { sugar: { del: [id] } }, now);
      return true;
    },

    setSugarSettings(patch) {
      const { sugar, now } = deps.need();
      const next: SugarSettings = { ...sugar.settings };
      if (patch.weightKg !== undefined) {
        if (patch.weightKg === null) next.weightKg = null;
        else {
          const err = weightError(patch.weightKg);
          if (err || !isValidWeight(patch.weightKg)) deps.fail('invalid', err ?? 'Poids invalide.');
          next.weightKg = round1(patch.weightKg);
        }
      }
      if (patch.ratio !== undefined) {
        if (!(SUGAR_RATIOS as readonly number[]).includes(patch.ratio)) deps.fail('invalid', 'Repère : 5 % ou 10 % des calories.');
        next.ratio = patch.ratio;
      }
      if (patch.manualLimitG !== undefined) {
        if (patch.manualLimitG === null) next.manualLimitG = null;
        else {
          const err = gramsError(patch.manualLimitG);
          if (err) deps.fail('invalid', err);
          next.manualLimitG = round1(patch.manualLimitG);
        }
      }
      deps.write({ ...sugar, settings: next }, { sugar: { settings: next } }, now);
    },
  };
}
