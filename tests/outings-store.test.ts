import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT,
  DB_SCHEMA_VERSION,
  buildBackup,
  emptySnapshot,
  mergeSnapshots,
  openRepo,
  snapshotFromBackup,
  validateBackup,
  wellbeingOf,
  type Snapshot,
} from '../src/db';
import { OUTING_LIBRARY, addDays, emptyWellbeing, tsAtClock, type DayKey } from '../src/engine';
import {
  StoreError,
  configureStore,
  resetStoreForTests,
  selectCheckin,
  selectLadder,
  selectOutingPlan,
  selectOutingStats,
  selectToday,
  setClock,
  useApp,
} from '../src/store';
import { simulate } from './helpers/simulate';
import { acquire, checkin, episode, item, ladder5, outing, wellbeing } from './helpers/outings';

const TZ = 'Europe/Paris';
const D1 = '2026-05-04';
const at = (day: string, hhmm: string) => tsAtClock(day, hhmm, 120, TZ);
let n = 0;
const newName = () => `outings-${++n}-${Math.random().toString(36).slice(2)}`;
const S = () => useApp.getState();

function fakeStorage(): Storage {
  const data: Record<string, string> = {};
  return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) } as unknown as Storage;
}

async function boot(opts: { dbName?: string; clock?: number; onboard?: boolean } = {}) {
  resetStoreForTests();
  const dbName = opts.dbName ?? newName();
  configureStore({ dbName, storage: fakeStorage() });
  setClock(() => opts.clock ?? at(D1, '10:00'));
  await S().init();
  if (opts.onboard !== false && !S().profile) S().completeOnboarding({ name: 'Léa', baseline: 20, planWeeks: 10, tz: TZ, installSalt: 'salt-out' });
  return dbName;
}

beforeEach(() => setClock());

// ───────────────────────── migration depuis la base actuelle (schéma v2) ─────────────────────────

/** La base telle qu'elle est installée aujourd'hui sur l'appareil : schéma v2, sans aucune table du module Sorties. */
class InstalledDB extends Dexie {
  constructor(name: string) {
    super(name);
    const stores = { profile: 'id', smokes: 'id, dayKey, ts', days: 'dayKey', cravings: 'id, dayKey', breathing: 'id, dayKey', reviews: 'dayKey', collection: 'id', meta: 'key' };
    this.version(1).stores(stores);
    this.version(2).stores(stores);
  }
}

describe('migration additive v2 → v3', () => {
  it('une base existante (cigarettes, profil, collection) s’ouvre sans perdre une seule ligne', async () => {
    const r = simulate({ seed: 7, days: 40 });
    const name = newName();
    const old = new InstalledDB(name);
    await old.open();
    expect(old.verno).toBe(2);
    await old.table('profile').put(r.profile);
    await old.table('collection').put({ ...r.collection, id: 'main' });
    await old.table('smokes').bulkPut(r.journal.smokes);
    await old.table('days').bulkPut(r.journal.days);
    await old.table('cravings').bulkPut(r.journal.cravings);
    await old.table('breathing').bulkPut(r.journal.breathing);
    await old.table('reviews').bulkPut(r.journal.reviews);
    await old.table('meta').put({ key: 'lastBackupAt', value: 1234 });
    expect(await old.table('smokes').count()).toBeGreaterThan(50);
    old.close();

    const repo = await openRepo({ dbName: name });
    expect(repo.mode).toBe('idb');
    const snap = await repo.load();
    expect(snap.profile).toEqual(r.profile);
    const { id: _id, ...col } = { ...r.collection, id: 'main' };
    void _id;
    expect(snap.collection).toEqual(col);
    const byId = <T extends { id: string }>(a: T[]) => [...a].sort((x, y) => (x.id < y.id ? -1 : 1));
    expect(byId(snap.journal.smokes)).toEqual(byId(r.journal.smokes));
    expect(byId(snap.journal.cravings)).toEqual(byId(r.journal.cravings));
    expect(byId(snap.journal.breathing)).toEqual(byId(r.journal.breathing));
    expect(snap.journal.reviews).toHaveLength(r.journal.reviews.length);
    expect(snap.journal.days).toHaveLength(r.journal.days.length);
    expect(snap.meta.lastBackupAt).toBe(1234);
    // le module est simplement vide
    expect(wellbeingOf(snap)).toEqual(emptyWellbeing());
    expect(DB_SCHEMA_VERSION).toBe(3);
  });

  it('le module s’écrit ensuite dans de nouvelles tables, et rien d’ancien n’est touché', async () => {
    const r = simulate({ seed: 8, days: 20 });
    const name = newName();
    const old = new InstalledDB(name);
    await old.open();
    await old.table('profile').put(r.profile);
    await old.table('smokes').bulkPut(r.journal.smokes);
    old.close();

    const repo = await openRepo({ dbName: name });
    const l = ladder5();
    const o = outing(l[0], { day: D1 });
    await repo.commit({ ladder: { put: l }, outings: { put: [o] }, episodes: { put: [episode(D1, 5)] }, checkins: { put: [checkin(D1, 3)] }, settings: { introSeenAt: 99, cardHidden: true } });
    const again = await openRepo({ dbName: name });
    const snap = await again.load();
    expect(snap.journal.smokes).toHaveLength(r.journal.smokes.length);
    expect(snap.profile).toEqual(r.profile);
    const w = wellbeingOf(snap);
    expect(w.ladder).toHaveLength(5);
    expect(w.outings).toEqual([o]);
    expect(w.episodes).toHaveLength(1);
    expect(w.checkins).toHaveLength(1);
    expect(w.settings).toEqual({ introSeenAt: 99, cardHidden: true });
    expect(snap.meta['wellbeing.settings']).toBeUndefined();
  });

  it('le store ouvre une base existante : profil, cigarettes et collection intacts, module vide', async () => {
    const r = simulate({ seed: 9, days: 30 });
    const name = newName();
    const old = new InstalledDB(name);
    await old.open();
    await old.table('profile').put(r.profile);
    await old.table('collection').put({ ...r.collection, id: 'main' });
    await old.table('smokes').bulkPut(r.journal.smokes);
    await old.table('days').bulkPut(r.journal.days);
    await old.table('reviews').bulkPut(r.journal.reviews);
    old.close();
    resetStoreForTests();
    configureStore({ dbName: name, storage: fakeStorage() });
    setClock(() => at(addDays(D1, 40), '10:00'));
    await S().init();
    expect(S().ready).toBe(true);
    expect(S().profile?.id).toBe('me');
    expect(S().journal.smokes).toHaveLength(r.journal.smokes.length);
    expect(Object.keys(S().collection!.creatures).length).toBeGreaterThanOrEqual(Object.keys(r.collection.creatures).length);
    expect(S().wellbeing).toEqual(emptyWellbeing());
    expect(S().storageWarning).toBeNull();
    expect(selectToday(S(), S().now)).not.toBeNull();
  });

  it('un instantané d’avant la v3 (sans module) se lit comme un module vide', () => {
    const snap: Snapshot = { profile: null, collection: null, journal: emptySnapshot().journal, meta: {} };
    expect(wellbeingOf(snap)).toEqual(emptyWellbeing());
  });
});

// ───────────────────────── sauvegardes ─────────────────────────

describe('sauvegardes : anciens et nouveaux formats', () => {
  const l = ladder5();
  const rich = (): Snapshot => {
    const r = simulate({ seed: 3, days: 30 });
    return {
      profile: r.profile,
      collection: r.collection,
      journal: r.journal,
      wellbeing: wellbeing({
        ladder: l,
        outings: [...acquire(l[0], D1, addDays(D1, 1)), outing(l[1], { day: addDays(D1, 2), outcome: 'tentee', peak: null })],
        episodes: [episode(D1, 6)],
        carnet: [{ id: 'c1', dayKey: D1, ts: 5, mood: 3, text: 'Une page', promptId: 'victoire', keywords: ['marché'], updatedAt: 5 }],
        checkins: [checkin(D1, 2)],
        settings: { introSeenAt: 12 },
      }),
      meta: {},
    };
  };

  it('le format courant est 3 et contient tout le module', () => {
    expect(BACKUP_FORMAT).toBe(3);
    const file = JSON.parse(JSON.stringify(buildBackup(rich(), Date.now(), '1.1.0')));
    expect(file.format).toBe(3);
    expect(file.data.wellbeing.ladder).toHaveLength(5);
    expect(file.data.wellbeing.outings).toHaveLength(3);
    expect(file.data.wellbeing.carnet[0].text).toBe('Une page');
  });

  it('aller-retour exact : export → validation → instantané', () => {
    const snap = rich();
    const v = validateBackup(JSON.stringify(buildBackup(snap, Date.now(), '1.1.0')));
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    const back = snapshotFromBackup(v.backup);
    expect(back.wellbeing).toEqual(snap.wellbeing);
    expect(back.profile).toEqual(snap.profile);
  });

  it('un fichier de format 2 (avant les sorties) s’importe toujours : module vide, rien d’autre ne change', () => {
    const snap = rich();
    const file = JSON.parse(JSON.stringify(buildBackup(snap, Date.now(), '1.0.0')));
    file.format = 2;
    file.schemaVersion = 2;
    delete file.data.wellbeing;
    const v = validateBackup(file);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.backup.format).toBe(2);
    expect(v.backup.data.wellbeing).toEqual(emptyWellbeing());
    expect(v.backup.data.smokes).toHaveLength(snap.journal.smokes.length);
    // fusion avec un module existant : on ne perd pas ce qui est déjà là
    const merged = mergeSnapshots(rich(), v.backup);
    expect(wellbeingOf(merged).ladder).toHaveLength(5);
    expect(wellbeingOf(merged).outings).toHaveLength(3);
    // remplacement : le fichier ancien ne connaît pas le module
    expect(wellbeingOf(snapshotFromBackup(v.backup))).toEqual(emptyWellbeing());
  });

  it('un fichier de format 3 sans module (exporté avant d’avoir ouvert Sorties) est valide', () => {
    const file = JSON.parse(JSON.stringify(buildBackup({ ...rich(), wellbeing: emptyWellbeing() }, 1, '1.1.0')));
    expect(validateBackup(file).ok).toBe(true);
    delete file.data.wellbeing;
    expect(validateBackup(file).ok).toBe(true);
  });

  it('un module abîmé est refusé en entier : rien n’est modifié, les erreurs sont lisibles', () => {
    const file = JSON.parse(JSON.stringify(buildBackup(rich(), 1, '1.1.0')));
    file.data.wellbeing.outings[1].peak = 42;
    file.data.wellbeing.episodes[0].symptoms = ['feu'];
    const v = validateBackup(file);
    expect(v.ok).toBe(false);
    if (v.ok) return;
    expect(v.errors.join(' ')).toMatch(/wellbeing\.outings\[1\]/);
    expect(v.errors.join(' ')).toMatch(/wellbeing\.episodes\[0\]/);
    const dup = JSON.parse(JSON.stringify(buildBackup(rich(), 1, '1.1.0')));
    dup.data.wellbeing.ladder.push(dup.data.wellbeing.ladder[0]);
    expect(validateBackup(dup).ok).toBe(false);
    const notList = JSON.parse(JSON.stringify(buildBackup(rich(), 1, '1.1.0')));
    notList.data.wellbeing.carnet = 'oups';
    expect(validateBackup(notList).ok).toBe(false);
    expect(validateBackup({ ...JSON.parse(JSON.stringify(buildBackup(rich(), 1, '1.1.0'))), format: BACKUP_FORMAT + 1 }).ok).toBe(false);
  });

  it('les crédits de collection anciens (sans champs de sorties) restent valides', () => {
    const snap = rich();
    const v = validateBackup(buildBackup(snap, 1, 'x'));
    expect(v.ok).toBe(true);
  });

  it('le registre de crédits se fusionne par maximum, sorties comprises', async () => {
    const { mergeCollections } = await import('../src/db');
    const r = simulate({ seed: 4, days: 20 });
    const a = JSON.parse(JSON.stringify(r.collection));
    const b = JSON.parse(JSON.stringify(r.collection));
    const k = Object.keys(a.days)[0];
    a.days[k].outingsAttempted = 1;
    b.days[k].outingsAttempted = 3;
    b.days[k].outingsDone = 2;
    const m = mergeCollections(a, b);
    expect(m.days[k].outingsAttempted).toBe(3);
    expect(m.days[k].outingsDone).toBe(2);
  });
});

// ───────────────────────── actions du store ─────────────────────────

describe('store : échelle', () => {
  it('ajoute des modèles de la bibliothèque, classés par difficulté, sans doublon', async () => {
    await boot();
    const added = S().addLadderTemplates(['seuil', 'supermarche-creux', 'boulangerie', 'seuil', 'inconnu']);
    expect(added.map((x) => x.templateId)).toEqual(['seuil', 'boulangerie', 'supermarche-creux']);
    const l = selectLadder(S().wellbeing).rungs.map((r) => r.item);
    expect(l.map((x) => x.difficulty)).toEqual([1, 4, 5]);
    expect(l.map((x) => x.order)).toEqual([0, 1, 2]);
    expect(S().addLadderTemplates(['seuil'])).toEqual([]);
    expect(OUTING_LIBRARY.length).toBeGreaterThan(30);
  });

  it('crée une situation sur mesure, la place par difficulté et valide le nom', async () => {
    await boot();
    S().addLadderTemplates(['seuil', 'restaurant']);
    const mine = S().addLadderItem({ name: '  Chez ma sœur  ', difficulty: 3, accompanied: true, place: 'autre', detail: 'Le dimanche' });
    expect(mine.name).toBe('Chez ma sœur');
    expect(mine.accompanied).toBe(true);
    expect(selectLadder(S().wellbeing).rungs.map((r) => r.item.name)).toEqual(['Devant ma porte', 'Chez ma sœur', 'Restaurant']);
    expect(() => S().addLadderItem({ name: '   ', difficulty: 3 })).toThrow(StoreError);
    expect(S().addLadderItem({ name: 'Trop haut', difficulty: 99 }).difficulty).toBe(10);
  });

  it('ajuste la difficulté, réorganise, saute, déclare à l’aise, supprime avec annulation', async () => {
    await boot();
    const [a, b, c] = S().addLadderTemplates(['seuil', 'boulangerie', 'restaurant']);
    S().updateLadderItem(b.id, { difficulty: 6, name: 'Boulangerie du coin' });
    expect(S().wellbeing.ladder.find((x) => x.id === b.id)).toMatchObject({ difficulty: 6, name: 'Boulangerie du coin' });
    S().moveLadderItem(c.id, -1);
    expect(selectLadder(S().wellbeing).rungs.map((r) => r.item.id)).toEqual([a.id, c.id, b.id]);
    S().moveLadderItem(a.id, -1); // déjà en haut : rien
    S().updateLadderItem(c.id, { status: 'skipped' });
    expect(selectLadder(S().wellbeing).rungs.find((r) => r.item.id === c.id)?.state).toBe('sautee');
    S().updateLadderItem(a.id, { status: 'mastered' });
    expect(selectLadder(S().wellbeing).level).toBe(1);
    S().sortLadderByDifficulty();
    expect(selectLadder(S().wellbeing).rungs.map((r) => r.item.id)).toEqual([a.id, b.id, c.id]);

    const removed = S().removeLadderItem(b.id)!;
    expect(S().wellbeing.ladder).toHaveLength(2);
    S().restoreLadderItem(removed);
    expect(S().wellbeing.ladder).toHaveLength(3);
    expect(S().wellbeing.ladder.map((x) => x.order).sort()).toEqual([0, 1, 2]);
    expect(S().removeLadderItem('nope')).toBeNull();
    expect(() => S().updateLadderItem('nope', { difficulty: 1 })).toThrow(StoreError);
  });

  it('tout survit à un redémarrage', async () => {
    const name = await boot();
    const [a] = S().addLadderTemplates(['seuil', 'boulangerie']);
    S().updateLadderItem(a.id, { difficulty: 2 });
    await S().flush();
    await boot({ dbName: name });
    expect(S().wellbeing.ladder).toHaveLength(2);
    expect(S().wellbeing.ladder.find((x) => x.id === a.id)?.difficulty).toBe(2);
  });
});

describe('store : une sortie de bout en bout', () => {
  it('avant → pendant → après, avec chaleur, quête et lien de cigarette', async () => {
    const name = await boot();
    const [a] = S().addLadderTemplates(['seuil', 'tour-immeuble']);
    let t = at(D1, '10:00');
    setClock(() => t);
    const id = S().prepareOuting({ itemId: a.id });
    expect(S().prepareOuting({ itemId: a.id })).toBe(id); // reprise de la même préparation
    S().updateOuting(id, { anxietyBefore: 6, goal: 'Rester une minute sur le seuil', accompanied: false });
    t = at(D1, '10:05');
    S().beginOuting(id);
    expect(S().wellbeing.outings[0].startedAt).toBe(t);
    S().noteSos(id);
    t = at(D1, '10:20');
    S().endOuting(id);
    const o = S().finishOuting(id, 'faite', { peak: 7, anxietyEnd: 2, helped: ['respiration', 'ancrage', 'respiration'], mood: 4, note: 'Plus facile que prévu' });
    expect(o).toMatchObject({ outcome: 'faite', durationSec: 900, peak: 7, anxietyEnd: 2, sos: 1, helped: ['respiration', 'ancrage'], goal: 'Rester une minute sur le seuil' });
    // la sortie rapporte de la chaleur d'œuf, même sans autre geste
    expect(S().collection!.days[S().journal.smokes[0]?.dayKey ?? D1]?.outingsAttempted ?? 1).toBeGreaterThanOrEqual(1);
    expect(S().collection!.days[D1].outingsAttempted).toBe(1);
    expect(S().collection!.days[D1].heat).toBeGreaterThanOrEqual(2);
    await S().flush();
    await boot({ dbName: name });
    expect(S().wellbeing.outings).toHaveLength(1);
    expect(S().wellbeing.outings[0].helped).toEqual(['respiration', 'ancrage']);
  });

  it('une sortie tentée ou remise à plus tard sans être partie est possible, sans pénalité', async () => {
    await boot();
    const [a] = S().addLadderTemplates(['seuil']);
    const id = S().prepareOuting({ itemId: a.id });
    const o = S().finishOuting(id, 'tentee', { anxietyBefore: 8 });
    expect(o.outcome).toBe('tentee');
    expect(o.startedAt).toBeUndefined();
    const id2 = S().prepareOuting({ label: 'Marché' });
    expect(S().finishOuting(id2, 'reportee').outcome).toBe('reportee');
    expect(S().collection!.days[D1].outingsAttempted).toBe(1);
    expect(() => S().finishOuting(id, 'nimporte' as never)).toThrow(StoreError);
    expect(() => S().updateOuting('nope', {})).toThrow(StoreError);
  });

  it('suppression avec annulation', async () => {
    await boot();
    const id = S().prepareOuting({ label: 'Pharmacie' });
    S().finishOuting(id, 'faite', { peak: 3 });
    const gone = S().deleteOuting(id)!;
    expect(S().wellbeing.outings).toHaveLength(0);
    S().restoreOuting(gone);
    expect(S().wellbeing.outings).toHaveLength(1);
  });

  it('les valeurs hors échelle sont ramenées entre 0 et 10, le texte est nettoyé', async () => {
    await boot();
    const id = S().prepareOuting({ label: 'Parc' });
    S().updateOuting(id, { anxietyBefore: 14.4, peak: -3, goal: '   ', note: ` ${'x'.repeat(900)} ` });
    const o = S().wellbeing.outings[0];
    expect(o.anxietyBefore).toBe(10);
    expect(o.peak).toBe(0);
    expect(o.goal).toBeUndefined();
    expect(o.note?.length).toBe(500);
  });
});

describe('store : épisodes, carnet, check-in, réglages', () => {
  it('note un épisode en quelques secondes et le supprime avec annulation', async () => {
    await boot();
    const id = S().logEpisode({ intensity: 7.2, symptoms: ['palpitations', 'souffle', 'palpitations', 'feu' as never], place: 'magasin', trigger: 'foule', durationMin: 10 });
    const e = S().wellbeing.episodes[0];
    expect(e).toMatchObject({ id, intensity: 7, symptoms: ['palpitations', 'souffle'], place: 'magasin', trigger: 'foule', durationMin: 10 });
    expect(() => S().logEpisode({ intensity: 3, ts: S().now + 3_600_000 })).toThrow(StoreError);
    const gone = S().deleteEpisode(id)!;
    S().restoreEpisode(gone);
    expect(S().wellbeing.episodes).toHaveLength(1);
  });

  it('carnet : enregistre, modifie, supprime avec annulation ; le brouillon survit au redémarrage', async () => {
    const name = await boot();
    S().setCarnetDraft({ text: 'Je commence à écrire…', mood: 3, promptId: 'victoire', keywords: ['Marché', 'marché'] });
    expect(S().carnetDraft).toMatchObject({ text: 'Je commence à écrire…', keywords: ['marché'] });
    await S().flush();
    await boot({ dbName: name });
    expect(S().carnetDraft?.text).toBe('Je commence à écrire…');
    const e = S().saveCarnetEntry({ text: '  Aujourd’hui, j’ai osé.  ', mood: 4, promptId: 'victoire', keywords: ['Marché'] });
    expect(e.text).toBe('Aujourd’hui, j’ai osé.');
    expect(S().carnetDraft).toBeNull(); // le brouillon est consommé
    const edited = S().saveCarnetEntry({ id: e.id, text: 'Aujourd’hui, j’ai osé. Et ça va.' });
    expect(edited.id).toBe(e.id);
    expect(edited.mood).toBe(4);
    expect(edited.ts).toBe(e.ts);
    expect(S().wellbeing.carnet).toHaveLength(1);
    expect(() => S().saveCarnetEntry({ text: '   ' })).toThrow(StoreError);
    const gone = S().deleteCarnetEntry(e.id)!;
    S().restoreCarnetEntry(gone);
    expect(S().wellbeing.carnet).toHaveLength(1);
    S().setCarnetDraft(null);
    expect(S().carnetDraft).toBeNull();
    S().setCarnetDraft({ text: '   ', mood: null, keywords: [] });
    expect(S().carnetDraft).toBeNull(); // un brouillon vide n'est pas gardé
  });

  it('check-in du matin, « pas aujourd’hui » et reprise le lendemain', async () => {
    await boot();
    expect(selectCheckin(S(), S().now)).toBeNull();
    S().setCheckin({ feeling: 4 });
    expect(selectCheckin(S(), S().now)).toMatchObject({ feeling: 4, badDay: false });
    S().setCheckin({ badDay: true });
    expect(selectCheckin(S(), S().now)).toMatchObject({ feeling: 4, badDay: true });
    S().setCheckin({ badDay: false, feeling: null });
    expect(selectCheckin(S(), S().now)).toMatchObject({ feeling: null, badDay: false });
    setClock(() => at(addDays(D1, 1), '09:00'));
    S().refreshNow();
    expect(selectCheckin(S(), S().now)).toBeNull();
    expect(S().wellbeing.checkins).toHaveLength(1);
  });

  it('première ouverture, carte masquable, « autre idée » par jour', async () => {
    await boot();
    expect(S().wellbeing.settings.introSeenAt).toBeUndefined();
    S().markOutingsIntroSeen();
    const seen = S().wellbeing.settings.introSeenAt;
    expect(seen).toBeDefined();
    S().markOutingsIntroSeen();
    expect(S().wellbeing.settings.introSeenAt).toBe(seen);
    S().setOutingsCardHidden(true);
    expect(S().wellbeing.settings.cardHidden).toBe(true);
    S().setOutingsCardHidden(false);
    expect(S().wellbeing.settings.cardHidden).toBeUndefined();
    S().anotherIdea('gentle');
    S().anotherIdea('gentle');
    S().anotherIdea('home');
    expect(S().wellbeing.settings.ideas).toEqual({ dayKey: D1, gentle: 2, step: 0, home: 1 });
    setClock(() => at(addDays(D1, 1), '09:00'));
    S().anotherIdea('step');
    expect(S().wellbeing.settings.ideas).toEqual({ dayKey: addDays(D1, 1), gentle: 0, step: 1, home: 0 });
  });

  it('les actions exigent une inscription faite', async () => {
    await boot({ onboard: false });
    expect(() => S().setCheckin({ feeling: 3 })).toThrow(StoreError);
    expect(selectOutingPlan(S(), S().now)).toBeNull();
    expect(selectOutingStats(S(), S().now)).toBeNull();
  });
});

describe('store : suggestion du jour et statistiques branchées', () => {
  it('le plan suit l’historique, le check-in et « autre idée »', async () => {
    await boot({ clock: at(addDays(D1, 10), '09:00') });
    const added = S().addLadderTemplates(['seuil', 'tour-immeuble', 'boulangerie']);
    for (const [day, hhmm, it_, peak] of [[addDays(D1, 6), '10:00', added[0], 3], [addDays(D1, 7), '10:00', added[0], 4]] as Array<[DayKey, string, (typeof added)[number], number]>) {
      setClock(() => at(day, hhmm));
      const id = S().prepareOuting({ itemId: it_.id });
      S().beginOuting(id);
      S().endOuting(id);
      S().finishOuting(id, 'faite', { peak, anxietyBefore: 5 });
    }
    setClock(() => at(addDays(D1, 10), '09:00'));
    S().refreshNow();
    let plan = selectOutingPlan(S(), S().now)!;
    expect(plan.suggestions.map((s) => s.kind)).toEqual(['gentle', 'step', 'home']);
    expect(plan.suggestions[1].itemId).toBe(added[1].id);
    S().setCheckin({ feeling: 1 });
    plan = selectOutingPlan(S(), S().now)!;
    expect(plan.suggestions.every((s) => s.kind === 'home')).toBe(true);
    S().setCheckin({ feeling: 5, badDay: true });
    expect(selectOutingPlan(S(), S().now)!.suggestions.every((s) => s.kind === 'home')).toBe(true);
    S().setCheckin({ feeling: 5, badDay: false });
    const homeBefore = selectOutingPlan(S(), S().now)!.suggestions.find((s) => s.kind === 'home')!.homeId;
    S().anotherIdea('home');
    expect(selectOutingPlan(S(), S().now)!.suggestions.find((s) => s.kind === 'home')!.homeId).not.toBe(homeBefore);
    const stats = selectOutingStats(S(), S().now)!;
    expect(stats.attempted).toBe(2);
  });
});

describe('store : sauvegarde complète du module', () => {
  it('export → effacer → importer : tout revient, y compris les réglages', async () => {
    await boot();
    const added = S().addLadderTemplates(['seuil', 'boulangerie']);
    const id = S().prepareOuting({ itemId: added[0].id });
    S().finishOuting(id, 'faite', { peak: 4, anxietyBefore: 6, helped: ['musique'] });
    S().logEpisode({ intensity: 5, symptoms: ['sueurs'] });
    S().saveCarnetEntry({ text: 'Une page' });
    S().setCheckin({ feeling: 3 });
    S().markOutingsIntroSeen();
    S().setOutingsCardHidden(true);
    const before = JSON.parse(JSON.stringify(S().wellbeing));
    const out = await S().exportBackup();
    expect(out.backup.format).toBe(3);
    expect(out.backup.data.wellbeing.outings).toHaveLength(1);
    await S().resetAll();
    expect(S().wellbeing).toEqual(emptyWellbeing());
    // remplacer : la base est vidée puis reconstruite depuis le fichier
    await boot({ onboard: false });
    const res = await S().importBackup(out.json, 'replace');
    expect(res.ok).toBe(true);
    expect(res.counts).toMatchObject({ outings: 1, episodes: 1, carnet: 1, ladder: 2 });
    expect(S().wellbeing).toEqual(before);
    expect(S().collection!.days[D1].outingsAttempted).toBe(1);
  });

  it('fusionner un fichier ancien dans une base qui a déjà un module ne perd rien', async () => {
    await boot();
    S().addLadderTemplates(['seuil']);
    const out = await S().exportBackup();
    const old = JSON.parse(out.json);
    old.format = 2;
    delete old.data.wellbeing;
    const res = await S().importBackup(old, 'merge');
    expect(res.ok).toBe(true);
    expect(S().wellbeing.ladder).toHaveLength(1);
  });

  it('un fichier abîmé n’écrit rien', async () => {
    await boot();
    S().addLadderTemplates(['seuil']);
    const out = await S().exportBackup();
    const bad = JSON.parse(out.json);
    bad.data.wellbeing.ladder[0].difficulty = 50;
    const res = await S().importBackup(bad, 'replace');
    expect(res.ok).toBe(false);
    expect(S().wellbeing.ladder).toHaveLength(1);
    expect(S().wellbeing.ladder[0].difficulty).not.toBe(50);
  });

  it('les lignes abîmées de la base sont ignorées à l’ouverture, avec un avertissement', async () => {
    const name = await boot();
    S().addLadderTemplates(['seuil']);
    await S().flush();
    const raw = new Dexie(name);
    raw.version(3).stores({ profile: 'id', smokes: 'id, dayKey, ts', days: 'dayKey', cravings: 'id, dayKey', breathing: 'id, dayKey', reviews: 'dayKey', collection: 'id', meta: 'key', ladder: 'id, order', outings: 'id, dayKey, ts', episodes: 'id, dayKey, ts', carnet: 'id, dayKey, ts', checkins: 'dayKey' });
    await raw.open();
    await raw.table('outings').put({ id: 'bad', nonsense: true });
    raw.close();
    await boot({ dbName: name });
    expect(S().ready).toBe(true);
    expect(S().wellbeing.outings).toEqual([]);
    expect(S().wellbeing.ladder).toHaveLength(1);
    expect(S().storageWarning).toMatch(/abîmé/);
  });
});

describe('repli en mémoire', () => {
  it('le module fonctionne aussi sans IndexedDB', async () => {
    resetStoreForTests();
    configureStore({ forceMemory: true, storage: fakeStorage() });
    setClock(() => at(D1, '10:00'));
    await S().init();
    S().completeOnboarding({ name: 'Léa', baseline: 20, planWeeks: 10, tz: TZ, installSalt: 'salt-mem' });
    S().addLadderTemplates(['seuil']);
    S().logEpisode({ intensity: 2 });
    S().setCheckin({ feeling: 4 });
    await S().flush();
    expect(S().storageMode).toBe('memory');
    expect(S().wellbeing.ladder).toHaveLength(1);
    expect(S().wellbeing.checkins).toHaveLength(1);
  });
});

void item;
