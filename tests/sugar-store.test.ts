import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { BACKUP_FORMAT, emptySnapshot, mergeSnapshots, validateBackup, type BackupFile } from '../src/db';
import { addDays, sugarDay, tsAtClock, type DayKey } from '../src/engine';
import { StoreError, configureStore, resetStoreForTests, setClock, useApp } from '../src/store';

const TZ = 'Europe/Paris';
const D1: DayKey = '2026-05-04';
const at = (day: string, hhmm: string) => tsAtClock(day, hhmm, 120, TZ);
let n = 0;
const newName = () => `sugar-${++n}-${Math.random().toString(36).slice(2)}`;
const S = () => useApp.getState();

function fakeStorage(): Storage {
  const data: Record<string, string> = {};
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) } as unknown as Storage;
}

async function boot(dbName = newName(), clock = at(D1, '10:00')) {
  resetStoreForTests();
  configureStore({ dbName, storage: fakeStorage() });
  setClock(() => clock);
  await S().init();
  if (!S().profile) S().completeOnboarding({ name: 'Laura', baseline: 12, planWeeks: 10, tz: TZ, installSalt: 'salt-sugar' });
  return dbName;
}

const today = () => S().sugar.entries.filter((e) => e.dayKey === D1);

beforeEach(() => setClock());

describe('ajouts', () => {
  it('un aliment de la liste ajoute une portion pour aujourd’hui', async () => {
    await boot();
    const id = S().addSugar({ presetId: 'soda' });
    expect(today()).toHaveLength(1);
    expect(today()[0]).toMatchObject({ id, grams: 35, presetId: 'soda', dayKey: D1 });
    expect(sugarDay(S().sugar, D1).total).toBe(35);
  });

  it('un ajout libre garde le libellé et les grammes saisis', async () => {
    await boot();
    S().addSugar({ grams: 12.25, label: '  Gâteau   maison ' });
    expect(today()[0]).toMatchObject({ label: 'Gâteau maison', grams: 12.3 });
  });

  it('un ajout libre sans libellé s’appelle « Ajout libre »', async () => {
    await boot();
    S().addSugar({ grams: 4 });
    expect(today()[0].label).toBe('Ajout libre');
  });

  it('refuse les quantités impossibles et les aliments inconnus', async () => {
    await boot();
    expect(() => S().addSugar({ grams: 0 })).toThrow(StoreError);
    expect(() => S().addSugar({ grams: 501 })).toThrow(StoreError);
    expect(() => S().addSugar({ presetId: 'n-existe-pas' })).toThrow(StoreError);
    expect(S().sugar.entries).toHaveLength(0);
  });

  it('supprime un ajout ; un id inconnu renvoie false', async () => {
    await boot();
    const id = S().addSugar({ presetId: 'miel' });
    expect(S().removeSugar(id)).toBe(true);
    expect(S().removeSugar(id)).toBe(false);
    expect(today()).toHaveLength(0);
  });
});

describe('repère et réglages', () => {
  it('le poids donne un repère, la part de 5 % ou 10 % le fait varier', async () => {
    await boot();
    S().setSugarSettings({ weightKg: 60 });
    expect(sugarDay(S().sugar, D1).limit).toBe(45);
    S().setSugarSettings({ ratio: 5 });
    expect(sugarDay(S().sugar, D1).limit).toBe(22.5);
  });

  it('une limite personnelle prime, et la retirer rend le repère du poids', async () => {
    await boot();
    S().setSugarSettings({ weightKg: 60, manualLimitG: 30 });
    expect(sugarDay(S().sugar, D1)).toMatchObject({ limit: 30, basis: 'manual' });
    S().setSugarSettings({ manualLimitG: null });
    expect(sugarDay(S().sugar, D1)).toMatchObject({ limit: 45, basis: 'weight' });
  });

  it('un poids ou une limite impossibles sont refusés sans rien changer', async () => {
    await boot();
    S().setSugarSettings({ weightKg: 62 });
    expect(() => S().setSugarSettings({ weightKg: 5 })).toThrow(StoreError);
    expect(() => S().setSugarSettings({ manualLimitG: 0 })).toThrow(StoreError);
    expect(() => S().setSugarSettings({ ratio: 7 as 5 })).toThrow(StoreError);
    expect(S().sugar.settings).toEqual({ weightKg: 62, ratio: 10, manualLimitG: null });
  });

  it('dépasser le repère se voit dans la vue, sans rien bloquer', async () => {
    await boot();
    S().setSugarSettings({ weightKg: 60, manualLimitG: 20 });
    S().addSugar({ presetId: 'soda' });
    S().addSugar({ presetId: 'gateau' });
    const v = sugarDay(S().sugar, D1);
    expect(v.status).toBe('over');
    expect(v.remaining).toBe(-35);
  });
});

describe('persistance', () => {
  it('ajouts et réglages survivent à un rechargement', async () => {
    const name = await boot();
    S().setSugarSettings({ weightKg: 64, ratio: 5, manualLimitG: null });
    S().addSugar({ presetId: 'jus' });
    S().addSugar({ grams: 3, label: 'Bonbon' });
    await S().flush();

    await boot(name);
    expect(S().sugar.settings).toEqual({ weightKg: 64, ratio: 5, manualLimitG: null });
    expect(today().map((e) => e.grams).sort((x, y) => x - y)).toEqual([3, 18]);
  });
});

describe('sauvegarde', () => {
  it('l’export inclut le module Sucre (format 4) et se relit sans erreur', async () => {
    await boot();
    S().setSugarSettings({ weightKg: 58 });
    S().addSugar({ presetId: 'compote' });
    const exp = await S().exportBackup();
    expect(exp.backup.format).toBe(BACKUP_FORMAT);
    const v = validateBackup(exp.json);
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.backup.data.sugar.entries).toHaveLength(1);
      expect(v.backup.data.sugar.settings.weightKg).toBe(58);
    }
  });

  it('une sauvegarde d’avant le module (format 3) reste importable, module vide', () => {
    const snap = emptySnapshot();
    const base = JSON.parse(JSON.stringify({ app: 'nuageou', format: 3, schemaVersion: 3, exportedAt: '', catalogVersion: '', data: { profile: null, collection: null, smokes: [], days: [], cravings: [], breathing: [], reviews: [] } }));
    const v = validateBackup(base);
    expect(v.ok).toBe(true);
    if (v.ok) {
      const merged = mergeSnapshots(snap, v.backup);
      expect(merged.sugar?.entries).toEqual([]);
    }
  });

  it('une ligne Sucre abîmée fait échouer la validation sans rien écrire', () => {
    const bad = { app: 'nuageou', format: 4, schemaVersion: 4, exportedAt: '', catalogVersion: '', data: { profile: null, collection: null, smokes: [], days: [], cravings: [], breathing: [], reviews: [], sugar: { entries: [{ id: 'x', ts: 'hier' }] } } };
    const v = validateBackup(bad);
    expect(v.ok).toBe(false);
  });

  it('la fusion réunit les ajouts des deux côtés, sans doublon', async () => {
    await boot();
    S().addSugar({ presetId: 'soda' });
    const exp = await S().exportBackup();
    const local = emptySnapshot();
    local.sugar = { entries: [{ id: 'mine', ts: at(D1, '09:00'), dayKey: D1, label: 'Miel', grams: 6 }], settings: { weightKg: null, ratio: 10, manualLimitG: null } };
    const parsed = validateBackup(exp.json);
    if (!parsed.ok) throw new Error('sauvegarde invalide');
    const merged = mergeSnapshots(local, parsed.backup as BackupFile);
    expect(merged.sugar?.entries.map((e) => e.label).sort()).toEqual(['Miel', 'Soda (canette 33 cl)']);
  });

  it('importer en remplaçant restaure le module Sucre', async () => {
    await boot();
    S().setSugarSettings({ weightKg: 70 });
    S().addSugar({ presetId: 'glace' });
    const exp = await S().exportBackup();
    await boot(); // nouvelle base vide
    expect(S().sugar.entries).toHaveLength(0);
    const rep = await S().importBackup(exp.json, 'replace');
    expect(rep.ok).toBe(true);
    expect(rep.counts?.sugar).toBe(1);
    expect(S().sugar.settings.weightKg).toBe(70);
    expect(today()[0]?.presetId).toBe('glace');
  });

  it('le jour suivant, les ajouts de la veille restent dans leur journée', async () => {
    await boot();
    S().addSugar({ presetId: 'fruit' });
    setClock(() => at(addDays(D1, 1), '10:00'));
    S().refreshNow();
    expect(S().sugar.entries.filter((e) => e.dayKey === D1)).toHaveLength(1);
    expect(sugarDay(S().sugar, addDays(D1, 1)).total).toBe(0);
  });
});
