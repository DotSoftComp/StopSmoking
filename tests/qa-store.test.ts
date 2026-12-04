import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { StoreError, configureStore, resetStoreForTests, selectBackupDue, selectStats, selectToday, setClock, useApp } from '../src/store';
import { isProfile, newProfile, tsAtClock } from '../src/engine';

const TZ = 'Europe/Paris';
const D1 = '2026-05-04';
const at = (day: string, hhmm: string) => tsAtClock(day, hhmm, 120, TZ);
let n = 0;
const S = () => useApp.getState();

function fakeStorage() {
  const data: Record<string, string> = {};
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) } as unknown as Storage;
}

async function boot(opts: { dbName?: string; onboard?: boolean; clock?: number; firstDelay?: '5min' | '30min' | '60min' | 'long' | null } = {}) {
  resetStoreForTests();
  const dbName = opts.dbName ?? `qa-${++n}-${Math.random().toString(36).slice(2)}`;
  configureStore({ dbName, storage: fakeStorage() });
  setClock(() => opts.clock ?? at(D1, '10:00'));
  await S().init();
  if (opts.onboard !== false) S().completeOnboarding({ name: 'Léa', baseline: 20, planWeeks: 10, tz: TZ, installSalt: 'salt-qa', firstDelay: opts.firstDelay });
  return dbName;
}

beforeEach(() => setClock());

describe('délai avant la première cigarette (champ du profil)', () => {
  it('est mémorisé dans le profil, survit à une réouverture et à l’export/import', async () => {
    const db = await boot({ firstDelay: '30min' });
    expect(S().profile?.firstDelay).toBe('30min');
    await S().flush();
    const exp = await S().exportBackup();
    expect(exp.backup.data.profile?.firstDelay).toBe('30min');
    await boot({ dbName: db, onboard: false });
    expect(S().profile?.firstDelay).toBe('30min');
    await S().resetAll();
    const rep = await S().importBackup(exp.json, 'replace');
    expect(rep.ok).toBe(true);
    expect(S().profile?.firstDelay).toBe('30min');
  });

  it('est facultatif (profil sans champ valide), modifiable et effaçable', async () => {
    await boot();
    expect(S().profile?.firstDelay).toBeUndefined();
    expect(isProfile(S().profile)).toBe(true);
    expect(S().updateProfile({ firstDelay: '5min' })).toEqual({ ok: true });
    expect(S().profile?.firstDelay).toBe('5min');
    expect(S().updateProfile({ firstDelay: null })).toEqual({ ok: true });
    expect(S().profile?.firstDelay).toBeUndefined();
    expect(S().updateProfile({ firstDelay: 'jamais' as never }).ok).toBe(false);
  });

  it('une valeur inconnue est ignorée à la création et refusée à l’import', () => {
    const p = newProfile({ baseline: 10, tz: TZ, firstDelay: 'bof' as never }, at(D1, '10:00'));
    expect(p.firstDelay).toBeUndefined();
    expect(isProfile({ ...p, firstDelay: 'bof' })).toBe(false);
  });

  it('ne perturbe pas les stats', async () => {
    await boot({ firstDelay: '5min' });
    S().logSmoke({ ts: at(D1, '09:00') });
    const st = selectStats(S(), '30d', S().now);
    expect(st).toBeTruthy();
  });
});

describe('sauvegarde : date, rappel, stockage persistant', () => {
  it('la date de dernière sauvegarde vit dans la base (meta) et survit à une réouverture', async () => {
    const db = await boot();
    expect(S().lastBackupAt).toBeNull();
    S().markBackedUp(at(D1, '11:00'));
    await S().flush();
    await boot({ dbName: db, onboard: false });
    expect(S().lastBackupAt).toBe(at(D1, '11:00'));
  });

  it('un import (remplacer ou fusionner) ne perd pas la date de dernière sauvegarde', async () => {
    await boot();
    S().markBackedUp(at(D1, '11:00'));
    const exp = await S().exportBackup();
    await S().importBackup(exp.json, 'replace');
    expect(S().lastBackupAt).toBe(at(D1, '11:00'));
    await S().importBackup(exp.json, 'merge');
    expect(S().lastBackupAt).toBe(at(D1, '11:00'));
  });

  it('la réinitialisation efface aussi la date de sauvegarde', async () => {
    await boot();
    S().markBackedUp();
    await S().resetAll();
    expect(S().lastBackupAt).toBeNull();
  });

  it('rappel : seulement après plus de 7 jours d’usage et 14 jours sans sauvegarde', async () => {
    await boot();
    const base = { profile: S().profile, ready: true } as const;
    const day = (k: number) => at(D1, '10:00') + k * 86_400_000;
    expect(selectBackupDue({ ...base, lastBackupAt: null, backupSnoozeUntil: null }, day(3))).toBe(false);
    expect(selectBackupDue({ ...base, lastBackupAt: null, backupSnoozeUntil: null }, day(7))).toBe(false);
    expect(selectBackupDue({ ...base, lastBackupAt: null, backupSnoozeUntil: null }, day(9))).toBe(true);
    expect(selectBackupDue({ ...base, lastBackupAt: day(8), backupSnoozeUntil: null }, day(9))).toBe(false);
    expect(selectBackupDue({ ...base, lastBackupAt: day(8), backupSnoozeUntil: null }, day(23))).toBe(true);
    expect(selectBackupDue({ ...base, lastBackupAt: null, backupSnoozeUntil: day(12) }, day(10))).toBe(false);
    expect(selectBackupDue({ ...base, lastBackupAt: null, backupSnoozeUntil: day(12) }, day(13))).toBe(true);
    expect(selectBackupDue({ profile: null, ready: true, lastBackupAt: null, backupSnoozeUntil: null }, day(20))).toBe(false);
  });

  it('snoozeBackupReminder met le rappel en veille, markBackedUp le lève', async () => {
    await boot();
    S().snoozeBackupReminder(3);
    expect(S().backupSnoozeUntil).toBe(at(D1, '10:00') + 3 * 86_400_000);
    S().markBackedUp();
    expect(S().backupSnoozeUntil).toBeNull();
  });

  it('requestPersistence ne plante pas sans API de stockage (null) et mémorise la réponse sinon', async () => {
    await boot();
    expect(await S().requestPersistence()).toBeNull();
    const nav = globalThis.navigator as unknown as { storage?: unknown };
    Object.defineProperty(nav, 'storage', { configurable: true, value: { persist: async () => true, persisted: async () => true } });
    try {
      expect(await S().requestPersistence()).toBe(true);
      expect(S().persisted).toBe(true);
    } finally {
      Object.defineProperty(nav, 'storage', { configurable: true, value: undefined });
    }
  });
});

describe('déclencheur d’une envie modifiable après coup', () => {
  it('ajoute, change et efface le déclencheur d’une envie terminée', async () => {
    await boot();
    S().startCraving();
    const r = S().finishCraving('resisted', undefined, { durationSec: 120 });
    expect(S().journal.cravings[0].trigger).toBeUndefined();
    S().setCravingTrigger(r.cravingId, 'stress');
    expect(S().journal.cravings[0].trigger).toBe('stress');
    S().setCravingTrigger(r.cravingId, 'cafe');
    expect(S().journal.cravings[0].trigger).toBe('cafe');
    S().setCravingTrigger(r.cravingId, null);
    expect(S().journal.cravings[0].trigger).toBeUndefined();
    expect(() => S().setCravingTrigger('inconnue', 'cafe')).toThrowError(StoreError);
  });

  it('est persisté', async () => {
    const db = await boot();
    S().startCraving();
    const r = S().finishCraving('smoked', undefined, { durationSec: 90 });
    S().setCravingTrigger(r.cravingId, 'repas');
    await S().flush();
    await boot({ dbName: db, onboard: false });
    expect(S().journal.cravings.find((c) => c.id === r.cravingId)?.trigger).toBe('repas');
  });
});

describe('accueil : état utile après onboarding', () => {
  it('budget disponible dès le premier jour', async () => {
    await boot();
    const t = selectToday(S(), S().now)!;
    expect(t.budget).toBeGreaterThan(0);
    expect(t.count).toBe(0);
  });
});
