/** Point d'entrée des dessins : composant Souffle, tables de formes et tenues, rendu SVG. */
import { ALL_FORMS, ALL_OUTFITS } from "./render";

export { Souffle } from "./Souffle";
export type { SouffleProps } from "./Souffle";
export { FORMS, FORM_IDS } from "./forms";
export type { FormId } from "./forms";
export { OUTFITS, OUTFIT_IDS } from "./outfits";
export type { OutfitId } from "./outfits";
export { MOODS } from "./types";
export type { Mood, OutfitSlot, Form, Outfit } from "./types";
export {
  renderSouffleInner,
  renderSouffleSvg,
  hasForm,
  hasOutfit,
  SOUFFLE_VIEWBOX,
  SOUFFLE_ASPECT,
  MOOD_LABELS,
} from "./render";
export type { RenderOptions } from "./render";

/** Ids de toutes les créatures dessinées. */
export const formIds: readonly string[] = Object.keys(ALL_FORMS);
/** Ids de toutes les tenues dessinées. */
export const outfitIds: readonly string[] = Object.keys(ALL_OUTFITS);
