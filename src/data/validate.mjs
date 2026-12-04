#!/usr/bin/env node
// Validateur du catalogue Nuagédex (src/data/catalog.json), sans dépendance.
// Usage : npm run validate:catalog   ou   node src/data/validate.mjs [chemin]
// Règles : docs/nuagedex/UNLOCK-DSL.md et SYSTEM.md §9.4 (identifiants, numéros, cycles, bornes, œufs).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RARITIES = ['commun', 'rare', 'epique', 'legendaire'];
const SLOTS = ['hat', 'face', 'neck', 'held'];
const REVEALS = ['silhouette', 'progress', 'secret'];
const EXPRESSIONS = ['happy', 'cheer', 'calm', 'comfort', 'sleepy'];
const COUNTERS = [
  'streak_followed_days', 'days_followed_total', 'cravings_resisted_total', 'cravings_faced_total', 'evening_reviews_total',
  'breathing_sessions_total', 'cigarettes_avoided_total', 'days_under_budget_total', 'days_backfilled_total',
  'outings_attempted_total', 'outings_done_total',
];
const KEYS = {
  plan_step_reached: ['n'], goal_reached: [], collection_count: ['n', 'rarity', 'creatureType'],
  evolution_of: ['creatureId', 'level'], event_window: ['from', 'to', 'challenge', 'catchUp'], all: ['of'], any: ['of'],
  ...Object.fromEntries(COUNTERS.map((c) => [c, ['n']])),
};
const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const isStr = (x) => typeof x === 'string' && x.trim().length > 0;
const isDay = (s) => {
  const m = typeof s === 'string' && KEY_RE.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};

/**
 * Valide un catalogue. Renvoie la liste des erreurs (vide = valide) et un petit rapport.
 * @param {any} data
 * @returns {{ errors: string[], report: string[] }}
 */
export function validateCatalog(data) {
  const errors = [];
  const err = (m) => errors.push(m);
  const report = [];
  if (!data || typeof data !== 'object') return { errors: ['catalogue illisible'], report };
  if (!isStr(data.version)) err('version manquante');
  const typeLabels = new Set((data.types ?? []).map((t) => t.label));
  if (typeLabels.size === 0) err('types : section manquante');
  const creatures = Array.isArray(data.creatures) ? data.creatures : [];
  const outfits = Array.isArray(data.outfits) ? data.outfits : [];
  const quests = Array.isArray(data.quests) ? data.quests : [];
  const ids = new Map();
  const nums = new Set();
  for (const c of creatures) {
    if (ids.has(c.id)) err(`id dupliqué : ${c.id}`);
    ids.set(c.id, c);
  }

  // Conditions
  function checkCond(c, where, depth, ctx) {
    if (!c || typeof c !== 'object' || !KEYS[c.type]) return err(`${where} : type de condition inconnu (${c && c.type})`);
    for (const k of Object.keys(c)) if (k !== 'type' && !KEYS[c.type].includes(k)) err(`${where} : paramètre inattendu « ${k} » pour ${c.type}`);
    if (KEYS[c.type].includes('n') && c.type !== 'collection_count' && c.type !== 'plan_step_reached') {
      if (!Number.isInteger(c.n) || c.n < 1) err(`${where} : n doit être un entier >= 1 (${c.n})`);
    }
    if (c.type === 'plan_step_reached' && !(Number.isInteger(c.n) && c.n >= 1 && c.n <= 8)) err(`${where} : plan_step_reached.n hors 1..8`);
    if (c.type === 'collection_count') {
      if (!Number.isInteger(c.n) || c.n < 1) err(`${where} : collection_count.n invalide`);
      if (c.rarity && !RARITIES.includes(c.rarity)) err(`${where} : rareté inconnue ${c.rarity}`);
      if (c.creatureType && !typeLabels.has(c.creatureType)) err(`${where} : type inconnu ${c.creatureType}`);
      const reachable = creatures.filter((x) => (!c.rarity || x.rarity === c.rarity) && (!c.creatureType || x.type === c.creatureType) && x.id !== ctx.selfId).length;
      if (c.n > reachable) err(`${where} : collection_count ${c.n} inatteignable (${reachable} créatures)`);
    }
    if (c.type === 'evolution_of') {
      if (![2, 3].includes(c.level)) err(`${where} : evolution_of.level doit valoir 2 ou 3`);
      if (!ids.has(c.creatureId)) err(`${where} : evolution_of vers une créature inconnue (${c.creatureId})`);
      else if (ctx.selfId && ids.get(c.creatureId).family === ids.get(ctx.selfId)?.family && ids.get(ctx.selfId).stage <= c.level) {
        err(`${where} : cycle d'évolution (la créature dépend de sa propre lignée)`);
      }
    }
    if (c.type === 'all' || c.type === 'any') {
      if (depth > 3) err(`${where} : profondeur all/any supérieure à 3`);
      if (!Array.isArray(c.of) || c.of.length < 2 || c.of.length > 6) err(`${where} : « of » doit contenir 2 à 6 éléments`);
      else c.of.forEach((x, i) => checkCond(x, `${where}.of[${i}]`, depth + 1, ctx));
    }
    if (c.type === 'event_window') {
      if (!isDay(c.from) || !isDay(c.to) || c.from > c.to) err(`${where} : from/to doivent être des jours valides (from <= to)`);
      if (!c.challenge) err(`${where} : event_window sans challenge`);
      else checkCond(c.challenge, `${where}.challenge`, depth + 1, ctx);
      if (c.catchUp) checkCond(c.catchUp, `${where}.catchUp`, depth + 1, ctx);
      for (const part of [c.challenge, c.catchUp]) {
        if (part && !COUNTERS.includes(part.type) && part.type !== 'all') err(`${where} : un défi d'événement ne porte que sur des comptages`);
      }
    }
  }
  // Anti-triche (SYSTEM.md §2.5) : un comptage sensible au chiffre est toujours doublé d'un plancher de jours suivis.
  function checkFloor(c, where, guarded) {
    if (!c || typeof c !== 'object') return;
    if (['cigarettes_avoided_total', 'days_under_budget_total'].includes(c.type) && !guarded) {
      err(`${where} : ${c.type} doit être dans un « all » avec days_followed_total (plancher de temps)`);
    }
    if (c.type === 'all' && Array.isArray(c.of)) {
      const g = guarded || c.of.some((x) => x.type === 'days_followed_total');
      c.of.forEach((x) => checkFloor(x, where, g));
    } else if (c.type === 'any' && Array.isArray(c.of)) c.of.forEach((x) => checkFloor(x, where, guarded));
    else if (c.type === 'event_window') [c.challenge, c.catchUp].forEach((x) => checkFloor(x, where, guarded));
  }
  function checkAcq(a, where, owner) {
    if (!a || !['starter', 'egg', 'milestone'].includes(a.mode)) return err(`${where} : acquisition.mode invalide`);
    if (a.mode === 'egg') {
      if (!['speckled', 'iridescent'].includes(a.tier)) err(`${where} : tier d'œuf invalide`);
      if (owner.kind === 'creature') {
        if (['epique', 'legendaire'].includes(owner.item.rarity)) err(`${where} : une créature d'œuf ne peut pas être ${owner.item.rarity}`);
        if (owner.item.stage !== 1) err(`${where} : une évolution ne sort pas d'un œuf`);
        if (owner.item.event) err(`${where} : une créature d'événement ne sort pas d'un œuf`);
      }
      if (a.eligibleWhen) checkCond(a.eligibleWhen, `${where}.eligibleWhen`, 1, { selfId: owner.item.id });
    }
    if (a.mode === 'milestone') checkFloor(a.unlockWhen, where, false);
    if (a.mode === 'milestone') checkCond(a.unlockWhen, `${where}.unlockWhen`, 1, { selfId: owner.kind === 'creature' ? owner.item.id : undefined });
  }

  // Créatures
  creatures.forEach((c, i) => {
    const w = `créature ${c.id ?? '#' + i}`;
    for (const k of ['id', 'num', 'name', 'family', 'type', 'rarity', 'flavor', 'lore', 'habitat']) if (!isStr(c[k])) err(`${w} : champ « ${k} » manquant`);
    if (isStr(c.id) && !/^[a-z0-9-]+$/.test(c.id)) err(`${w} : id non slug`);
    if (!/^\d{3}$/.test(c.num ?? '')) err(`${w} : num sur 3 chiffres attendu`);
    if (nums.has(c.num)) err(`${w} : numéro dupliqué ${c.num}`);
    nums.add(c.num);
    if (!typeLabels.has(c.type)) err(`${w} : type inconnu (${c.type})`);
    if (!RARITIES.includes(c.rarity)) err(`${w} : rareté invalide`);
    if (![1, 2, 3].includes(c.stage)) err(`${w} : stage invalide`);
    if (!REVEALS.includes(c.reveal)) err(`${w} : reveal invalide`);
    if (!c.visual || !EXPRESSIONS.includes(c.visual.expression)) err(`${w} : visual.expression invalide`);
    if (c.evolvesFrom) {
      const p = ids.get(c.evolvesFrom);
      if (!p) err(`${w} : evolvesFrom inconnu (${c.evolvesFrom})`);
      else {
        if (p.stage !== c.stage - 1) err(`${w} : le parent ${p.id} doit être au stage ${c.stage - 1}`);
        if (p.family !== c.family) err(`${w} : famille différente du parent`);
      }
    } else if (c.stage !== 1) err(`${w} : stage ${c.stage} sans parent`);
    checkAcq(c.acquisition, `${w}.acquisition`, { kind: 'creature', item: c });
    if (c.event && !isStr(c.event.id)) err(`${w} : event.id manquant`);
    const hasWindow = JSON.stringify(c.acquisition).includes('event_window');
    if (hasWindow && !c.event) err(`${w} : condition event_window sans champ « event »`);
    if (c.rarity === 'legendaire' && c.acquisition?.mode === 'milestone' && JSON.stringify(c.acquisition).includes('"plan_step_reached"')) {
      const n = JSON.stringify(c.acquisition).match(/"plan_step_reached","n":(\d+)/);
      if (n && +n[1] < 5) err(`${w} : légendaire trop facile`);
    }
  });
  const starters = creatures.filter((c) => c.acquisition?.mode === 'starter');
  if (starters.length !== 1) err(`il faut exactement 1 créature de départ (${starters.length})`);
  const nn = [...nums].map(Number).sort((a, b) => a - b);
  nn.forEach((n, i) => { if (n !== i + 1) err(`numérotation non continue : attendu ${i + 1}, trouvé ${n}`); });

  // Cycles de lignée
  for (const c of creatures) {
    let x = c;
    let n = 0;
    while (x && x.evolvesFrom && n++ < 5) x = ids.get(x.evolvesFrom);
    if (n >= 5) err(`cycle d'évolution autour de ${c.id}`);
  }

  // Tenues
  const oids = new Set();
  for (const o of outfits) {
    const w = `tenue ${o.id}`;
    if (!isStr(o.id) || oids.has(o.id)) err(`${w} : id manquant ou dupliqué`);
    oids.add(o.id);
    if (!SLOTS.includes(o.slot)) err(`${w} : slot invalide`);
    if (!RARITIES.includes(o.rarity)) err(`${w} : rareté invalide`);
    checkAcq(o.acquisition, `${w}.acquisition`, { kind: 'outfit', item: o });
  }

  // Quêtes
  const qids = new Set();
  for (const q of quests) {
    const w = `quête ${q.id}`;
    if (!isStr(q.id) || qids.has(q.id)) err(`${w} : id manquant ou dupliqué`);
    qids.add(q.id);
    if (!['day', 'week'].includes(q.cadence)) err(`${w} : cadence invalide`);
    if (!isStr(q.title) || !isStr(q.text)) err(`${w} : titre ou texte manquant`);
    checkCond(q.when, `${w}.when`, 1, {});
    if (!q.reward || !(q.reward.heat >= 0)) err(`${w} : récompense invalide`);
    if (q.requires !== undefined && q.requires !== 'outings') err(`${w} : « requires » inconnu (${q.requires})`);
    if (q.reward?.outfitId && !oids.has(q.reward.outfitId)) err(`${w} : tenue de récompense inconnue`);
  }
  // Les quêtes d'un module (« requires ») ne sont proposées que si le module est utilisé : il faut de quoi proposer sans elles.
  const free = quests.filter((q) => !q.requires);
  if (free.filter((q) => q.cadence === 'day').length < 3) err('au moins 3 quêtes du jour sans module sont nécessaires (trois propositions)');
  if (free.filter((q) => q.cadence === 'week').length < 1) err('au moins 1 quête de la semaine sans module est nécessaire');

  // Rapport
  const rc = Object.fromEntries(RARITIES.map((r) => [r, creatures.filter((c) => c.rarity === r).length]));
  const mode = (m) => creatures.filter((c) => c.acquisition?.mode === m).length;
  report.push(`${creatures.length} créatures, ${outfits.length} tenues, ${quests.length} quêtes`);
  report.push(`Raretés : ${RARITIES.map((r) => `${r} ${rc[r]}`).join(', ')}`);
  report.push(`Acquisition : départ ${mode('starter')}, œuf ${mode('egg')}, jalon ${mode('milestone')}`);
  return { errors, report };
}

// Lancement direct en ligne de commande.
const isMain = !!process.argv[1] && /validate.mjs$/.test(process.argv[1]);
if (isMain) {
  const here = dirname(fileURLToPath(import.meta.url));
  const file = process.argv[2] || join(here, 'catalog.json');
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    console.error('Lecture impossible : ' + e.message);
    process.exit(1);
  }
  const { errors, report } = validateCatalog(data);
  for (const l of report) console.log(l);
  if (errors.length) {
    console.error(`\n${errors.length} erreur(s) :`);
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }
  console.log('\nOK : le catalogue est valide.');
}
