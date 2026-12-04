import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT,
  buildBackup,
  emptySnapshot,
  mergeCollections,
  mergeSnapshots,
  migrateFromLocalStorage,
  openRepo,
  parseV1,
  planWeeksFromRate,
  snapshotFromBackup,
  v1ToModel,
  validateBackup,
  V1_KEY,
  V1_MIGRATED_KEY,
  type Snapshot,
  type StorageLike,
} from '../src/db';
import { dayKeyOf, localToTs } from '../src/engine';
import { simulate } from './helpers/simulate';

let n = 0;
const dbName = () => `test-db-${++n}-${Math.random().toString(36).slice(2)}`;

function fakeStorage(init: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

function snapshotOfSim(seed = 1, days = 45): Snapshot {
  const r = simulate({ seed, days });
  return { profile: r.profile, collection: r.collection, journal: r.journal, meta: {} };
}

describe('Dexie', () => {
  it('écrit et relit un instantané complet, de façon transactionnelle', async () => {
    const repo = await openRepo({ dbName: dbName() });
    expect(repo.mode).toBe('idb');
    const snap = snapshotOfSim();
    await repo.replaceAll(snap);
    const back = await repo.load();
    expect(back.profile).toEqual(snap.profile);
    expect(back.collection).toEqual(snap.collection);
    expect(back.journal.smokes).toHaveLength(snap.journal.smokes.length);
    expect(back.journal.reviews).toHaveLength(snap.journal.reviews.length);
    // commit : put + delete + meta en une transaction
    const victim = snap.journal.smokes[0];
    await repo.commit({ smokes: { del: [victim.id], put: [{ ...snap.journal.smokes[1], trigger: 'cafe' }] }, meta: { x: 1 } });
    const after = await repo.load();
    expect(after.journal.smokes.find((s) => s.id === victim.id)).toBeUndefined();
    expect(after.journal.smokes.find((s) => s.id === snap.journal.smokes[1].id)?.trigger).toBe('cafe');
    expect(after.meta.x).toBe(1);
  });

  it('une transaction qui échoue n’écrit rien', async () => {
    const repo = await openRepo({ dbName: dbName() });
    await repo.replaceAll(emptySnapshot());
    // Ligne sans clé primaire valide : la transaction entière est annulée.
    await expect(
      repo.commit({ smokes: { put: [{ id: 'ok', ts: 1, dayKey: '2026-01-01', source: 'live' }, { id: undefined as unknown as string, ts: 1, dayKey: '2026-01-01', source: 'live' }] } }),
    ).rejects.toBeDefined();
    expect((await repo.load()).journal.smokes).toHaveLength(0);
  });

  it('repli en mémoire avec avertissement quand c’est demandé', async () => {
    const repo = await openRepo({ forceMemory: true });
    expect(repo.mode).toBe('memory');
    expect(repo.warning).toBeTruthy();
    await repo.commit({ smokes: { put: [{ id: 'a', ts: 1, dayKey: '2026-01-01', source: 'live' }] }, meta: { k: 'v' } });
    const s = await repo.load();
    expect(s.journal.smokes).toHaveLength(1);
    expect(s.meta.k).toBe('v');
    await repo.commit({ smokes: { del: ['a'] } });
    expect((await repo.load()).journal.smokes).toHaveLength(0);
  });
});

describe('migration depuis stop-smoking-v1', () => {
  const ts = (day: string, h: number, m: number) => localToTs(day, h * 60 + m, 'Europe/Paris');
  const v1 = {
    smokes: [
      { id: 'a1', timestamp: ts('2026-09-01', 9, 0) },
      { id: 'a2', timestamp: ts('2026-09-02', 1, 30) }, // 01:30 : appartient à la veille
      { id: 'a3', timestamp: ts('2026-09-02', 14, 0) },
      { id: 'a3', timestamp: ts('2026-09-02', 14, 0) }, // doublon d'id
      { id: 'bad', timestamp: 'oops' },
    ],
    settings: { initialDailyCount: 15, ultimateGoal: 2, reductionRate: 12, name: 'Léa', minIntervalMinutes: 45 },
    setupComplete: true,
  };

  it('convertit réglages et cigarettes (jour logique, ids déterministes)', () => {
    const parsed = parseV1(JSON.stringify(v1))!;
    expect(parsed.smokes).toHaveLength(4); // la ligne illisible est ignorée
    const m = v1ToModel(parsed, ts('2026-09-10', 12, 0), 'Europe/Paris');
    expect(m.profile.baseline).toBe(15);
    expect(m.profile.target).toBe(2);
    expect(m.profile.name).toBe('Léa');
    expect(m.profile.timerMode).toBe('regular');
    expect(m.profile.planWeeks).toBe(10);
    expect(m.profile.firstDay).toBe('2026-09-01');
    expect(m.smokes).toHaveLength(3); // le doublon d'id est écarté
    const byId = Object.fromEntries(m.smokes.map((s) => [s.id, s]));
    expect(byId['v1-a2'].dayKey).toBe('2026-09-01');
    expect(byId['v1-a3'].dayKey).toBe('2026-09-02');
    expect(planWeeksFromRate(20)).toBe(8);
    expect(planWeeksFromRate(5)).toBe(12);
  });

  it('migre une fois, sans rien supprimer, et marque la migration', async () => {
    const repo = await openRepo({ dbName: dbName() });
    const st = fakeStorage({ [V1_KEY]: JSON.stringify(v1) });
    const now = ts('2026-09-10', 12, 0);
    const first = await migrateFromLocalStorage(repo, st, now, 'Europe/Paris');
    expect(first).toEqual({ status: 'migrated', smokes: 3 });
    expect(st.data[V1_KEY]).toBe(JSON.stringify(v1)); // non destructif
    expect(JSON.parse(st.data[V1_MIGRATED_KEY]).status).toBe('migrated');
    const snap = await repo.load();
    expect(snap.profile?.name).toBe('Léa');
    expect(snap.journal.smokes).toHaveLength(3);
    expect(snap.meta.migratedV1).toBeDefined();
    // idempotent
    const second = await migrateFromLocalStorage(repo, st, now);
    expect(second.status).toBe('already');
    expect((await repo.load()).journal.smokes).toHaveLength(3);
    // même si la marque localStorage disparaît, la marque en base empêche de doubler
    delete st.data[V1_MIGRATED_KEY];
    expect((await migrateFromLocalStorage(repo, st, now)).status).toBe('already');
    expect((await repo.load()).journal.smokes).toHaveLength(3);
  });

  it('ne fait rien sans données, avec des données illisibles, ou n’écrase jamais un profil existant', async () => {
    const repo = await openRepo({ dbName: dbName() });
    expect((await migrateFromLocalStorage(repo, fakeStorage(), 1)).status).toBe('none');
    expect((await migrateFromLocalStorage(repo, fakeStorage({ [V1_KEY]: '{pas du json' }), 1)).status).toBe('none');
    expect((await migrateFromLocalStorage(repo, fakeStorage({ [V1_KEY]: JSON.stringify({ smokes: [], settings: {}, setupComplete: false }) }), 1)).status).toBe('none');
    expect((await migrateFromLocalStorage(repo, undefined, 1)).status).toBe('none');
    const existing = snapshotOfSim(2, 5);
    const repo2 = await openRepo({ dbName: dbName() });
    await repo2.replaceAll(existing);
    const r = await migrateFromLocalStorage(repo2, fakeStorage({ [V1_KEY]: JSON.stringify(v1) }), ts('2026-09-10', 12, 0));
    expect(r.status).toBe('skipped');
    expect((await repo2.load()).profile).toEqual(existing.profile);
  });
});

describe('sauvegarde JSON', () => {
  const snap = snapshotOfSim(4, 60);
  const file = JSON.parse(JSON.stringify(buildBackup(snap, Date.now(), '1.0.0')));

  it('un export valide se relit à l’identique (remplacer)', async () => {
    const v = validateBackup(JSON.stringify(file));
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.backup.format).toBe(BACKUP_FORMAT);
    const repo = await openRepo({ dbName: dbName() });
    await repo.replaceAll(snapshotFromBackup(v.backup));
    const back = await repo.load();
    expect(back.collection).toEqual(snap.collection);
    expect(back.profile).toEqual(snap.profile);
    expect(back.journal.smokes).toHaveLength(snap.journal.smokes.length);
  });

  const bad: Array<[string, (f: Record<string, any>) => unknown]> = [
    ['pas du JSON', () => '{ceci n’est pas du json'],
    ['autre application', (f) => ({ ...f, app: 'autre' })],
    ['version plus récente', (f) => ({ ...f, format: 99 })],
    ['cigarette sans id', (f) => ({ ...f, data: { ...f.data, smokes: [{ ts: 1, dayKey: '2026-01-01', source: 'live' }] } })],
    ['jour invalide', (f) => ({ ...f, data: { ...f.data, smokes: [{ id: 'a', ts: 1, dayKey: '2026-13-45', source: 'live' }] } })],
    ['ids en double', (f) => ({ ...f, data: { ...f.data, smokes: [f.data.smokes[0], f.data.smokes[0]] } })],
    ['profil invalide', (f) => ({ ...f, data: { ...f.data, profile: { id: 'me' } } })],
    ['collection invalide', (f) => ({ ...f, data: { ...f.data, collection: { schemaVersion: 1 } } })],
    ['collection sans profil', (f) => ({ ...f, data: { ...f.data, profile: null } })],
    ['liste manquante', (f) => ({ ...f, data: { ...f.data, reviews: 'oups' } })],
  ];
  it.each(bad)('rejette un fichier invalide : %s', (_name, mutate) => {
    const r = validateBackup(mutate(JSON.parse(JSON.stringify(file))));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
  });

  it('fusion : union des lignes, créatures à la date la plus ancienne, maximum des crédits', () => {
    const a = snapshotOfSim(6, 40);
    const bFile = JSON.parse(JSON.stringify(buildBackup(snapshotOfSim(6, 70), Date.now(), '1.0.0')));
    const v = validateBackup(bFile);
    if (!v.ok) throw new Error('invalide');
    const merged = mergeSnapshots(a, v.backup);
    expect(merged.journal.smokes.length).toBeGreaterThanOrEqual(a.journal.smokes.length);
    expect(merged.profile).toEqual(a.profile); // le profil local est conservé
    const mc = merged.collection!;
    for (const id of Object.keys(a.collection!.creatures)) expect(mc.creatures[id]).toBeDefined();
    for (const id of Object.keys(v.backup.data.collection!.creatures)) expect(mc.creatures[id]).toBeDefined();
    for (const [k, c] of Object.entries(a.collection!.days)) expect(mc.days[k].heat).toBeGreaterThanOrEqual(c.heat);
    expect(mc.stepMax).toBeGreaterThanOrEqual(a.collection!.stepMax);
    // idempotent
    const twice = mergeSnapshots(merged, v.backup);
    expect(twice.collection!.creatures).toEqual(mc.creatures);
    expect(twice.journal.smokes).toHaveLength(merged.journal.smokes.length);
    // la fusion de collections garde la date la plus ancienne d'une créature
    const early = structuredClone(a.collection!);
    const late = structuredClone(a.collection!);
    const cid = Object.keys(early.creatures)[0];
    late.creatures[cid].unlockedAt = early.creatures[cid].unlockedAt - 1000;
    late.creatures[cid].unlockedOn = '2020-01-01';
    expect(mergeCollections(early, late).creatures[cid].unlockedOn).toBe('2020-01-01');
  });

  it('jour logique conservé à l’import (dayKey figés)', () => {
    const s = snap.journal.smokes[0];
    expect(s.dayKey).toBe(dayKeyOf(s.ts, snap.profile!.cutoffMin, snap.profile!.tz));
  });
});
