import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG, CREATURES_BY_ID, OUTFITS_BY_ID, lineageOf } from '../src/data';
import { validateCatalog } from '../src/data/validate.mjs';
import { describeCondition, walkCondition, type UnlockCondition } from '../src/engine';

const original = JSON.parse(readFileSync(new URL('../docs/nuagedex/catalog.json', import.meta.url), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(CATALOG));

describe('catalogue au format DSL', () => {
  it('est valide', () => {
    const { errors } = validateCatalog(CATALOG);
    expect(errors).toEqual([]);
  });

  it('conserve ids, numéros, noms, types, raretés, lore et briefs visuels du catalogue d’origine', () => {
    // Catalogue d'origine (docs/nuagedex/catalog.json : 48 créatures, 47 tenues) + collection Kawaii (22 créatures, 8 tenues, voir kawaii.test.ts).
    expect(original.creatures).toHaveLength(48);
    expect(original.outfits).toHaveLength(47);
    expect(CATALOG.creatures).toHaveLength(48 + 22);
    expect(CATALOG.outfits).toHaveLength(47 + 8);
    for (const o of original.creatures) {
      const c = CREATURES_BY_ID[o.id];
      expect(c, o.id).toBeDefined();
      expect({ num: c.num, name: c.name, type: c.type, rarity: c.rarity, lore: c.lore, flavor: c.flavor, visual: c.visual, family: c.family, stage: c.stage, evolvesFrom: c.evolvesFrom }).toEqual({
        num: o.num, name: o.name, type: o.type, rarity: o.rarity, lore: o.lore, flavor: o.flavor, visual: o.visual, family: o.family, stage: o.stage, evolvesFrom: o.evolvesFrom,
      });
    }
    for (const o of original.outfits) {
      const c = OUTFITS_BY_ID[o.id];
      expect({ name: c.name, slot: c.slot, rarity: c.rarity, visual: c.visual }).toEqual({ name: o.name, slot: o.slot, rarity: o.rarity, visual: o.visual });
    }
  });

  it('utilise la syntaxe du DSL : all/any avec « of », evolution_of/event_window conformes, jamais l’ancien format', () => {
    const json = JSON.stringify(CATALOG);
    expect(json).not.toMatch(/"all":\[/);
    expect(json).not.toMatch(/"creature":"/);
    for (const c of CATALOG.creatures) {
      const acq = c.acquisition;
      if (acq.mode !== 'milestone') continue;
      walkCondition(acq.unlockWhen, (n, depth) => {
        expect(depth).toBeLessThanOrEqual(3);
        if (n.type === 'event_window') expect(n.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (n.type === 'evolution_of') expect(n.creatureId).toBeTruthy();
      });
    }
  });

  it('la lignée est cohérente et les créatures d’œuf sont communes ou rares', () => {
    for (const c of CATALOG.creatures) {
      if (c.acquisition.mode === 'egg') {
        expect(['commun', 'rare']).toContain(c.rarity);
        expect(c.stage).toBe(1);
      }
      if (c.evolvesFrom) expect(lineageOf(c.id).some((x) => x.id === c.evolvesFrom)).toBe(true);
    }
    expect(CATALOG.creatures.filter((c) => c.acquisition.mode === 'starter')).toHaveLength(1);
  });

  it('chaque indice se lit en français', () => {
    const cond: UnlockCondition = { type: 'all', of: [{ type: 'streak_followed_days', n: 7 }, { type: 'evening_reviews_total', n: 1 }] };
    expect(describeCondition(cond, CATALOG)).toBe('Une série de 7 jours suivis + 1 bilan du soir');
    for (const c of CATALOG.creatures) if (c.acquisition.mode === 'milestone') expect(describeCondition(c.acquisition.unlockWhen, CATALOG).length).toBeGreaterThan(3);
  });
});

describe('validateur : refuse les catalogues invalides', () => {
  const cases: Array<[string, (c: any) => void, RegExp]> = [
    ['identifiant dupliqué', (c) => (c.creatures[1].id = c.creatures[0].id), /dupliqué/],
    ['numéro dupliqué', (c) => (c.creatures[1].num = c.creatures[0].num), /numéro dupliqué/],
    ['rareté épique dans un œuf', (c) => (c.creatures.find((x: any) => x.id === 'lunule').rarity = 'epique', c.creatures.find((x: any) => x.id === 'lunule').acquisition = { mode: 'egg', tier: 'speckled' }), /œuf/],
    ['n invalide', (c) => (c.creatures.find((x: any) => x.id === 'graine').acquisition.unlockWhen.n = 0), /entier >= 1/],
    ['palier hors 1..8', (c) => (c.creatures.find((x: any) => x.id === 'pelotou').acquisition.unlockWhen.n = 11), /hors 1..8/],
    ['evolution_of niveau invalide', (c) => (c.creatures.find((x: any) => x.id === 'aurora').acquisition.unlockWhen = { type: 'evolution_of', creatureId: 'sun', level: 4 }), /level/],
    ['cycle de dépendance', (c) => (c.creatures.find((x: any) => x.id === 'cumulet').acquisition.unlockWhen = { type: 'evolution_of', creatureId: 'cumulon', level: 3 }), /cycle/],
    ['event_window sans challenge', (c) => (c.creatures.find((x: any) => x.id === 'automnette').acquisition.unlockWhen = { type: 'event_window', from: '2026-11-01', to: '2026-11-30' }), /challenge/],
    ['profondeur all/any > 3', (c) => {
      const deep = { type: 'all', of: [{ type: 'any', of: [{ type: 'all', of: [{ type: 'any', of: [{ type: 'days_followed_total', n: 1 }, { type: 'days_followed_total', n: 2 }] }, { type: 'days_followed_total', n: 3 }] }, { type: 'days_followed_total', n: 4 }] }, { type: 'days_followed_total', n: 5 }] };
      c.creatures.find((x: any) => x.id === 'graine').acquisition.unlockWhen = deep;
    }, /profondeur/],
    ['collection_count inatteignable', (c) => (c.creatures.find((x: any) => x.id === 'cumulon').acquisition.unlockWhen.n = 99), /inatteignable/],
    ['type de condition inconnu', (c) => (c.creatures.find((x: any) => x.id === 'graine').acquisition.unlockWhen = { type: 'not', of: [] }), /inconnu/],
    ['comptage sensible au chiffre sans plancher de temps', (c) => (c.creatures.find((x: any) => x.id === 'graine').acquisition.unlockWhen = { type: 'cigarettes_avoided_total', n: 10 }), /plancher/],
    ['deux créatures de départ', (c) => (c.creatures[1].acquisition = { mode: 'starter' }), /exactement 1/],
  ];
  it.each(cases)('%s', (_name, mutate, re) => {
    const c = clone();
    mutate(c);
    const { errors } = validateCatalog(c);
    expect(errors.join('\n')).toMatch(re);
  });
});
