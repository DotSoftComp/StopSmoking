import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  StoreError,
  configureStore,
  resetStoreForTests,
  selectCalendar,
  selectCollection,
  selectDay,
  selectPath,
  selectSouffleOfTheDay,
  selectStats,
  selectToday,
  setClock,
  useApp,
} from '../src/store';
import { addDays, tsAtClock } from '../src/engine';
import { V1_KEY } from '../src/db';

const TZ = 'Europe/Paris';
const D1 = '2026-05-04';
const at = (day: string, hhmm: string) => tsAtClock(day, hhmm, 120, TZ);
let n = 0;

function fakeStorage(init: Record<string, string> = {}) {
  const data = { ...init };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) } as unknown as Storage & { data: Record<string, string> };
}

async function boot(opts: { dbName?: string; storage?: Storage | null; forceMemory?: boolean; onboard?: boolean; clock?: number; target?: number } = {}) {
  resetStoreForTests();
  const dbName = opts.dbName ?? `store-${++n}-${Math.random().toString(36).slice(2)}`;
  configureStore({ dbName, storage: opts.storage ?? fakeStorage(), forceMemory: opts.forceMemory });
  setClock(() => opts.clock ?? at(D1, '10:00'));
  await useApp.getState().init();
  if (opts.onboard !== false) {
    useApp.getState().completeOnboarding({ name: 'Léa', baseline: 20, target: opts.target, planWeeks: 10, tz: TZ, installSalt: 'salt-store' });
  }
  return dbName;
}

const S = () => useApp.getState();
const today = () => selectToday(S(), S().now)!;

beforeEach(() => setClock());

describe('ouverture', () => {
  it('ready après init, profil nul = inscription à faire, stockage idb', async () => {
    await boot({ onboard: false });
    expect(S().ready).toBe(true);
    expect(S().profile).toBeNull();
    expect(S().storageMode).toBe('idb');
    expect(selectToday(S(), S().now)).toBeNull();
    expect(() => S().logSmoke()).toThrowError(StoreError);
  });

  it('l’inscription crée profil et collection, Souffle est là, l’œuf attend un choix', async () => {
    await boot();
    expect(S().profile?.wakeMin).toBe(480);
    expect(S().profile?.cutoffMin).toBe(120);
    const c = selectCollection(S(), S().now)!;
    expect(c.creatures.find((x) => x.id === 'base')?.state).toBe('discovered');
    expect(c.egg.phase).toBe('choose');
    expect(c.egg.offers).toHaveLength(3);
    expect(S().pendingCelebrations.some((x) => x.kind === 'creature')).toBe(true);
  });

  it('repli en mémoire avec avertissement exposé', async () => {
    await boot({ forceMemory: true });
    expect(S().storageMode).toBe('memory');
    expect(S().storageWarning).toBeTruthy();
    S().logSmoke();
    expect(today().count).toBe(1);
  });

  it('les données survivent à une réouverture', async () => {
    const db = await boot();
    const id = S().logSmoke({ trigger: 'cafe' });
    S().closeDay(D1, { mood: 'ok' });
    await S().flush();
    await boot({ dbName: db, onboard: false });
    expect(S().profile?.name).toBe('Léa');
    expect(S().journal.smokes.map((s) => s.id)).toContain(id);
    expect(selectDay(S(), D1)?.status).toBe('clos');
    expect(S().collection?.creatures.base).toBeDefined();
  });

  it('migre l’ancien localStorage à l’ouverture', async () => {
    const st = fakeStorage({
      [V1_KEY]: JSON.stringify({
        smokes: [{ id: 'x', timestamp: at(D1, '09:00') }],
        settings: { initialDailyCount: 12, ultimateGoal: 0, reductionRate: 10, name: 'Zoé', minIntervalMinutes: 0 },
        setupComplete: true,
      }),
    });
    await boot({ storage: st, onboard: false });
    expect(S().migration?.status).toBe('migrated');
    expect(S().profile?.name).toBe('Zoé');
    expect(S().profile?.timerMode).toBe('free');
    expect(S().journal.smokes).toHaveLength(1);
    expect(S().collection?.creatures.base).toBeDefined();
  });
});

describe('cigarettes', () => {
  it('logSmoke renvoie l’id, undoSmoke annule', async () => {
    await boot();
    const id = S().logSmoke();
    expect(today().count).toBe(1);
    expect(today().bubbles.filter((b) => b === 'taken')).toHaveLength(1);
    expect(S().undoSmoke(id)).toBe(true);
    expect(today().count).toBe(0);
    expect(S().undoSmoke(id)).toBe(false);
  });

  it('01:30 appartient à la veille (jour logique)', async () => {
    await boot({ clock: at(D1, '01:45') }); // 01:45 la nuit suivante : toujours le jour D1
    expect(today().dayKey).toBe(D1);
    S().logSmoke({ ts: at(D1, '01:30') });
    expect(today().count).toBe(1);
    expect(S().journal.smokes[0].dayKey).toBe(D1);
  });

  it('rattrapage : à une heure précise, par plage, modification, suppression', async () => {
    await boot({ clock: at(addDays(D1, 3), '10:00') });
    const y = addDays(D1, 2);
    const a = S().addSmokeAt(y, '09:30', 'repas');
    expect(selectDay(S(), y)?.smokes[0].hhmm).toBe('09:30');
    expect(S().journal.smokes.find((s) => s.id === a)?.source).toBe('rattrapage');
    const ids = S().addSmokesInRange(y, '14:00', '18:00', 4);
    expect(ids).toHaveLength(4);
    expect(selectDay(S(), y)?.count).toBe(5);
    S().editSmoke(a, { hhmm: '09:45', trigger: null });
    expect(selectDay(S(), y)?.smokes[0].hhmm).toBe('09:45');
    expect(selectDay(S(), y)?.smokes[0].trigger).toBeUndefined();
    expect(S().deleteSmoke(a)).toBe(true);
    expect(selectDay(S(), y)?.count).toBe(4);
    expect(() => S().addSmokeAt(addDays(D1, 4), '10:00')).toThrowError(/pas encore arrivé/);
    expect(() => S().addSmokesInRange(y, '14:00', '18:00', 0)).toThrowError(StoreError);
  });

  it('refuse les jours hors rattrapage (plus de 30 jours)', async () => {
    await boot({ clock: at(addDays(D1, 40), '10:00') });
    expect(() => S().addSmokeAt(D1, '10:00')).toThrowError(/30 derniers jours/);
    expect(selectDay(S(), D1)?.editable).toBe(false);
  });
});

describe('jours, bilan, envies, respiration', () => {
  it('bilan du soir : clôt le jour, un seul par jour, jours off', async () => {
    await boot();
    S().logSmoke();
    expect(today().canReview).toBe(true);
    const r = S().closeDay(D1, { mood: 'hard', note: 'dur' });
    expect(r.count).toBe(1);
    expect(today().reviewed).toBe(true);
    expect(today().canReview).toBe(false);
    S().closeDay(D1); // refaire le bilan le remplace, sans doublon
    expect(S().journal.reviews).toHaveLength(1);
    S().setDayStatus(D1, 'suivi'); // rouvrir
    expect(S().journal.reviews).toHaveLength(0);
    S().setDayStatus(D1, 'off');
    expect(today().day.off).toBe(true);
    expect(() => S().closeDay(D1)).toThrowError(/off/);
  });

  it('envie tenue ou non, sans reproche : « fumé quand même » ajoute la cigarette', async () => {
    await boot();
    let t = at(D1, '10:00');
    setClock(() => t);
    S().startCraving('stress');
    expect(S().activeCraving).not.toBeNull();
    t += 95_000;
    const r = S().finishCraving('smoked');
    expect(r.durationSec).toBe(95);
    expect(r.smokeId).toBeDefined();
    expect(S().activeCraving).toBeNull();
    expect(today().count).toBe(1);
    expect(S().journal.smokes[0].trigger).toBe('stress');
    S().startCraving();
    t += 70_000;
    const ok = S().finishCraving('resisted');
    expect(ok.smokeId).toBeUndefined();
    expect(S().journal.cravings).toHaveLength(2);
    // Les deux comptent comme « envie affrontée », une seule comme « tenue ».
    const c = S().collection!.days[D1];
    expect(c.cravingsFaced).toBe(2);
    expect(c.cravingsResisted).toBe(1);
  });

  it('séance de respiration (180 s minimum pour compter)', async () => {
    await boot();
    S().logBreathing({ durationSec: 300 });
    S().logBreathing({ durationSec: 60 });
    expect(S().collection!.days[D1].breathing).toBe(1);
  });
});

describe('plan, profil', () => {
  it('« rester sur ce palier » et mises à jour du profil avec règles', async () => {
    await boot({ target: 5 });
    S().holdPlanStep(7);
    expect(selectPath(S(), S().now)?.held).toBe(true);
    S().resumePlan();
    
    expect(S().updateProfile({ target: 8 }).ok).toBe(false); // relever l'objectif : impossible sans réinitialiser
    expect(S().updateProfile({ target: 3 })).toEqual({ ok: true }); // l'abaisser : toujours possible
    expect(S().updateProfile({ wakeMin: 420, name: ' Léa ' })).toEqual({ ok: true });
    expect(S().profile?.wakeMin).toBe(420);
    expect(S().updateProfile({ cutoffMin: 5000 }).ok).toBe(false);
    expect(S().updateProfile({ baseline: 30 }).ok).toBe(true); // modifiable avant 7 jours suivis
  });

  it('la consommation de départ est verrouillée après 7 jours suivis', async () => {
    await boot({ clock: at(addDays(D1, 9), '10:00') });
    for (let i = 0; i < 8; i++) S().addSmokeAt(addDays(D1, i), '10:00');
    expect(S().updateProfile({ baseline: 30 }).ok).toBe(false);
  });
});

describe('collection : œuf, éclosion, célébrations', () => {
  it('choisir, couver, faire éclore, acquitter', async () => {
    await boot();
    S().logSmoke();
    S().closeDay(D1);
    S().chooseEgg('auto');
    expect(selectCollection(S(), S().now)!.egg.phase).toBe('ready'); // 12 + gestes >= 12
    expect(S().pendingCelebrations.some((c) => c.kind === 'egg_ready')).toBe(true);
    const res = S().hatch();
    expect(res.kind).toBe('creature');
    const view = selectCollection(S(), S().now)!;
    expect(view.discovered).toBeGreaterThanOrEqual(3);
    expect(view.egg.phase).toBe('choose');
    const cel = S().pendingCelebrations.find((c) => c.kind === 'creature' && c.via === 'egg');
    expect(cel).toBeDefined();
    S().ackCelebration(cel!.id);
    expect(S().pendingCelebrations.find((c) => c.id === cel!.id)).toBeUndefined();
    expect(() => S().hatch()).toThrowError(StoreError);
  });

  it('Souffle du jour stable dans la journée, quête du jour choisie', async () => {
    await boot();
    const a = selectSouffleOfTheDay(S(), S().now)!;
    S().logSmoke();
    const b = selectSouffleOfTheDay(S(), S().now)!;
    expect(b.look).toEqual(a.look);
    expect(a.preview).toHaveLength(7);
    const offer = today().quest.dayOffer;
    expect(offer).toHaveLength(3);
    S().chooseDayQuest(offer[0].quest.id);
    expect(today().quest.day?.quest.id).toBe(offer[0].quest.id);
    expect(() => S().chooseDayQuest('inconnue')).toThrowError(StoreError);
  });
});

describe('horloge unique', () => {
  it('passe au jour suivant après la fin de journée, sans rester sur la veille', async () => {
    await boot({ clock: at(D1, '23:00') });
    let t = at(D1, '23:00');
    setClock(() => t);
    S().refreshNow();
    expect(today().dayKey).toBe(D1);
    S().logSmoke();
    t = at(D1, '01:59'); // 01:59 la nuit suivante : toujours D1
    S().refreshNow();
    expect(today().dayKey).toBe(D1);
    t = at(addDays(D1, 1), '02:00');
    S().refreshNow();
    expect(today().dayKey).toBe(addDays(D1, 1));
    expect(today().count).toBe(0);
  });
});

describe('sélecteurs', () => {
  it('stabilité des références (mémoïsation) et calendrier', async () => {
    await boot();
    S().logSmoke();
    expect(selectToday(S(), S().now)).toBe(selectToday(S(), S().now));
    expect(selectStats(S(), '7d', S().now)).toBe(selectStats(S(), '7d', S().now));
    const cal = selectCalendar(S(), '2026-05');
    expect(cal.length % 7).toBe(0);
    expect(cal.find((c) => c.dayKey === D1)?.isToday).toBe(true);
    expect(cal.find((c) => c.dayKey === D1)?.tone).toBe('under');
  });

  it('l’accueil affiche tout le nécessaire', async () => {
    await boot();
    S().logSmoke();
    const t = today();
    expect(t.budget).toBe(18);
    expect(t.bubbles).toHaveLength(18);
    expect(t.timer.status).toMatch(/early|open/);
    expect(t.windowText.length).toBeGreaterThan(5);
    expect(t.frise.smokes).toHaveLength(1);
    expect(t.mood).toBeDefined();
    expect(t.look.form.creatureId).toBe('base');
    expect(t.bubble.text.length).toBeGreaterThan(3);
    expect(t.streak.current).toBe(1);
    expect(selectPath(S(), S().now)?.steps).toHaveLength(9);
  });
});

describe('sauvegarde et réinitialisation', () => {
  it('export puis réinitialisation puis import (remplacer)', async () => {
    await boot();
    S().logSmoke({ trigger: 'cafe' });
    S().closeDay(D1);
    const exp = await S().exportBackup();
    expect(exp.filename).toMatch(/^nuageou-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/);
    await S().resetAll();
    expect(S().profile).toBeNull();
    expect(S().journal.smokes).toHaveLength(0);
    const rep = await S().importBackup(exp.json, 'replace');
    expect(rep.ok).toBe(true);
    expect(rep.counts?.smokes).toBe(1);
    expect(S().profile?.name).toBe('Léa');
    expect(S().collection?.creatures.base).toBeDefined();
    expect(selectDay(S(), D1)?.status).toBe('clos');
  });

  it('un fichier invalide ne modifie rien', async () => {
    await boot();
    S().logSmoke();
    await S().flush();
    const before = JSON.stringify({ j: S().journal, c: S().collection, p: S().profile });
    const rep = await S().importBackup('{"app":"nuageou","format":1,"data":{"smokes":"nope"}}', 'replace');
    expect(rep.ok).toBe(false);
    expect(rep.errors.length).toBeGreaterThan(0);
    expect(JSON.stringify({ j: S().journal, c: S().collection, p: S().profile })).toBe(before);
    const bad2 = await S().importBackup(new Blob(['pas du json']), 'merge');
    expect(bad2.ok).toBe(false);
  });

  it('fusion avec l’existant', async () => {
    await boot();
    S().logSmoke();
    const exp = await S().exportBackup();
    S().logSmoke({ ts: at(D1, '09:00') });
    const rep = await S().importBackup(exp.json, 'merge');
    expect(rep.ok).toBe(true);
    expect(S().journal.smokes).toHaveLength(2);
    const again = await S().importBackup(exp.json, 'merge');
    expect(again.ok).toBe(true);
    expect(S().journal.smokes).toHaveLength(2); // idempotent
  });

  it('resetAll vide tout', async () => {
    const db = await boot();
    S().logSmoke();
    await S().resetAll();
    await boot({ dbName: db, onboard: false });
    expect(S().profile).toBeNull();
  });
});
