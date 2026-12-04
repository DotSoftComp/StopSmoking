import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureStore, resetStoreForTests, setClock, useApp } from '../src/store';
import { sanitizeJournal, V1_KEY } from '../src/db';
import { tsAtClock } from '../src/engine';

const TZ = 'Europe/Paris';
const D1 = '2026-05-04';
const at = (hhmm: string) => tsAtClock(D1, hhmm, 120, TZ);
const S = () => useApp.getState();
let n = 0;

function fakeStorage(init: Record<string, string> = {}) {
  const data = { ...init };
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) } as unknown as Storage;
}

async function open(dbName: string, onboard: boolean, storage: Storage = fakeStorage()) {
  resetStoreForTests();
  configureStore({ dbName, storage });
  setClock(() => at('10:00'));
  await S().init();
  if (onboard) S().completeOnboarding({ name: 'Léa', baseline: 20, planWeeks: 10, tz: TZ, installSalt: 'salt-robust' });
}

async function raw(dbName: string, fn: (db: Dexie) => Promise<void>) {
  const db = new Dexie(dbName);
  await db.open();
  try {
    await fn(db);
  } finally {
    db.close();
  }
}

beforeEach(() => setClock());

describe('lecture défensive de la base', () => {
  it('sanitizeJournal écarte les lignes illisibles sans toucher aux bonnes', () => {
    const good = { id: 'a', ts: at('09:00'), dayKey: D1, source: 'live' as const, createdAt: at('09:00') };
    const { journal, dropped } = sanitizeJournal({
      smokes: [good, { id: 'b', ts: 'x' } as never, null as never],
      days: [{ dayKey: D1, status: 'zzz' } as never],
      cravings: [],
      breathing: [],
      reviews: [],
    });
    // Une cigarette sans portion est lue comme une cigarette entière.
    expect(journal.smokes).toEqual([{ ...good, portion: 1 }]);
    expect(journal.days).toHaveLength(0);
    expect(dropped).toBe(3);
  });

  it('une ligne de cigarette abîmée est ignorée à l’ouverture, signalée, et n’empêche rien', async () => {
    const db = `robust-${++n}-${Math.random().toString(36).slice(2)}`;
    await open(db, true);
    const id = S().logSmoke();
    await S().flush();
    await raw(db, async (d) => {
      await d.table('smokes').put({ id: 'zz', ts: 'pas un nombre' });
    });
    await open(db, false);
    expect(S().ready).toBe(true);
    expect(S().journal.smokes.map((s) => s.id)).toEqual([id]);
    expect(S().storageWarning).toMatch(/abîmé/);
  });

  it('un profil illisible fait échouer l’ouverture avec une erreur claire (écran de secours), puis la réinitialisation répare', async () => {
    const db = `robust-${++n}-${Math.random().toString(36).slice(2)}`;
    await open(db, true);
    await S().flush();
    await raw(db, async (d) => {
      await d.table('profile').put({ id: 'me', name: 'X' });
    });
    resetStoreForTests();
    configureStore({ dbName: db, storage: fakeStorage() });
    await expect(S().init()).rejects.toThrow(/profil/);
    expect(S().ready).toBe(false);
    expect(S().error).toMatch(/profil/);
    // La réinitialisation (bouton de l'écran de secours) fonctionne même sans ouverture complète.
    await S().resetAll();
    await open(db, false);
    expect(S().ready).toBe(true);
    expect(S().profile).toBeNull();
  });

  it('un import (remplacer) fonctionne aussi depuis l’écran de secours (avant ready)', async () => {
    const dbA = `robust-${++n}-${Math.random().toString(36).slice(2)}`;
    await open(dbA, true);
    S().logSmoke();
    const exp = await S().exportBackup();
    const dbB = `robust-${++n}-${Math.random().toString(36).slice(2)}`;
    await open(dbB, true);
    await S().flush();
    await raw(dbB, async (d) => {
      await d.table('profile').put({ id: 'me', name: 'X' });
    });
    resetStoreForTests();
    configureStore({ dbName: dbB, storage: fakeStorage() });
    await expect(S().init()).rejects.toThrow();
    const rep = await S().importBackup(exp.json, 'replace');
    expect(rep.ok).toBe(true);
    await open(dbB, false);
    expect(S().profile?.name).toBe('Léa');
    expect(S().journal.smokes).toHaveLength(1);
  });

  it('les cigarettes migrées depuis l’ancienne version passent la lecture défensive', async () => {
    const st = fakeStorage({
      [V1_KEY]: JSON.stringify({
        smokes: [{ id: 'x', timestamp: at('09:00') }, { id: 'y', timestamp: at('11:00') }],
        settings: { initialDailyCount: 12, ultimateGoal: 0, reductionRate: 10, name: 'Zoé', minIntervalMinutes: 0 },
        setupComplete: true,
      }),
    });
    await open(`robust-${++n}-${Math.random().toString(36).slice(2)}`, false, st);
    expect(S().journal.smokes).toHaveLength(2);
    expect(S().storageWarning).toBeNull();
  });
});
