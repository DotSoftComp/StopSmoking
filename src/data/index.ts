/**
 * Catalogue du Nuagédex typé. Les données vivent dans catalog.json (conforme à UNLOCK-DSL.md) ;
 * ajouter une créature, une tenue ou une quête ne demande aucun code.
 */
import raw from './catalog.json';
import type { Catalog, Creature, Outfit, Quest, Rarity, TypeInfo } from '../engine/types';

export type {
  Catalog,
  Creature,
  Outfit,
  Quest,
  Rarity,
  TypeInfo,
  UnlockCondition,
  Acquisition,
  CreatureId,
  OutfitId,
  OutfitSlot,
  CreatureType,
} from '../engine/types';

/** Le catalogue complet. */
export const CATALOG = raw as unknown as Catalog;

/** Créatures indexées par identifiant (= clé de dessin de src/art). */
export const CREATURES_BY_ID: Readonly<Record<string, Creature>> = Object.fromEntries(CATALOG.creatures.map((c) => [c.id, c]));

/** Tenues indexées par identifiant. */
export const OUTFITS_BY_ID: Readonly<Record<string, Outfit>> = Object.fromEntries(CATALOG.outfits.map((o) => [o.id, o]));

/** Quêtes indexées par identifiant. */
export const QUESTS_BY_ID: Readonly<Record<string, Quest>> = Object.fromEntries(CATALOG.quests.map((q) => [q.id, q]));

/** Types de créature indexés par libellé (« Air », « Câlin »…). */
export const TYPES_BY_LABEL: Readonly<Record<string, TypeInfo>> = Object.fromEntries(CATALOG.types.map((t) => [t.label, t]));

/** Libellés et couleurs des raretés. */
export const RARITY_INFO: Readonly<Record<Rarity, { label: string; color: string }>> = Object.fromEntries(
  CATALOG.rarities.map((r) => [r.id, { label: r.label, color: r.color }]),
) as Record<Rarity, { label: string; color: string }>;

/** Les membres d'une lignée (même `family`), triés par niveau. */
export function lineageOf(creatureId: string): Creature[] {
  const base = CREATURES_BY_ID[creatureId];
  if (!base) return [];
  return CATALOG.creatures.filter((c) => c.family === base.family).sort((a, b) => a.stage - b.stage);
}
