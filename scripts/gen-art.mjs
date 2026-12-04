// Convertit mécaniquement les dessins de docs/nuagedex/art/*.js en modules TypeScript (src/art/forms.ts, outfits.ts).
// Les fichiers d'origine sont exécutés tels quels dans un bac à sable avec un faux `window`, puis la table obtenue est
// sérialisée : aucun dessin n'est retapé à la main. Usage : npm run gen:art
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const artDir = join(root, "docs", "nuagedex", "art");
const outDir = join(root, "src", "art");
mkdirSync(outDir, { recursive: true });

const sandbox = { window: {}, Math, Object, Array, Number, String, JSON, isFinite };
vm.createContext(sandbox);
const run = (file) => vm.runInContext(readFileSync(join(artDir, file), "utf8"), sandbox, { filename: file });

for (const f of ["forms-legacy.js", "forms-a.js", "forms-b.js", "outfits-legacy.js", "outfits-extra.js"]) run(f);
const FORMS = sandbox.window.NUAGE_FORMS;
const OUTFITS = sandbox.window.NUAGE_OUTFITS;

const FORM_KEYS = ["tint", "cheek", "scale", "back", "part", "inner", "top"];
const OUTFIT_KEYS = ["slot", "back", "front"];
const SLOTS = new Set(["hat", "face", "neck", "held"]);

function check(table, keys, kind) {
  for (const [id, v] of Object.entries(table)) {
    for (const k of Object.keys(v)) if (!keys.includes(k)) throw new Error(`${kind} ${id} : propriété inconnue « ${k} »`);
    if (kind === "forme" && !(Array.isArray(v.tint) && v.tint.length === 2)) throw new Error(`forme ${id} : tint invalide`);
    if (kind === "tenue" && !SLOTS.has(v.slot)) throw new Error(`tenue ${id} : slot invalide`);
  }
}
check(FORMS, FORM_KEYS, "forme");
check(OUTFITS, OUTFIT_KEYS, "tenue");

const q = (s) => JSON.stringify(s);
function entry(id, obj, keys) {
  const lines = keys.filter((k) => obj[k] !== undefined && obj[k] !== "").map((k) => `    ${k}: ${q(obj[k])},`);
  return `  ${q(id)}: {\n${lines.join("\n")}\n  },`;
}

const header = (what) =>
  `// FICHIER GÉNÉRÉ par scripts/gen-art.mjs à partir de docs/nuagedex/art/*.js (${what}). Ne pas modifier à la main :\n` +
  `// relancer \`npm run gen:art\`. Les dessins sont les originaux, exécutés puis sérialisés tels quels.\n`;

const formIds = Object.keys(FORMS);
const outfitIds = Object.keys(OUTFITS);

writeFileSync(
  join(outDir, "forms.ts"),
  header("créatures") +
    `import type { Form } from "./types";\n\n` +
    `/** Ids de toutes les créatures dessinées (identiques aux \`id\` de catalog.json). */\n` +
    `export const FORM_IDS = [${formIds.map(q).join(", ")}] as const;\n` +
    `export type FormId = (typeof FORM_IDS)[number];\n\n` +
    `/** Table id → dessin d'une créature (format de docs/nuagedex/art/CONTRACT.md). */\n` +
    `export const FORMS: Readonly<Record<FormId, Form>> = {\n${formIds.map((id) => entry(id, FORMS[id], FORM_KEYS)).join("\n")}\n};\n`,
);

writeFileSync(
  join(outDir, "outfits.ts"),
  header("tenues") +
    `import type { Outfit } from "./types";\n\n` +
    `/** Ids de toutes les tenues dessinées (identiques aux \`id\` de catalog.json). */\n` +
    `export const OUTFIT_IDS = [${outfitIds.map(q).join(", ")}] as const;\n` +
    `export type OutfitId = (typeof OUTFIT_IDS)[number];\n\n` +
    `/** Table id → dessin d'une tenue (emplacement hat | face | neck | held, calques back et front). */\n` +
    `export const OUTFITS: Readonly<Record<OutfitId, Outfit>> = {\n${outfitIds.map((id) => entry(id, OUTFITS[id], OUTFIT_KEYS)).join("\n")}\n};\n`,
);

console.log(`src/art : ${formIds.length} créatures, ${outfitIds.length} tenues.`);
