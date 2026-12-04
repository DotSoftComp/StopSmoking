/**
 * Couverture du dessin : chaque créature et chaque tenue du catalogue doit avoir son dessin (src/art).
 * Ce test se déclenche tant que les dessins de la collection Kawaii (src/art/kawaii-g.ts et src/art/kawaii-a.ts)
 * ne sont pas tous livrés : il ne doit jamais être désactivé, c'est lui qui dit quand le travail de dessin est fini.
 */
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../src/data';
import { ALL_FORMS, ALL_OUTFITS, hasForm, hasOutfit, renderSouffleSvg } from '../src/art/render';

describe('couverture du dessin', () => {
  it('chaque créature du catalogue a un dessin', () => {
    const missing = CATALOG.creatures.filter((c) => !hasForm(c.id)).map((c) => `${c.num} ${c.id}`);
    expect(missing, `créatures sans dessin : ${missing.join(', ')}`).toEqual([]);
  });

  it('chaque tenue du catalogue a un dessin, au bon emplacement', () => {
    const missing = CATALOG.outfits.filter((o) => !hasOutfit(o.id)).map((o) => o.id);
    expect(missing, `tenues sans dessin : ${missing.join(', ')}`).toEqual([]);
    for (const o of CATALOG.outfits) if (hasOutfit(o.id)) expect(ALL_OUTFITS[o.id].slot, o.id).toBe(o.slot);
  });

  it('aucun dessin orphelin : chaque dessin correspond à une entrée du catalogue', () => {
    const creatureIds = new Set(CATALOG.creatures.map((c) => c.id));
    const outfitIds = new Set(CATALOG.outfits.map((o) => o.id));
    expect(Object.keys(ALL_FORMS).filter((id) => !creatureIds.has(id))).toEqual([]);
    expect(Object.keys(ALL_OUTFITS).filter((id) => !outfitIds.has(id))).toEqual([]);
  });

  it('chaque dessin se rend en SVG sans erreur (créature seule, puis avec une tenue de chaque emplacement)', () => {
    for (const c of CATALOG.creatures) {
      if (!hasForm(c.id)) continue;
      const svg = renderSouffleSvg('happy', { form: c.id });
      expect(svg, c.id).toContain('<svg');
      expect(svg, c.id).not.toMatch(/undefined|NaN/);
    }
    const held = CATALOG.outfits.find((o) => o.slot === 'held' && hasOutfit(o.id));
    const hat = CATALOG.outfits.find((o) => o.slot === 'hat' && hasOutfit(o.id));
    const neck = CATALOG.outfits.find((o) => o.slot === 'neck' && hasOutfit(o.id));
    for (const c of CATALOG.creatures) {
      if (!hasForm(c.id)) continue;
      const svg = renderSouffleSvg('cheer', { form: c.id, hat: hat?.id, neck: neck?.id, held: held?.id });
      expect(svg, c.id).not.toMatch(/undefined|NaN/);
    }
  });
});
