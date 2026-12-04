/**
 * Rendu SVG de Souffle et des créatures du Nuagédex.
 * Port TypeScript de docs/nuagedex/art/renderer.js : mêmes formes, mêmes couleurs, même ordre de dessin
 * (back de la forme, back des tenues, corps contouré, bras, inner, joues, yeux, bouche, visage, cou, objet tenu,
 * chapeau, top, extras d'humeur). Ajouts : groupes de classes pour l'animation (flottement, clignement) et
 * préfixage des identifiants pour que plusieurs instances cohabitent dans la page.
 */
import { FORMS } from "./forms";
import { OUTFITS } from "./outfits";
import { KAWAII_G_FORMS } from "./kawaii-g";
import { KAWAII_A_FORMS, KAWAII_A_OUTFITS } from "./kawaii-a";
import type { FormId } from "./forms";
import type { OutfitId } from "./outfits";

/** Toutes les créatures et tenues dessinées : base générée + collection Kawaii (voir docs/nuagedex/KAWAII-BRIEF.md). */
export const ALL_FORMS: Readonly<Record<string, Form>> = { ...FORMS, ...KAWAII_G_FORMS, ...KAWAII_A_FORMS };
export const ALL_OUTFITS: Readonly<Record<string, Outfit>> = { ...OUTFITS, ...KAWAII_A_OUTFITS };
import { MOODS } from "./types";
import type { Form, Mood, Outfit, OutfitSlot } from "./types";

export const SOUFFLE_VIEWBOX = "0 -8 200 178";
/** Rapport largeur / hauteur du dessin. */
export const SOUFFLE_ASPECT = 200 / 178;

const INK = "#1B2B4B";
const PINK = "#FF9FB5";
const BASE_TINT: readonly [string, string] = ["#FFFFFF", "#C9DAF0"];
const SHAPES =
  '<circle cx="66" cy="96" r="28"/><circle cx="100" cy="78" r="38"/><circle cx="136" cy="96" r="30"/><rect x="44" y="100" width="112" height="48" rx="24"/>';

const ARMS: Record<Mood, string> = {
  happy:
    '<ellipse cx="40" cy="126" rx="10" ry="7" transform="rotate(25 40 126)"/><ellipse cx="160" cy="126" rx="10" ry="7" transform="rotate(-25 160 126)"/>',
  cheer:
    '<ellipse cx="38" cy="96" rx="10" ry="7" transform="rotate(-60 38 96)"/><ellipse cx="162" cy="96" rx="10" ry="7" transform="rotate(60 162 96)"/>',
  calm: '<ellipse cx="44" cy="130" rx="10" ry="7" transform="rotate(10 44 130)"/><ellipse cx="156" cy="130" rx="10" ry="7" transform="rotate(-10 156 130)"/>',
  comfort:
    '<ellipse cx="42" cy="128" rx="10" ry="7" transform="rotate(35 42 128)"/><ellipse cx="158" cy="128" rx="10" ry="7" transform="rotate(-35 158 128)"/>',
  sleepy:
    '<ellipse cx="44" cy="130" rx="10" ry="7" transform="rotate(10 44 130)"/><ellipse cx="156" cy="130" rx="10" ry="7" transform="rotate(-10 156 130)"/>',
};

function eyesOpen(): string {
  return [80, 120]
    .map(
      (x) =>
        `<ellipse cx="${x}" cy="108" rx="8" ry="11" fill="${INK}"/><circle cx="${x - 2.5}" cy="103.5" r="3.2" fill="#fff"/>`,
    )
    .join("");
}
function eyesArc(up: boolean): string {
  const d = up ? "Q80 98 88 110" : "Q80 116 88 108";
  const d2 = up ? "Q120 98 128 110" : "Q120 116 128 108";
  const y = up ? 110 : 108;
  return (
    `<path d="M72 ${y} ${d}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M112 ${y} ${d2}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
  );
}
/** Humeurs aux yeux ouverts : seules à cligner. */
const OPEN_EYES: Record<Mood, boolean> = { happy: true, cheer: false, calm: false, comfort: true, sleepy: false };
const EYES: Record<Mood, string> = {
  happy: eyesOpen(),
  cheer: eyesArc(true),
  calm: eyesArc(false),
  comfort: eyesOpen(),
  sleepy: eyesArc(false),
};

const MOUTH: Record<Mood, string> = {
  happy: `<path d="M90 123 Q100 134 110 123" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
  cheer:
    '<path d="M87 121 Q100 146 113 121 Z" fill="#7A2E4A"/><path d="M93 133 Q100 140 107 133 Q100 130 93 133Z" fill="#FF8FA6"/>',
  calm: `<path d="M93 125 Q100 130 107 125" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  comfort:
    `<path d="M92 126 Q100 132 108 126" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M70 97 L88 92 M130 97 L112 92" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  sleepy: `<ellipse cx="100" cy="127" rx="5" ry="4" fill="${INK}"/>`,
};

const MOOD_EXTRA: Record<Mood, string> = {
  happy: "",
  cheer:
    '<path d="M176 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFC53D"/><path d="M22 46l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FF8A3D"/>',
  calm: '<path d="M170 60q6-8 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M18 70q6-8 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  comfort: '<path d="M176 40q8 12 0 18q-8-6 0-18z" fill="#6EC6FF"/>',
  sleepy:
    '<text x="158" y="58" font-family="Fredoka, sans-serif" font-weight="700" font-size="24" fill="#5A6C8F">z</text><text x="174" y="40" font-family="Fredoka, sans-serif" font-weight="700" font-size="16" fill="#5A6C8F">z</text>',
};

/** Libellé court de l'humeur, pour les textes accessibles. */
export const MOOD_LABELS: Record<Mood, string> = {
  happy: "content",
  cheer: "ravi",
  calm: "serein",
  comfort: "réconfortant",
  sleepy: "endormi",
};

export interface RenderOptions {
  /** Id d'une créature (FormId). Inconnu ou absent : Souffle de base. */
  form?: FormId | (string & {}) | null;
  hat?: OutfitId | (string & {}) | null;
  face?: OutfitId | (string & {}) | null;
  neck?: OutfitId | (string & {}) | null;
  held?: OutfitId | (string & {}) | null;
  /** Préfixe ajouté aux `id` et références `url(#…)` / `href="#…"` du dessin (évite les collisions entre instances). */
  idPrefix?: string;
}

const has = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

function lookup<T>(table: Readonly<Record<string, T>>, id: unknown): T | null {
  return typeof id === "string" && has(table, id) ? table[id] : null;
}

/** Vrai si l'id correspond à une créature dessinée. */
export function hasForm(id: unknown): id is FormId {
  return lookup<Form>(ALL_FORMS, id) !== null;
}
/** Vrai si l'id correspond à une tenue dessinée. */
export function hasOutfit(id: unknown): id is OutfitId {
  return lookup<Outfit>(ALL_OUTFITS, id) !== null;
}

/** Préfixe les identifiants d'un fragment SVG (id=, url(#), href="#"). */
export function prefixIds(svg: string, prefix: string): string {
  if (!prefix) return svg;
  return svg
    .replace(/\bid="([^"]+)"/g, (_m, id: string) => `id="${prefix}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_m, id: string) => `url(#${prefix}${id})`)
    .replace(/(xlink:)?href="#([^"]+)"/g, (_m, x: string | undefined, id: string) => `${x ?? ""}href="#${prefix}${id}"`);
}

/** Contenu SVG (sans balise `<svg>`) d'une créature habillée, dans le repère `viewBox="0 -8 200 178"`. */
export function renderSouffleInner(mood: Mood, opts: RenderOptions = {}): string {
  const m: Mood = (MOODS as readonly string[]).includes(mood) ? mood : "happy";
  const form: Partial<Form> = lookup<Form>(ALL_FORMS, opts.form) ?? {};
  const [fill, line] = form.tint ?? BASE_TINT;
  const cheek = form.cheek ? form.cheek : PINK;
  const scale =
    typeof form.scale === "number" && Number.isFinite(form.scale) && form.scale > 0.3 && form.scale < 1.5
      ? form.scale
      : 1;

  const slots: OutfitSlot[] = ["neck", "face", "hat", "held"];
  const worn: Partial<Record<OutfitSlot, Outfit | null>> = {};
  let outfitBack = "";
  for (const s of slots) {
    const o = lookup<Outfit>(ALL_OUTFITS, opts[s]);
    worn[s] = o;
    if (o) outfitBack += str(o.back);
  }
  const front = (s: OutfitSlot): string => str(worn[s]?.front);

  const part = str(form.part);
  const arms = ARMS[m];
  const body =
    `<g fill="${line}" stroke="${line}" stroke-width="9" stroke-linejoin="round">${SHAPES}${part}${arms}</g>` +
    `<g fill="${fill}">${SHAPES}${part}${arms}</g>`;

  const face =
    str(form.inner) +
    `<ellipse cx="64" cy="124" rx="9" ry="6" fill="${cheek}" opacity=".7"/><ellipse cx="136" cy="124" rx="9" ry="6" fill="${cheek}" opacity=".7"/>` +
    `<g class="souffle-eyes${OPEN_EYES[m] ? " souffle-eyes--open" : ""}">${EYES[m]}</g>` +
    MOUTH[m];

  const scene =
    str(form.back) +
    outfitBack +
    body +
    face +
    front("face") +
    front("neck") +
    front("held") +
    front("hat") +
    str(form.top) +
    MOOD_EXTRA[m];

  const inner =
    '<ellipse class="souffle-shadow" cx="100" cy="158" rx="52" ry="6" fill="#1B2B4B" opacity=".14"/>' +
    `<g transform="translate(100 154) scale(${scale}) translate(-100 -154)"><g class="souffle-float">${scene}</g></g>`;

  return prefixIds(inner, opts.idPrefix ?? "");
}

/** Chaîne `<svg>` complète (hors React : export, tests). */
export function renderSouffleSvg(mood: Mood, opts: RenderOptions = {}): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SOUFFLE_VIEWBOX}" role="img" aria-hidden="true">` +
    renderSouffleInner(mood, opts) +
    "</svg>"
  );
}
