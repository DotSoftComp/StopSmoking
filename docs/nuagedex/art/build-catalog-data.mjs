// Régénère catalog-data.js à partir de ../catalog.json.
// Usage : node docs/nuagedex/art/build-catalog-data.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(join(here, "..", "catalog.json"), "utf8"));
const out =
  "/* Fichier GÉNÉRÉ par build-catalog-data.mjs à partir de ../catalog.json. Ne pas modifier à la main. */\n" +
  "window.NUAGE_CATALOG = " + JSON.stringify(catalog, null, 1) + ";\n";
writeFileSync(join(here, "catalog-data.js"), out, "utf8");
console.log(`catalog-data.js écrit : ${catalog.creatures.length} créatures, ${catalog.outfits.length} tenues.`);
