import { describe, expect, it } from 'vitest';
import {
  SUGAR_PRESETS,
  cleanSugarSettings,
  defaultSugarSettings,
  formatGrams,
  gramsError,
  isSugarEntry,
  sanitizeSugar,
  sugarDay,
  sugarLimit,
  sugarMessage,
  sugarStatus,
  sugarTotal,
  sugarWeek,
  weightError,
  weightLimitG,
  type Sugar,
  type SugarEntry,
} from '../src/engine';

const D = '2026-05-04';
const entry = (id: string, grams: number, dayKey = D, ts = Date.parse('2026-05-04T10:00:00Z')): SugarEntry => ({ id, ts, dayKey, label: 'Test', grams });
const sugar = (entries: SugarEntry[], settings = defaultSugarSettings()): Sugar => ({ entries, settings });

describe('repère calculé à partir du poids', () => {
  it('60 kg à 10 % donnent 45 g, à 5 % donnent 22,5 g (30 kcal/kg, 1 g = 4 kcal)', () => {
    expect(weightLimitG(60, 10)).toBe(45);
    expect(weightLimitG(60, 5)).toBe(22.5);
    expect(sugarLimit({ weightKg: 60, ratio: 10, manualLimitG: null })).toEqual({ grams: 45, basis: 'weight' });
  });

  it('arrondit au demi-gramme', () => {
    expect(weightLimitG(70, 10)).toBe(52.5);
    expect(weightLimitG(55, 10)).toBe(41.5);
  });

  it('une limite personnelle prime sur le poids', () => {
    expect(sugarLimit({ weightKg: 60, ratio: 10, manualLimitG: 30 })).toEqual({ grams: 30, basis: 'manual' });
  });

  it('sans poids ni limite, pas de repère', () => {
    expect(sugarLimit(defaultSugarSettings())).toEqual({ grams: null, basis: 'none' });
    expect(sugarStatus(99, null)).toBe('none');
  });
});

describe('situation de la journée', () => {
  it('libre sous 80 %, proche de 80 % à 100 %, au-dessus ensuite', () => {
    expect(sugarStatus(10, 45)).toBe('free');
    expect(sugarStatus(36, 45)).toBe('near');
    expect(sugarStatus(45, 45)).toBe('near');
    expect(sugarStatus(45.5, 45)).toBe('over');
  });

  it('sugarDay additionne seulement le jour demandé et reste par ordre récent', () => {
    const s = sugar([entry('a', 10, D, 1000), entry('b', 5, D, 3000), entry('c', 99, '2026-05-03', 2000)], { weightKg: 60, ratio: 10, manualLimitG: null });
    const v = sugarDay(s, D);
    expect(v.total).toBe(15);
    expect(v.limit).toBe(45);
    expect(v.remaining).toBe(30);
    expect(v.status).toBe('free');
    expect(v.entries.map((e) => e.id)).toEqual(['b', 'a']);
  });

  it('les grammes restent exacts au dixième (pas de 0,30000004)', () => {
    expect(sugarTotal([entry('a', 0.1), entry('b', 0.2)], D)).toBe(0.3);
  });

  it('sugarWeek renvoie 7 jours, du plus ancien au plus récent', () => {
    const w = sugarWeek(sugar([entry('a', 12, D)], { weightKg: 60, ratio: 10, manualLimitG: null }), D);
    expect(w).toHaveLength(7);
    expect(w[0].dayKey).toBe('2026-04-28');
    expect(w[6]).toEqual({ dayKey: D, total: 12, status: 'free' });
  });
});

describe('messages et format', () => {
  it('formate les grammes en français', () => {
    expect(formatGrams(22.5)).toBe('22,5 g');
    expect(formatGrams(18)).toBe('18 g');
    expect(formatGrams(0.1 + 0.2)).toBe('0,3 g');
  });

  it('un dépassement reste doux : pas de faute, pas de rouge', () => {
    const msg = sugarMessage({ total: 50, limit: 45, remaining: -5, status: 'over' });
    expect(msg).toContain('dépassé');
    expect(msg).toContain('5 g');
    expect(msg).not.toMatch(/faute\s*!|rouge|mauvais/i);
  });

  it('sans repère, le message invite à renseigner le poids', () => {
    expect(sugarMessage({ total: 0, limit: null, remaining: null, status: 'none' })).toContain('poids');
  });
});

describe('validation', () => {
  it('poids : 20 à 300 kg', () => {
    expect(weightError(60)).toBeNull();
    expect(weightError(19)).not.toBeNull();
    expect(weightError(301)).not.toBeNull();
    expect(weightError(Number.NaN)).not.toBeNull();
  });

  it('grammes : 0,5 à 500', () => {
    expect(gramsError(0.5)).toBeNull();
    expect(gramsError(500)).toBeNull();
    expect(gramsError(0)).not.toBeNull();
    expect(gramsError(501)).not.toBeNull();
  });

  it('réglages nettoyés : valeurs impossibles remplacées, rien d’inventé', () => {
    expect(cleanSugarSettings({ weightKg: 5, ratio: 7, manualLimitG: -1 })).toEqual(defaultSugarSettings());
    expect(cleanSugarSettings({ weightKg: 62, ratio: 5, manualLimitG: 30 })).toEqual({ weightKg: 62, ratio: 5, manualLimitG: 30 });
    expect(cleanSugarSettings(undefined)).toEqual(defaultSugarSettings());
  });

  it('un ajout invalide est reconnu', () => {
    expect(isSugarEntry(entry('ok', 4))).toBe(true);
    expect(isSugarEntry({ ...entry('ko', 4), grams: 0 })).toBe(false);
    expect(isSugarEntry({ ...entry('ko', 4), dayKey: '04/05/2026' })).toBe(false);
  });

  it('sanitizeSugar écarte les lignes abîmées et les doublons, et les compte', () => {
    const raw = { entries: [entry('a', 4), entry('a', 4), { id: 'x' }, entry('b', 12)], settings: { weightKg: 60, ratio: 10 } };
    const out = sanitizeSugar(raw);
    expect(out.sugar.entries.map((e) => e.id)).toEqual(['a', 'b']);
    expect(out.dropped).toBe(2);
    expect(out.sugar.settings.weightKg).toBe(60);
    expect(sanitizeSugar(null)).toEqual({ sugar: { entries: [], settings: defaultSugarSettings() }, dropped: 0 });
  });
});

describe('liste rapide', () => {
  it('identifiants uniques et grammes plausibles', () => {
    const ids = SUGAR_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of SUGAR_PRESETS) {
      expect(p.grams).toBeGreaterThan(0);
      expect(p.grams).toBeLessThanOrEqual(500);
    }
  });
});
