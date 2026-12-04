/**
 * Collection « Kawaii » (catalogue 1.2.0) : 22 créatures (n° 049 à 070) et 8 tenues gourmandes.
 * Voir docs/nuagedex/KAWAII-BRIEF.md (liste, palettes) et docs/nuagedex/SYSTEM.md (rythme, anti-triche).
 */
import { describe, expect, it } from 'vitest';
import { CATALOG, CREATURES_BY_ID, OUTFITS_BY_ID, QUESTS_BY_ID, TYPES_BY_LABEL, lineageOf } from '../src/data';
import { validateCatalog } from '../src/data/validate.mjs';
import {
  addDays,
  describeCondition,
  diffDays,
  evalCondition,
  makeEnv,
  walkCondition,
  type Catalog,
  type DayCredit,
  type DayKey,
  type OwnedCreature,
  type UnlockCondition,
} from '../src/engine';
import { BAD_WEEKS, OFF_DAYS } from './helpers/cadence';
import { mean, simulate, type SimOptions, type SimResult } from './helpers/simulate';

type Row = [id: string, name: string, family: string, stage: number, parent: string | null, rarity: string, type: string];

/** Les 22 créatures du brief, dans l'ordre du brief (numéros 049 à 070). */
const BRIEF: Row[] = [
  ['chantilly', 'Chantilly', 'chantilly', 1, null, 'commun', 'Sucré'],
  ['macaronet', 'Macaronet', 'macaronet', 1, null, 'commun', 'Sucré'],
  ['guimauvet', 'Guimauvet', 'guimauvet', 1, null, 'commun', 'Douceur'],
  ['mochinou', 'Mochinou', 'mochinou', 1, null, 'commun', 'Douceur'],
  ['fraisette', 'Fraisette', 'fraise', 1, null, 'commun', 'Sucré'],
  ['framboisine', 'Framboisine', 'fraise', 2, 'fraisette', 'rare', 'Sucré'],
  ['fraisier', 'Fraisier', 'fraise', 3, 'framboisine', 'epique', 'Sucré'],
  ['glacette', 'Glacette', 'glace', 1, null, 'commun', 'Sucré'],
  ['triplette', 'Triplette', 'glace', 2, 'glacette', 'rare', 'Sucré'],
  ['bobanuage', 'Bobanuage', 'boba', 1, null, 'rare', 'Sucré'],
  ['donuage', 'Donuage', 'donut', 1, null, 'commun', 'Sucré'],
  ['sucrette', 'Sucrette', 'sucrette', 1, null, 'rare', 'Douceur'],
  ['pandanuage', 'Pandanuage', 'panda', 1, null, 'commun', 'Câlin'],
  ['loutrelle', 'Loutrelle', 'loutre', 1, null, 'rare', 'Océan'],
  ['renardine', 'Renardine', 'renard', 1, null, 'rare', 'Vent'],
  ['poussinet', 'Poussinet', 'poussin', 1, null, 'commun', 'Air'],
  ['herissonge', 'Hérissonge', 'herisson', 1, null, 'commun', 'Plante'],
  ['axolotlette', 'Axolotlette', 'axolotl', 1, null, 'epique', 'Océan'],
  ['alpagnuage', 'Alpagnuage', 'alpaga', 1, null, 'rare', 'Câlin'],
  ['capybarou', 'Capybarou', 'capybara', 1, null, 'rare', 'Câlin'],
  ['licornuage', 'Licornuage', 'licorne', 1, null, 'legendaire', 'Arc-en-ciel'],
  ['canardeau', 'Canardeau', 'canard', 1, null, 'commun', 'Pluie'],
];
const KAWAII_IDS = BRIEF.map((r) => r[0]);

/** Couleurs de corps [fill, line] données par le brief (Triplette n'en a pas : elle garde la vanille de Glacette). */
const BRIEF_TINTS: Record<string, [string, string]> = {
  chantilly: ['#FFF8F0', '#F2D9C9'],
  macaronet: ['#FFD3E1', '#F2A5BF'],
  guimauvet: ['#FFEAF0', '#F5BFD0'],
  mochinou: ['#FFFFFF', '#E3E8F5'],
  fraisette: ['#FFC2CC', '#F58EA3'],
  framboisine: ['#F8A8C0', '#D9708F'],
  fraisier: ['#FFF3E6', '#E8B7A0'],
  glacette: ['#FFF6E0', '#EBD6A8'],
  bobanuage: ['#F3E3D0', '#C9A98A'],
  donuage: ['#F6D7A7', '#D9A864'],
  sucrette: ['#FFD6F0', '#F0A8D8'],
  pandanuage: ['#FFFFFF', '#D5DDE8'],
  loutrelle: ['#E6D2C0', '#B58E70'],
  renardine: ['#FFD9B3', '#F0A25E'],
  poussinet: ['#FFF3B0', '#F0D060'],
  herissonge: ['#F3E6D8', '#C7A58A'],
  axolotlette: ['#FFD6E3', '#F5A3C0'],
  alpagnuage: ['#FFF3E0', '#E3C9A6'],
  capybarou: ['#E9CBA7', '#B88E61'],
  licornuage: ['#FFFFFF', '#E3D6FF'],
  canardeau: ['#FFF6B8', '#F0D463'],
};

const OUTFIT_BRIEF: Array<[id: string, name: string, slot: string, rarity: string]> = [
  ['bowpastel', 'Nœud pastel', 'hat', 'commun'],
  ['strawberryhat', 'Chapeau fraise', 'hat', 'rare'],
  ['cherries', 'Cerises', 'hat', 'commun'],
  ['candynecklace', 'Collier de bonbons', 'neck', 'commun'],
  ['macaron', 'Macaron', 'held', 'commun'],
  ['icecream', 'Cornet de glace', 'held', 'rare'],
  ['lollipop', 'Sucette', 'held', 'commun'],
  ['bubbletea', 'Bubble tea', 'held', 'rare'],
];
const OUTFIT_IDS = OUTFIT_BRIEF.map((r) => r[0]);

const leaves = (c: UnlockCondition): UnlockCondition[] => {
  const out: UnlockCondition[] = [];
  walkCondition(c, (n) => {
    if (n.type !== 'all' && n.type !== 'any') out.push(n);
  });
  return out;
};
const condOf = (id: string): UnlockCondition => {
  const a = CREATURES_BY_ID[id].acquisition;
  if (a.mode !== 'milestone') throw new Error(`${id} n'est pas un jalon`);
  return a.unlockWhen;
};
const outfitCondOf = (id: string): UnlockCondition => {
  const a = OUTFITS_BY_ID[id].acquisition;
  if (a.mode !== 'milestone') throw new Error(`${id} n'est pas un jalon`);
  return a.unlockWhen;
};

describe('collection Kawaii : le catalogue 1.2.0', () => {
  it('est valide et porte la version 1.2.0 avec les types Sucré et Douceur', () => {
    expect(validateCatalog(CATALOG).errors).toEqual([]);
    expect(CATALOG.version).toBe('1.2.0');
    expect(TYPES_BY_LABEL['Sucré']?.color).toBe('#FFB3C6');
    expect(TYPES_BY_LABEL['Douceur']?.color).toBe('#FFD3E8');
  });

  it('contient les 22 créatures du brief, numérotées de 049 à 070, aux ids uniques', () => {
    const ids = CATALOG.creatures.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(KAWAII_IDS).toHaveLength(22);
    BRIEF.forEach(([id, name, family, stage, parent, rarity, type], i) => {
      const c = CREATURES_BY_ID[id];
      expect(c, id).toBeDefined();
      expect(c.num, id).toBe(String(49 + i).padStart(3, '0'));
      expect({ name: c.name, family: c.family, stage: c.stage, evolvesFrom: c.evolvesFrom ?? null, rarity: c.rarity, type: c.type }, id).toEqual({
        name,
        family,
        stage,
        evolvesFrom: parent,
        rarity,
        type,
      });
    });
    expect(CATALOG.creatures.slice(48).map((c) => c.id)).toEqual(KAWAII_IDS);
  });

  it('contient les 8 tenues du brief, dans les bons emplacements', () => {
    const ids = CATALOG.outfits.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [id, name, slot, rarity] of OUTFIT_BRIEF) {
      const o = OUTFITS_BY_ID[id];
      expect(o, id).toBeDefined();
      expect({ name: o.name, slot: o.slot, rarity: o.rarity }, id).toEqual({ name, slot, rarity });
      expect(o.visual.description.length, id).toBeGreaterThan(10);
    }
  });

  it('reprend les palettes et les concepts du brief dans les champs visual', () => {
    for (const id of KAWAII_IDS) {
      const v = CREATURES_BY_ID[id].visual;
      expect(v.palette.fill, id).toMatch(/^#[0-9A-F]{6}$/);
      expect(v.palette.line, id).toMatch(/^#[0-9A-F]{6}$/);
      expect(v.appendages.length, id).toBeGreaterThan(0);
      expect(v.signature.length, id).toBeGreaterThan(10);
      if (BRIEF_TINTS[id]) expect([v.palette.fill, v.palette.line], id).toEqual(BRIEF_TINTS[id]);
    }
    // Échelle 0.9 pour les évolutions de niveau 2, comme dans le brief.
    for (const id of ['framboisine', 'triplette']) expect(CREATURES_BY_ID[id].visual.appendages.join(' ')).toMatch(/échelle 0\.9/);
  });

  it('a des textes chaleureux : une phrase d\'accroche, 2 à 3 phrases de lore, jamais d\'allusion à la cigarette, à l\'alcool ou à la maladie', () => {
    const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean);
    const banned = /cigarette|tabac|fum[ée]e|fumer|\bfeu\b|br[ûu]l|alcool|\bmalad(e|ie)|flamme|bougie|cancer|toux|souffrance|interdit|culpabil/i;
    for (const id of KAWAII_IDS) {
      const c = CREATURES_BY_ID[id];
      expect(sentences(c.flavor), `${id} flavor`).toHaveLength(1);
      expect(sentences(c.lore).length, `${id} lore`).toBeGreaterThanOrEqual(2);
      expect(sentences(c.lore).length, `${id} lore`).toBeLessThanOrEqual(3);
      expect(c.habitat.length, `${id} habitat`).toBeGreaterThan(3);
      expect(c.tags.length, `${id} tags`).toBeGreaterThanOrEqual(3);
      expect(`${c.name} ${c.flavor} ${c.lore} ${c.habitat}`, id).not.toMatch(banned);
      // Ton rassurant : pas de « tu dois », « il faut », « arrête de… ».
      expect(`${c.flavor} ${c.lore}`, id).not.toMatch(/\btu dois\b|\bil faut\b|\barr[êe]te(-toi| de)\b/i);
    }
  });

  it('chaque évolution a son parent au niveau précédent, dans la même lignée', () => {
    for (const [id, , , stage, parent] of BRIEF) {
      const c = CREATURES_BY_ID[id];
      if (parent) {
        const p = CREATURES_BY_ID[parent];
        expect(p, id).toBeDefined();
        expect(p.family).toBe(c.family);
        expect(p.stage).toBe(stage - 1);
        expect(lineageOf(id).map((x) => x.id)).toContain(parent);
      } else {
        expect(stage).toBe(1);
      }
    }
    expect(lineageOf('fraisier').map((x) => x.id)).toEqual(['fraisette', 'framboisine', 'fraisier']);
    expect(lineageOf('triplette').map((x) => x.id)).toEqual(['glacette', 'triplette']);
  });

  it('aucune des nouvelles créatures ne sort d\'un œuf : toutes sont des jalons', () => {
    for (const id of KAWAII_IDS) expect(CREATURES_BY_ID[id].acquisition.mode, id).toBe('milestone');
  });
});

describe('collection Kawaii : conditions d\'obtention', () => {
  it('sont valides au sens du DSL, lisibles en français, de profondeur 3 au plus', () => {
    for (const id of KAWAII_IDS) {
      const cond = condOf(id);
      walkCondition(cond, (n, depth) => {
        expect(depth, id).toBeLessThanOrEqual(3);
        if (n.type === 'all' || n.type === 'any') expect(n.of.length).toBeGreaterThanOrEqual(2);
      });
      const hint = describeCondition(cond, CATALOG);
      expect(hint.length, id).toBeGreaterThan(5);
      expect(hint, id).not.toMatch(/undefined|\[object/);
    }
    for (const id of OUTFIT_IDS) expect(describeCondition(outfitCondOf(id), CATALOG), id).not.toMatch(/undefined|\[object/);
  });

  it('les indices distinguent « et » / « ou » et les filtres de collection', () => {
    expect(describeCondition(condOf('renardine'), CATALOG)).toBe('(6 sorties tentées ou faites + 28 jours suivis au total) ou 100 envies tenues');
    expect(describeCondition(outfitCondOf('candynecklace'), CATALOG)).toBe('2 créatures de type Sucré dans le Nuagédex');
    expect(describeCondition({ type: 'collection_count', n: 3, rarity: 'rare' }, CATALOG)).toBe('3 créatures rares dans le Nuagédex');
    expect(describeCondition({ type: 'collection_count', n: 1 }, CATALOG)).toBe('1 créature dans le Nuagédex');
    expect(describeCondition(condOf('licornuage'), CATALOG)).toBe('Atteindre ton objectif + 60 créatures dans le Nuagédex');
  });

  it('mélangent les chemins : bilans, respirations, envies tenues, jours suivis, séries, paliers, sorties, collection, objectif', () => {
    const types = new Set(KAWAII_IDS.flatMap((id) => leaves(condOf(id)).map((l) => l.type)));
    for (const t of [
      'evening_reviews_total',
      'breathing_sessions_total',
      'cravings_resisted_total',
      'days_followed_total',
      'streak_followed_days',
      'plan_step_reached',
      'outings_attempted_total',
      'outings_done_total',
      'collection_count',
      'goal_reached',
    ]) {
      expect(types.has(t as UnlockCondition['type']), t).toBe(true);
    }
  });

  it('aucune récompense ne dépend de fumer moins que les autres', () => {
    const sensitive = ['cigarettes_avoided_total', 'days_under_budget_total'];
    for (const id of KAWAII_IDS) for (const l of leaves(condOf(id))) expect(sensitive, id).not.toContain(l.type);
    for (const id of OUTFIT_IDS) for (const l of leaves(outfitCondOf(id))) expect(sensitive, id).not.toContain(l.type);
  });

  it('le licornuage (légendaire) demande l\'objectif atteint ET une grosse collection', () => {
    const c = condOf('licornuage');
    expect(CREATURES_BY_ID.licornuage.rarity).toBe('legendaire');
    expect(c.type).toBe('all');
    const ls = leaves(c);
    expect(ls.map((l) => l.type).sort()).toEqual(['collection_count', 'goal_reached']);
    const cc = ls.find((l) => l.type === 'collection_count');
    expect(cc && cc.type === 'collection_count' && cc.n).toBeGreaterThanOrEqual(60);
  });

  it('les animaux explorateurs se gagnent aussi par les sorties, et seulement avec un plancher de jours suivis', () => {
    for (const id of ['alpagnuage', 'capybarou', 'renardine', 'loutrelle']) {
      const c = condOf(id);
      expect(c.type, id).toBe('any'); // une autre voie pour ceux qui n'utilisent pas le module Sorties
      if (c.type !== 'any') continue;
      const outPath = c.of.find((p) => leaves(p).some((l) => l.type === 'outings_attempted_total' || l.type === 'outings_done_total'));
      expect(outPath, id).toBeDefined();
      expect(outPath?.type, id).toBe('all');
      expect(leaves(outPath as UnlockCondition).some((l) => l.type === 'days_followed_total'), `${id} : plancher de temps`).toBe(true);
      expect(c.of.some((p) => leaves(p).every((l) => !l.type.startsWith('outings_'))), `${id} : voie sans sorties`).toBe(true);
    }
    // renardine et loutrelle : tentée = faite ; alpagnuage et capybarou : sorties menées.
    expect(JSON.stringify(condOf('renardine'))).toContain('outings_attempted_total');
    expect(JSON.stringify(condOf('loutrelle'))).toContain('outings_attempted_total');
    expect(JSON.stringify(condOf('alpagnuage'))).toContain('outings_done_total');
    expect(JSON.stringify(condOf('capybarou'))).toContain('outings_done_total');
  });

  const credit = (over: Partial<DayCredit> = {}): DayCredit => ({
    followed: true, off: false, reviewed: false, underBudget: false, avoided: 0, cravingsFaced: 0, cravingsResisted: 0, breathing: 0,
    backfilled: false, late: false, corrected: false, heat: 0, ...over,
  });
  const FIRST: DayKey = '2026-05-04';
  /** Environnement d'évaluation sur `n` jours identiques (au plus généreux selon le test). */
  const envOf = (n: number, per: Partial<DayCredit>, extra: { stepMax?: number; goals?: boolean } = {}) => {
    const days: Record<string, DayCredit> = {};
    for (let i = 0; i < n; i++) days[addDays(FIRST, i)] = credit(per);
    return makeEnv(CATALOG as Catalog, { days, creatures: {} as Record<string, OwnedCreature>, stepMax: extra.stepMax ?? 0, goals: extra.goals ? [{ dayKey: FIRST, goalId: 'g' }] : [], firstDay: FIRST }, addDays(FIRST, n - 1));
  };
  /** Un joueur idéal : tout fait, chaque jour, au plafond des gestes comptés. */
  const ideal: Partial<DayCredit> = { reviewed: true, cravingsFaced: 5, cravingsResisted: 5, breathing: 3, outingsAttempted: 3, outingsDone: 3 };

  it('aucune n\'est accessible le jour 1, même pour une personne qui fait tout au plafond', () => {
    const env = envOf(1, ideal, { stepMax: 1 });
    for (const id of KAWAII_IDS) {
      env.selfId = id;
      expect(evalCondition(condOf(id), env).met, id).toBe(false);
    }
  });

  it('au plus 2 sont accessibles la première semaine, même au plafond de tous les gestes', () => {
    const env = envOf(7, ideal, { stepMax: 2 });
    const open = KAWAII_IDS.filter((id) => {
      env.selfId = id;
      return evalCondition(condOf(id), env).met;
    });
    expect(open.length).toBeLessThanOrEqual(2);
    expect(open).toContain('chantilly');
  });

  it('une sortie seulement tentée compte pour renardine, mais pas pour alpagnuage (qui veut des sorties menées)', () => {
    const tried = envOf(30, { outingsAttempted: 1, outingsDone: 0 });
    tried.selfId = 'renardine';
    expect(evalCondition(condOf('renardine'), tried).met).toBe(true); // 30 sorties tentées, 30 jours suivis
    const noDone = envOf(60, { outingsAttempted: 1, outingsDone: 0 });
    noDone.selfId = 'alpagnuage';
    expect(evalCondition(condOf('alpagnuage'), noDone).met).toBe(false);
    const done = envOf(60, { outingsAttempted: 1, outingsDone: 1 });
    done.selfId = 'alpagnuage';
    expect(evalCondition(condOf('alpagnuage'), done).met).toBe(true);
  });

  it('les sorties seules ne suffisent pas : il faut aussi des jours suivis (pas de salve en quelques jours)', () => {
    const burst = envOf(3, { outingsAttempted: 3, outingsDone: 3 }); // 9 sorties en 3 jours, au plafond
    for (const id of ['renardine', 'loutrelle', 'alpagnuage', 'capybarou']) {
      burst.selfId = id;
      expect(evalCondition(condOf(id), burst).met, id).toBe(false);
    }
  });
});

describe('collection Kawaii : tenues', () => {
  it('se débloquent par des conditions simples : bilans, respirations, envies tenues, créatures possédées', () => {
    const allowed = new Set(['evening_reviews_total', 'breathing_sessions_total', 'cravings_resisted_total', 'collection_count', 'evolution_of']);
    for (const id of OUTFIT_IDS) {
      for (const l of leaves(outfitCondOf(id))) expect(allowed.has(l.type), `${id} : ${l.type}`).toBe(true);
    }
  });

  it('deux tenues s\'offrent aussi à la première réussite d\'une quête de la semaine', () => {
    expect(QUESTS_BY_ID['q-trois-respirations'].reward.outfitId).toBe('cherries');
    expect(QUESTS_BY_ID['q-trois-envies'].reward.outfitId).toBe('lollipop');
    for (const q of CATALOG.quests) {
      if (q.reward.outfitId) {
        expect(q.cadence).toBe('week');
        expect(OUTFITS_BY_ID[q.reward.outfitId]).toBeDefined();
      }
    }
  });

  it('les tenues liées à une lignée n\'arrivent qu\'avec son évolution', () => {
    const c = outfitCondOf('strawberryhat');
    expect(c).toEqual({ type: 'evolution_of', creatureId: 'fraisette', level: 2 });
    expect(outfitCondOf('icecream')).toEqual({ type: 'evolution_of', creatureId: 'glacette', level: 2 });
  });
});

describe('collection Kawaii : courbe de découverte (parcours simulés)', () => {
  const N = 12;
  const DAYS = 300;
  const profiles: Array<[string, Omit<SimOptions, 'seed'>]> = [
    ['réduction 12 semaines', { planWeeks: 12, badRanges: BAD_WEEKS, offDays: OFF_DAYS, holdOn: 43 }],
    ['arrêt total', { goalMode: 'stop', stopOn: 8, badRanges: BAD_WEEKS, offDays: OFF_DAYS }],
    ['réduction avec le module Sorties (3 par semaine)', { planWeeks: 12, badRanges: BAD_WEEKS, offDays: OFF_DAYS, holdOn: 43, outingsPerWeek: 3 }],
  ];
  const runs = new Map<string, SimResult[]>();
  const get = (label: string, opts: Omit<SimOptions, 'seed'>) => {
    if (!runs.has(label)) runs.set(label, Array.from({ length: N }, (_, i) => simulate({ ...opts, seed: 4_000 + i, days: DAYS })));
    return runs.get(label) as SimResult[];
  };
  const dayOf = (r: SimResult, id: string): number | null => {
    const o = r.collection.creatures[id];
    return o ? diffDays(r.profile.firstDay, o.unlockedOn) + 1 : null;
  };
  /** Nombre de nouvelles créatures possédées à la fin du jour d. */
  const newBy = (r: SimResult, d: number) => KAWAII_IDS.filter((id) => (dayOf(r, id) ?? Infinity) <= d).length;
  const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

  it.each(profiles)('%s : la collection s\'étale du jour 5 au mois 6, sans changer le début', (label, opts) => {
    const rs = get(label, opts);
    const at = (d: number) => mean(rs.map((r) => newBy(r, d)));
    // Début : jamais plus de 2 nouvelles la première semaine (en pratique 1), pas de salve au jour 1.
    for (const r of rs) {
      expect(newBy(r, 1), 'jour 1').toBe(0);
      expect(newBy(r, 7), 'semaine 1').toBeLessThanOrEqual(2);
      expect(newBy(r, 14), 'semaine 2').toBeLessThanOrEqual(3);
    }
    expect(at(7)).toBeGreaterThanOrEqual(0.9);
    expect(at(7)).toBeLessThanOrEqual(1.6);
    expect(at(14)).toBeGreaterThanOrEqual(1.5);
    expect(at(14)).toBeLessThanOrEqual(3.2);
    expect(at(30)).toBeLessThanOrEqual(4.2);
    // Mois 2 à 6 : la courbe monte régulièrement.
    expect(at(60)).toBeGreaterThanOrEqual(3);
    expect(at(60)).toBeLessThanOrEqual(10);
    expect(at(90)).toBeGreaterThanOrEqual(6);
    expect(at(90)).toBeLessThanOrEqual(13);
    expect(at(120)).toBeGreaterThanOrEqual(9);
    expect(at(120)).toBeLessThanOrEqual(18);
    expect(at(180)).toBeGreaterThanOrEqual(15);
    expect(at(180)).toBeLessThan(22.5);
    // Rien ne recule et tout est atteignable : les 22 sont là avant le jour 300 pour chaque parcours.
    for (const r of rs) {
      let prev = 0;
      for (let d = 1; d <= DAYS; d += 5) {
        const n = newBy(r, d);
        expect(n).toBeGreaterThanOrEqual(prev);
        prev = n;
      }
      expect(newBy(r, DAYS), 'toutes les créatures sont atteignables').toBe(22);
    }
    // Pas plus de 3 nouvelles créatures le même jour en moyenne (pas de salve).
    for (const r of rs) {
      const perDay = new Map<number, number>();
      for (const id of KAWAII_IDS) {
        const d = dayOf(r, id);
        if (d) perDay.set(d, (perDay.get(d) ?? 0) + 1);
      }
      expect(Math.max(...perDay.values()), 'au plus 4 le même jour').toBeLessThanOrEqual(4);
    }
  });

  it('une évolution n\'arrive jamais avant son parent', () => {
    for (const [label, opts] of profiles) {
      for (const r of get(label, opts)) {
        for (const [id, , , , parent] of BRIEF) {
          if (!parent) continue;
          const d = dayOf(r, id);
          const p = dayOf(r, parent);
          expect(p, `${label} : ${parent} avant ${id}`).not.toBeNull();
          if (d && p) expect(p).toBeLessThanOrEqual(d);
        }
      }
    }
  });

  it('une évolution exige son parent : sans fraisette, ni framboisine ni fraisier, même avec tous les compteurs', () => {
    const cat = structuredClone(CATALOG) as Catalog;
    const frais = cat.creatures.find((c) => c.id === 'fraisette');
    if (!frais || frais.acquisition.mode !== 'milestone') throw new Error('fraisette introuvable');
    frais.acquisition = { mode: 'milestone', unlockWhen: { type: 'days_followed_total', n: 100_000 } };
    const r = simulate({ planWeeks: 12, seed: 4_100, days: 220, catalog: cat });
    expect(r.collection.creatures.fraisette).toBeUndefined();
    expect(r.collection.creatures.framboisine).toBeUndefined();
    expect(r.collection.creatures.fraisier).toBeUndefined();
    // En revanche le reste de la collection avance normalement.
    expect(r.collection.creatures.chantilly).toBeDefined();
  });

  it('les voies par les sorties sont plus rapides pour qui utilise le module, sans l\'imposer aux autres', () => {
    const [with0, with1] = [get(profiles[0][0], profiles[0][1]), get(profiles[2][0], profiles[2][1])];
    for (const id of ['renardine', 'loutrelle', 'alpagnuage', 'capybarou']) {
      const a = median(with0.map((r) => dayOf(r, id) as number));
      const b = median(with1.map((r) => dayOf(r, id) as number));
      expect(b, `${id} avec le module`).toBeLessThan(a);
      expect(a, `${id} sans le module`).toBeLessThanOrEqual(DAYS);
    }
    // Avec le module, renardine (la plus accessible) arrive avant le jour 60 ; sans, après le mois 4.
    expect(median(with1.map((r) => dayOf(r, 'renardine') as number))).toBeLessThan(60);
    expect(median(with0.map((r) => dayOf(r, 'renardine') as number))).toBeGreaterThan(120);
  });

  it('le licornuage arrive après l\'objectif atteint et avec une grosse collection (au moins 60 autres créatures)', () => {
    for (const [label, opts] of profiles) {
      const rs = get(label, opts);
      const days = rs.map((r) => dayOf(r, 'licornuage') as number);
      expect(median(days), label).toBeGreaterThanOrEqual(110);
      expect(median(days), label).toBeLessThanOrEqual(230);
      for (const r of rs) {
        const unlocked = r.collection.creatures.licornuage;
        expect(unlocked, label).toBeDefined();
        const goal = r.collection.goals[0];
        expect(goal, label).toBeDefined();
        expect(goal.dayKey <= unlocked.unlockedOn, `${label} : objectif avant le licornuage`).toBe(true);
        const before = Object.values(r.collection.creatures).filter((c) => c.id !== 'licornuage' && c.unlockedOn <= unlocked.unlockedOn).length;
        expect(before, `${label} : collection au moment du licornuage`).toBeGreaterThanOrEqual(60);
      }
    }
  });

  it('les tenues Kawaii arrivent toutes avant le mois 6 pour une personne régulière', () => {
    const rs = get(profiles[0][0], profiles[0][1]);
    for (const id of OUTFIT_IDS) {
      const days = rs.map((r) => {
        const o = r.collection.outfits[id];
        return o ? diffDays(r.profile.firstDay, o.unlockedOn) + 1 : Infinity;
      });
      expect(Math.max(...days), id).toBeLessThanOrEqual(DAYS);
      expect(median(days), id).toBeLessThanOrEqual(180);
    }
  });
});
