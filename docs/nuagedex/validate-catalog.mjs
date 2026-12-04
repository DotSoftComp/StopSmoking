#!/usr/bin/env node
// Validation de catalog.json (Nuagédex). Aucune dépendance. Usage : node docs/nuagedex/validate-catalog.mjs [chemin]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || join(here, "catalog.json");
const errors = [];
const err = (m) => errors.push(m);

const HEX = /^#[0-9A-Fa-f]{6}$/;
const RARITIES = ["commun", "rare", "epique", "legendaire"];
const EXPRESSIONS = ["happy", "cheer", "calm", "comfort", "sleepy"];
const SLOTS = ["hat", "face", "neck", "held"];
const REQUIRED_TYPES = ["Air", "Brume", "Vent", "Câlin", "Pluie", "Plante", "Nuit", "Éclair", "Soleil", "Arc-en-ciel"];
const COUNTER = ["streak_followed_days", "days_followed_total", "cravings_resisted_total", "evening_reviews_total", "breathing_sessions_total", "cigarettes_avoided_total", "days_under_budget_total"];
const COND = {
  plan_step_reached: ["n"], streak_followed_days: ["n"], days_followed_total: ["n"], cravings_resisted_total: ["n"],
  evening_reviews_total: ["n"], breathing_sessions_total: ["n"], cigarettes_avoided_total: ["n"], days_under_budget_total: ["n"],
  goal_reached: [], event_window: ["id", "from", "to", "challenge"], collection_count: ["n"], evolution_of: ["creature", "level"]
};
const EXISTING = ["base", "cat", "bunny", "bear", "drop", "leaf", "night", "spark", "sun", "aurora"];
const isStr = (x) => typeof x === "string" && x.trim().length > 0;
const isPosInt = (x) => Number.isInteger(x) && x > 0;
const mmdd = (s) => typeof s === "string" && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);

let data;
try { data = JSON.parse(readFileSync(file, "utf8")); } catch (e) { console.error("Lecture impossible : " + e.message); process.exit(1); }

const typeLabels = new Set();
if (!Array.isArray(data.types) || !data.types.length) err("types : section manquante");
else for (const t of data.types) {
  if (!isStr(t.label)) err("types : libellé manquant");
  if (!HEX.test(t.color || "")) err(`types ${t.label} : couleur invalide`);
  if (typeLabels.has(t.label)) err(`types : libellé en double ${t.label}`);
  typeLabels.add(t.label);
}
for (const t of REQUIRED_TYPES) if (!typeLabels.has(t)) err(`types : « ${t} » manquant`);

const creatures = Array.isArray(data.creatures) ? data.creatures : [];
if (!creatures.length) err("creatures : tableau manquant ou vide");
if (creatures.length < 40) err(`creatures : ${creatures.length} entrées, 40 minimum`);
const ids = new Map();
for (const c of creatures) { if (ids.has(c.id)) err(`id en double : ${c.id}`); ids.set(c.id, c); }
for (const e of EXISTING) if (!ids.has(e)) err(`créature du prototype absente : ${e}`);

// vérifie une condition ; ctx = { kind, owner } pour les messages
function checkCond(c, where, owner, inChallenge) {
  if (!c || typeof c !== "object" || !COND[c.type]) { err(`${where} : type de condition inconnu (${c && c.type})`); return; }
  const allowed = ["type", ...COND[c.type]];
  for (const k of Object.keys(c)) if (!allowed.includes(k)) err(`${where} : paramètre inattendu « ${k} » pour ${c.type}`);
  for (const k of COND[c.type]) if (c[k] === undefined) err(`${where} : paramètre « ${k} » manquant pour ${c.type}`);
  if (c.n !== undefined && !isPosInt(c.n)) err(`${where} : n doit être un entier positif`);
  if (inChallenge && !COUNTER.includes(c.type)) err(`${where} : un challenge ne peut utiliser que des compteurs (${c.type})`);
  if (c.type === "event_window") {
    if (!isStr(c.id)) err(`${where} : event_window.id manquant`);
    if (!mmdd(c.from) || !mmdd(c.to)) err(`${where} : from/to doivent être au format MM-JJ`);
    checkCond(c.challenge, where + ".challenge", owner, true);
  }
  if (c.type === "evolution_of") {
    if (!ids.has(c.creature)) err(`${where} : evolution_of vers une créature inconnue (${c.creature})`);
    else if (owner && owner.kind === "creature") {
      if (c.creature !== owner.item.evolvesFrom) err(`${where} : evolution_of.creature (${c.creature}) doit être evolvesFrom (${owner.item.evolvesFrom})`);
      if (c.level !== owner.item.stage) err(`${where} : evolution_of.level (${c.level}) doit être le stage (${owner.item.stage})`);
    }
    if (!Number.isInteger(c.level) || c.level < 2 || c.level > 3) err(`${where} : evolution_of.level doit valoir 2 ou 3`);
  }
}
function checkUnlock(u, where, owner) {
  if (!u || typeof u !== "object") { err(`${where} : unlock manquant`); return []; }
  const keys = Object.keys(u);
  if (keys.length !== 1 || !["all", "any"].includes(keys[0])) { err(`${where} : unlock doit être { "all": [...] } ou { "any": [...] }`); return []; }
  const list = u[keys[0]];
  if (!Array.isArray(list) || !list.length) { err(`${where} : liste de conditions vide`); return []; }
  list.forEach((c, i) => checkCond(c, `${where}.${keys[0]}[${i}]`, owner, false));
  return list;
}
function checkPalette(p, where, min, max) {
  const vals = Array.isArray(p) ? p : p && typeof p === "object" ? Object.values(p) : null;
  if (!vals) { err(`${where} : palette manquante`); return; }
  if (vals.length < min || vals.length > max) err(`${where} : palette de ${vals.length} couleurs (attendu ${min} à ${max})`);
  for (const h of vals) if (!HEX.test(h)) err(`${where} : couleur invalide ${h}`);
}

const nums = new Set();
creatures.forEach((c, i) => {
  const w = `créature ${c.id || "#" + i}`;
  for (const k of ["id", "num", "name", "family", "type", "rarity", "flavor", "lore", "habitat"]) if (!isStr(c[k])) err(`${w} : champ « ${k} » manquant`);
  if (isStr(c.id) && !/^[a-z0-9-]+$/.test(c.id)) err(`${w} : id non ascii/slug`);
  if (![1, 2, 3].includes(c.stage)) err(`${w} : stage doit valoir 1, 2 ou 3`);
  if (c.evolvesFrom === undefined) err(`${w} : evolvesFrom manquant (id ou null)`);
  if (!typeLabels.has(c.type)) err(`${w} : type inconnu (${c.type})`);
  if (!RARITIES.includes(c.rarity)) err(`${w} : rareté invalide (${c.rarity})`);
  if (!/^\d{3}$/.test(c.num || "")) err(`${w} : num doit avoir 3 chiffres`);
  if (nums.has(c.num)) err(`${w} : num en double ${c.num}`);
  nums.add(c.num);
  if (Number(c.num) !== i + 1) err(`${w} : num ${c.num} attendu ${String(i + 1).padStart(3, "0")} (séquence)`);
  if (isStr(c.flavor) && /\n/.test(c.flavor)) err(`${w} : flavor sur plusieurs lignes`);
  if (isStr(c.lore)) { const n = (c.lore.match(/[.!?…](\s|$)/g) || []).length; if (n < 2 || n > 3) err(`${w} : lore de ${n} phrases (attendu 2 à 3)`); }
  if (c.evolvesFrom !== null && c.evolvesFrom !== undefined) {
    const p = ids.get(c.evolvesFrom);
    if (!p) err(`${w} : evolvesFrom inconnu (${c.evolvesFrom})`);
    else {
      if (p.stage !== c.stage - 1) err(`${w} : le parent ${p.id} est au stage ${p.stage}, attendu ${c.stage - 1}`);
      if (p.family !== c.family) err(`${w} : famille différente du parent`);
      if (p.id === c.id) err(`${w} : evolvesFrom pointe sur lui-même`);
    }
  } else if (c.stage !== 1) err(`${w} : stage ${c.stage} sans parent`);
  if (!Array.isArray(c.tags) || !c.tags.length || c.tags.some((t) => !isStr(t))) err(`${w} : tags manquants`);
  const list = checkUnlock(c.unlock, `${w}.unlock`, { kind: "creature", item: c });
  if (c.rarity === "legendaire" && list.some((x) => x.type === "plan_step_reached" && x.n < 5)) err(`${w} : légendaire trop facile`);
  // visuel
  const v = c.visual;
  if (!v || typeof v !== "object") err(`${w} : visual manquant`);
  else {
    checkPalette(v.palette, `${w}.visual`, 2, 4);
    if (!v.palette || !HEX.test(v.palette.fill || "") || !HEX.test(v.palette.line || "")) err(`${w}.visual : palette.fill et palette.line obligatoires`);
    if (!Array.isArray(v.appendages) || !v.appendages.length) err(`${w}.visual : appendages manquants`);
    if (!isStr(v.signature)) err(`${w}.visual : signature manquante`);
    if (!EXPRESSIONS.includes(v.expression)) err(`${w}.visual : expression invalide (${v.expression})`);
  }
  // événements
  if ((c.tags || []).includes("événement")) {
    const evts = (c.unlock.any || []).filter((x) => x.type === "event_window");
    const catchup = (c.unlock.any || []).filter((x) => x.type !== "event_window");
    if (!c.unlock.any || evts.length !== 1 || !catchup.length) err(`${w} : une créature d'événement doit avoir { any: [event_window, condition de rattrapage] }`);
  }
});

// cohérence des familles : un seul niveau 1 racine, chaîne continue
const fams = new Map();
for (const c of creatures) { if (!fams.has(c.family)) fams.set(c.family, []); fams.get(c.family).push(c); }
const famSizes = { 1: 0, 2: 0, 3: 0 };
for (const [f, list] of fams) {
  const stages = list.map((c) => c.stage).sort();
  if (stages.join() !== [...Array(list.length).keys()].map((x) => x + 1).join()) err(`famille ${f} : niveaux non consécutifs (${stages})`);
  if (list.length > 3) err(`famille ${f} : plus de 3 niveaux`);
  famSizes[list.length] = (famSizes[list.length] || 0) + 1;
}
if ((famSizes[3] || 0) < 10) err(`seulement ${famSizes[3]} familles à 3 niveaux (10 minimum)`);
if (!(famSizes[1] > 0)) err("aucune créature sans évolution");

// cycles
for (const c of creatures) { let x = c, n = 0; while (x && x.evolvesFrom && n++ < 5) x = ids.get(x.evolvesFrom); if (n >= 5) err(`cycle d'évolution autour de ${c.id}`); }

// événements : exactement les 4 attendus
const eventIds = new Set();
for (const c of creatures) for (const x of c.unlock.any || []) if (x.type === "event_window") eventIds.add(x.id);
for (const e of ["mois-sans-tabac", "nouvel-an", "printemps", "ete"]) if (!eventIds.has(e)) err(`événement manquant : ${e}`);

// tenues
const outfits = Array.isArray(data.outfits) ? data.outfits : [];
if (outfits.length < 30) err(`outfits : ${outfits.length} tenues, 30 minimum`);
const oids = new Set();
const slotCount = {};
for (const o of outfits) {
  const w = `tenue ${o.id}`;
  if (!isStr(o.id) || !/^[a-z0-9-]+$/.test(o.id)) err(`${w} : id invalide`);
  if (oids.has(o.id)) err(`${w} : id en double`);
  oids.add(o.id);
  if (!isStr(o.name)) err(`${w} : nom manquant`);
  if (!SLOTS.includes(o.slot)) err(`${w} : slot invalide (${o.slot})`);
  slotCount[o.slot] = (slotCount[o.slot] || 0) + 1;
  if (!RARITIES.includes(o.rarity)) err(`${w} : rareté invalide`);
  checkUnlock(o.unlock, `${w}.unlock`, { kind: "outfit", item: o });
  if (!o.visual || !isStr(o.visual.description)) err(`${w} : visual.description manquante`);
  else checkPalette(o.visual.palette, `${w}.visual`, 1, 4);
}
for (const s of SLOTS) if (!slotCount[s]) err(`aucune tenue pour le slot ${s}`);

// rapport
const rc = Object.fromEntries(RARITIES.map((r) => [r, creatures.filter((c) => c.rarity === r).length]));
console.log(`Nuagédex : ${creatures.length} créatures, ${fams.size} familles (${famSizes[3] || 0} à 3 niveaux, ${famSizes[2] || 0} à 2, ${famSizes[1] || 0} sans évolution), ${outfits.length} tenues`);
console.log("Raretés :");
const target = { commun: 40, rare: 30, epique: 20, legendaire: 10 };
for (const r of RARITIES) console.log(`  ${r.padEnd(11)} ${String(rc[r]).padStart(3)}  ${((rc[r] / creatures.length) * 100).toFixed(1).padStart(5)} %  (cible ~${target[r]} %)`);
console.log("Tenues par slot : " + SLOTS.map((s) => `${s} ${slotCount[s] || 0}`).join(", "));
const byType = {}; for (const c of creatures) byType[c.type] = (byType[c.type] || 0) + 1;
console.log("Types : " + Object.entries(byType).map(([t, n]) => `${t} ${n}`).join(", "));
for (const r of RARITIES) { const share = rc[r] / creatures.length; if (Math.abs(share - target[r] / 100) > 0.06) err(`répartition : ${r} à ${(share * 100).toFixed(1)} %, trop loin de ${target[r]} %`); }

if (errors.length) { console.error(`\n${errors.length} erreur(s) :`); for (const e of errors) console.error("  - " + e); process.exit(1); }
console.log("\nOK : catalog.json est valide.");
