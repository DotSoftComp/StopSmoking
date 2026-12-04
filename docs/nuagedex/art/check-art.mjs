// Contrôle des dessins du Nuagédex. Usage : node docs/nuagedex/art/check-art.mjs
// - charge renderer.js + tous les forms-*.js et outfits-*.js dans un contexte isolé (vm) ;
// - liste créatures/tenues du catalogue sans dessin (avertissement), dessins hors catalogue (avertissement) ;
// - vérifie le format des entrées et que chaque rendu, pour chaque humeur, est un SVG bien formé
//   (balises équilibrées, attributs entre guillemets doubles, pas de "undefined" ni de "NaN").
// Code de sortie 1 en cas d'erreur de forme ; l'absence de dessin reste un avertissement.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(join(here, "..", "catalog.json"), "utf8"));
const MOODS = ["happy", "cheer", "calm", "comfort", "sleepy"];
const SLOTS = ["hat", "face", "neck", "held"];
const FORM_KEYS = ["tint", "cheek", "back", "part", "inner", "top", "scale"];
const OUTFIT_KEYS = ["slot", "back", "front"];

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// ---- chargement ----
const ctx = vm.createContext({});
ctx.window = ctx;
const files = readdirSync(here);
const loadList = [
  "renderer.js",
  ...files.filter((f) => /^forms-.*\.js$/.test(f)).sort(),
  ...files.filter((f) => /^outfits-.*\.js$/.test(f)).sort(),
];
const loaded = [];
for (const f of loadList) {
  try {
    vm.runInContext(readFileSync(join(here, f), "utf8"), ctx, { filename: f });
    loaded.push(f);
  } catch (e) {
    err(`${f} : erreur au chargement (${e.message})`);
  }
}
const Art = ctx.NuageArt;
if (!Art) {
  console.error("NuageArt introuvable : renderer.js n'a pas chargé.");
  for (const e of errors) console.error("ERREUR " + e);
  process.exit(1);
}
const FORMS = ctx.NUAGE_FORMS || {};
const OUTFITS = ctx.NUAGE_OUTFITS || {};

// ---- validation SVG ----
function svgProblems(svg) {
  const probs = [];
  if (typeof svg !== "string") return ["pas une chaîne"];
  if (/undefined|NaN|\[object /.test(svg)) probs.push("contient undefined / NaN / [object]");
  const tagRe = /<(\/?)([A-Za-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  const stack = [];
  let last = 0, m;
  while ((m = tagRe.exec(svg))) {
    const between = svg.slice(last, m.index);
    if (/[<>]/.test(between)) probs.push(`chevron isolé près de « ${between.slice(0, 20)} »`);
    last = tagRe.lastIndex;
    const [, close, name, attrs, selfClose] = m;
    if (close) {
      if (!stack.length || stack[stack.length - 1] !== name) {
        probs.push(`balise </${name}> inattendue (ouverte : ${stack[stack.length - 1] || "aucune"})`);
        break;
      }
      stack.pop();
      continue;
    }
    const rest = attrs.replace(/\s+[A-Za-z_:][\w:.-]*="[^"]*"/g, "");
    if (rest.trim() !== "") probs.push(`attributs mal formés dans <${name}> : « ${rest.trim().slice(0, 40)} »`);
    if (!selfClose) stack.push(name);
  }
  if (/[<>]/.test(svg.slice(last))) probs.push("chevron isolé en fin de chaîne");
  if (stack.length) probs.push(`balises non fermées : ${stack.join(", ")}`);
  return probs;
}
function checkFragment(label, str) {
  for (const p of svgProblems(str)) err(`${label} : ${p}`);
}

// ---- catalogue vs dessins ----
const catForms = catalog.creatures.map((c) => c.id);
const catOutfits = catalog.outfits.map((o) => o.id);
const drawnForms = Art.formIds();
const drawnOutfits = Art.outfitIds();
const missingForms = catForms.filter((id) => !drawnForms.includes(id));
const missingOutfits = catOutfits.filter((id) => !drawnOutfits.includes(id));
const orphanForms = drawnForms.filter((id) => !catForms.includes(id));
const orphanOutfits = drawnOutfits.filter((id) => !catOutfits.includes(id));

// ---- formats ----
for (const id of drawnForms) {
  const f = FORMS[id];
  if (!f || typeof f !== "object") { err(`forme ${id} : pas un objet`); continue; }
  if (!Array.isArray(f.tint) || f.tint.length !== 2 || !f.tint.every((c) => typeof c === "string" && /^#[0-9A-Fa-f]{3,8}$/.test(c)))
    err(`forme ${id} : tint doit être [fill, line] en couleurs #hex`);
  if (f.cheek !== undefined && !/^#[0-9A-Fa-f]{3,8}$/.test(f.cheek)) err(`forme ${id} : cheek invalide`);
  if (f.scale !== undefined && !(typeof f.scale === "number" && f.scale > 0.3 && f.scale < 1.5)) err(`forme ${id} : scale invalide`);
  for (const k of Object.keys(f)) if (!FORM_KEYS.includes(k)) warn(`forme ${id} : clé inconnue « ${k} » (ignorée)`);
  for (const k of ["back", "part", "inner", "top"]) {
    if (f[k] === undefined) continue;
    if (typeof f[k] !== "string") { err(`forme ${id}.${k} : doit être une chaîne`); continue; }
    checkFragment(`forme ${id}.${k}`, f[k]);
  }
  if (typeof f.part === "string" && /\b(fill|stroke)=/.test(f.part)) err(`forme ${id}.part : formes seules, sans fill ni stroke`);
}
for (const id of drawnOutfits) {
  const o = OUTFITS[id];
  if (!o || typeof o !== "object") { err(`tenue ${id} : pas un objet`); continue; }
  if (!SLOTS.includes(o.slot)) err(`tenue ${id} : slot « ${o.slot} » invalide`);
  const cat = catalog.outfits.find((x) => x.id === id);
  if (cat && cat.slot !== o.slot) err(`tenue ${id} : slot « ${o.slot} » différent du catalogue « ${cat.slot} »`);
  for (const k of Object.keys(o)) if (!OUTFIT_KEYS.includes(k)) warn(`tenue ${id} : clé inconnue « ${k} » (ignorée)`);
  if (typeof o.front !== "string" || !o.front) err(`tenue ${id} : front obligatoire`);
  for (const k of ["back", "front"]) {
    if (o[k] === undefined) continue;
    if (typeof o[k] !== "string") { err(`tenue ${id}.${k} : doit être une chaîne`); continue; }
    checkFragment(`tenue ${id}.${k}`, o[k]);
  }
}

// ---- rendus ----
let renders = 0;
function checkRender(label, mood, opts) {
  renders++;
  let svg;
  try { svg = Art.render(mood, opts); } catch (e) { err(`${label} [${mood}] : exception (${e.message})`); return; }
  if (!svg.startsWith("<svg") || !svg.endsWith("</svg>")) err(`${label} [${mood}] : ne commence/finit pas par <svg>…</svg>`);
  for (const p of svgProblems(svg)) err(`${label} [${mood}] : ${p}`);
}
for (const mood of MOODS) {
  checkRender("rendu vide", mood, undefined);
  checkRender("forme inconnue", mood, { form: "inexistante", hat: "inexistant", face: "x", neck: "x", held: "x" });
  for (const id of drawnForms) checkRender(`forme ${id}`, mood, { form: id });
  for (const id of drawnOutfits) {
    const slot = OUTFITS[id] && OUTFITS[id].slot;
    if (SLOTS.includes(slot)) checkRender(`tenue ${id}`, mood, { form: "base", [slot]: id });
  }
}
// Pile complète : toutes les formes avec une tenue de chaque slot
const pick = (slot) => drawnOutfits.find((id) => OUTFITS[id] && OUTFITS[id].slot === slot);
const stack = { hat: pick("hat"), face: pick("face"), neck: pick("neck"), held: pick("held") };
for (const mood of MOODS) for (const id of drawnForms) checkRender(`forme ${id} habillée`, mood, { form: id, ...stack });

// ---- bilan ----
const fmt = (a) => (a.length ? a.join(", ") : "aucun");
console.log("Fichiers chargés : " + loaded.join(", "));
console.log(`Créatures : ${drawnForms.length - orphanForms.length}/${catForms.length} dessinées`);
console.log(`Tenues    : ${drawnOutfits.length - orphanOutfits.length}/${catOutfits.length} dessinées`);
if (missingForms.length) warn(`${missingForms.length} créature(s) sans dessin : ${fmt(missingForms)}`);
if (missingOutfits.length) warn(`${missingOutfits.length} tenue(s) sans dessin : ${fmt(missingOutfits)}`);
if (orphanForms.length) warn(`dessin(s) de créature sans entrée au catalogue : ${fmt(orphanForms)}`);
if (orphanOutfits.length) warn(`dessin(s) de tenue sans entrée au catalogue : ${fmt(orphanOutfits)}`);
console.log(`Rendus vérifiés : ${renders} (${MOODS.length} humeurs)`);
for (const w of warnings) console.log("AVERTISSEMENT " + w);
for (const e of errors) console.log("ERREUR " + e);
console.log(`Bilan : ${errors.length} erreur(s), ${warnings.length} avertissement(s).`);
process.exit(errors.length ? 1 : 0);
