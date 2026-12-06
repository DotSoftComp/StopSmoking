import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addDays,
  buildTimeline,
  cleanContext,
  computeStats,
  computeTimer,
  createCollection,
  createEvaluator,
  dayBounds,
  formatCigarettes,
  formatCount,
  formatGlyph,
  isPortion,
  mergeContext,
  portionOf,
  quartersOf,
  snapQuarter,
  sumPortions,
  timelineToEvents,
  tsAtClock,
  type Journal,
  type Portion,
  type Smoke,
} from '../src/engine';
import { CATALOG } from '../src/data';
import {
  BACKUP_FORMAT,
  DB_SCHEMA_VERSION,
  NuageouDB,
  buildBackup,
  mergeSnapshots,
  normalizeSmoke,
  openRepo,
  sanitizeJournal,
  snapshotFromBackup,
  validateBackup,
} from '../src/db';
import { cigarettes, plural } from '../src/ui/plural';
import {
  StoreError,
  configureStore,
  resetStoreForTests,
  selectCalendar,
  selectDay,
  selectStats,
  selectToday,
  setClock,
  useApp,
} from '../src/store';
import { at, journalWith, mkProfile, smoke, smokes, TZ } from './helpers/fixtures';

const D1 = '2026-05-04';

describe('somme des portions', () => {
  it('0,5 + 1 + 1 = 2,5 ; une portion manquante vaut 1', () => {
    expect(sumPortions([{ portion: 0.5 }, { portion: 1 }, { portion: 1 }])).toBe(2.5);
    expect(sumPortions([{}, { portion: 0.25 }, { portion: undefined }])).toBe(2.25);
    expect(sumPortions([])).toBe(0);
  });

  it('pas d’erreur d’arrondi : 40 quarts font 10, 3 × ¼ + ¾ font 1,5, des centaines de moitiés restent exactes', () => {
    expect(sumPortions(Array.from({ length: 40 }, () => ({ portion: 0.25 })))).toBe(10);
    expect(sumPortions([{ portion: 0.25 }, { portion: 0.25 }, { portion: 0.25 }, { portion: 0.75 }])).toBe(1.5);
    expect(sumPortions(Array.from({ length: 777 }, () => ({ portion: 0.75 })))).toBe(582.75);
    expect(snapQuarter(0.1 + 0.2 + 0.25)).toBe(0.5);
  });

  it('valeurs invalides = cigarette entière, jamais NaN', () => {
    expect(portionOf({ portion: 0.3 })).toBe(1);
    expect(portionOf({ portion: -1 })).toBe(1);
    expect(portionOf({ portion: 'x' })).toBe(1);
    expect(quartersOf({ portion: 0.75 })).toBe(3);
    expect([0.25, 0.5, 0.75, 1].every(isPortion)).toBe(true);
    expect(isPortion(2)).toBe(false);
    expect(isPortion(0)).toBe(false);
  });
});

describe('affichage français', () => {
  it('fractions compactes : 6½, 2¼, ½, ¾', () => {
    expect(formatGlyph(6.5)).toBe('6½');
    expect(formatGlyph(2.25)).toBe('2¼');
    expect(formatGlyph(0.5)).toBe('½');
    expect(formatGlyph(0.75)).toBe('¾');
    expect(formatGlyph(3)).toBe('3');
    expect(formatGlyph(0)).toBe('0');
    expect(formatGlyph(11.75)).toBe('11¾');
  });

  it('virgule décimale : 1,5 · 2,25 · 0,75', () => {
    expect(formatCount(1.5)).toBe('1,5');
    expect(formatCount(2.25)).toBe('2,25');
    expect(formatCount(0.75)).toBe('0,75');
    expect(formatCount(4)).toBe('4');
  });

  it('pluriel : au-dessous de 2, singulier (1 cigarette, 1,5 cigarette, 2,5 cigarettes)', () => {
    expect(formatCigarettes(0)).toBe('0 cigarette');
    expect(formatCigarettes(0.5)).toBe('0,5 cigarette');
    expect(formatCigarettes(1)).toBe('1 cigarette');
    expect(formatCigarettes(1.5)).toBe('1,5 cigarette');
    expect(formatCigarettes(1.75)).toBe('1,75 cigarette');
    expect(formatCigarettes(2)).toBe('2 cigarettes');
    expect(formatCigarettes(2.5)).toBe('2,5 cigarettes');
    expect(formatCigarettes(12)).toBe('12 cigarettes');
    // même règle côté interface
    expect(cigarettes(1.5)).toBe('1,5 cigarette');
    expect(cigarettes(2.5)).toBe('2,5 cigarettes');
    expect(cigarettes(1)).toBe('1 cigarette');
    expect(plural(3, 'jour', 'jours')).toBe('3 jours');
    expect(plural(1, 'jour', 'jours')).toBe('1 jour');
  });
});

describe('moteur : le compte d’un jour est la somme des portions', () => {
  const p = mkProfile({ baseline: 20 }, D1);
  const now = at(p, '2026-05-06', '12:00');

  it('timeline : 0,5 + 1 + 1 = 2,5, budget et dépassement', () => {
    const j = journalWith({ smokes: [smoke(p, D1, '09:00', { portion: 0.5 }), smoke(p, D1, '12:00'), smoke(p, D1, '15:00', { portion: 1 })] });
    const tl = buildTimeline(p, j, now);
    const d = tl.byKey.get(D1)!;
    expect(d.count).toBe(2.5);
    expect(d.smokes).toHaveLength(3);
    expect(d.followed).toBe(true);
    expect(d.over).toBe(false); // budget du palier 1 : 18
    // dépassement au quart près
    const tiny = mkProfile({ baseline: 20, target: 2, planWeeks: 10 }, D1);
    const budget = buildTimeline(tiny, journalWith({}), at(tiny, D1, '12:00')).byKey.get(D1)!.budget as number;
    const hhmm = (i: number) => `${String(8 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`;
    const over = (n: number) =>
      buildTimeline(tiny, journalWith({ smokes: Array.from({ length: n }, (_, i) => smoke(tiny, D1, hhmm(i), { portion: i === 0 ? 0.5 : 1 })) }), at(tiny, D1, '23:00')).byKey.get(D1)!.over;
    expect(over(budget)).toBe(false); // (budget - 1) entières + ½ = budget - 0,5
    expect(over(budget + 1)).toBe(true); // budget + 0,5
  });

  it('douze demi-cigarettes pèsent six, pas douze : 6 / 12', () => {
    const tl = buildTimeline(p, journalWith({ smokes: Array.from({ length: 12 }, (_, i) => smoke(p, D1, `${String(8 + i).padStart(2, '0')}:00`, { portion: 0.5 })) }), now);
    expect(tl.byKey.get(D1)!.count).toBe(6);
  });

  it('une seule demi-cigarette suffit à suivre le jour ; en arrêt total, un quart brise le « sans cigarette »', () => {
    const tl = buildTimeline(p, journalWith({ smokes: [smoke(p, D1, '09:00', { portion: 0.25 })] }), now);
    expect(tl.byKey.get(D1)!.followed).toBe(true);
    const stop = mkProfile({ goalMode: 'stop', stopDay: D1, baseline: 10 }, D1);
    const clean = buildTimeline(stop, journalWith({ days: [{ dayKey: D1, status: 'clos' }] }), now);
    expect(clean.goal.goalDays).toBeGreaterThanOrEqual(1);
    const withQuarter = buildTimeline(stop, journalWith({ smokes: [smoke(stop, D1, '09:00', { portion: 0.25 })] }), now);
    expect(withQuarter.byKey.get(D1)!.count).toBe(0.25);
    expect(withQuarter.goal.goalDays).toBe(clean.goal.goalDays - 1);
  });

  it('événements du jeu : cigarettes fractionnaires, sous-budget et cigarettes évitées au quart près', () => {
    const j = journalWith({
      smokes: [smoke(p, D1, '09:00', { portion: 0.5 }), smoke(p, D1, '12:00'), smoke(p, D1, '15:00')],
      reviews: [{ dayKey: D1, ts: at(p, D1, '22:00'), mood: null, count: 2.5 }],
      days: [{ dayKey: D1, status: 'clos' }],
    });
    const tl = buildTimeline(p, j, now);
    const ev = timelineToEvents(tl).find((e) => e.type === 'day' && e.dayKey === D1);
    expect(ev).toMatchObject({ cigarettes: 2.5, budget: 18 });
    const evaluator = createEvaluator(CATALOG);
    const col = createCollection({ installSalt: p.installSalt, firstDay: p.firstDay, cutoffMin: p.cutoffMin, tz: p.tz, catalogVersion: CATALOG.version });
    const out = evaluator.evaluateUnlocks(col, timelineToEvents(tl), now);
    expect(out.state.days[D1].avoided).toBe(17.5); // 20 - 2,5
    expect(out.state.days[D1].underBudget).toBe(true);
    // idempotent avec des valeurs fractionnaires
    const again = evaluator.evaluateUnlocks(out.state, timelineToEvents(tl), now);
    expect(again.results).toEqual([]);
  });

  it('le compte d’un jour n’avance pas le plan : le palier ne dépend que des jours suivis', () => {
    const whole = buildTimeline(p, journalWith({ smokes: smokes(p, D1, 6) }), now);
    const half = buildTimeline(p, journalWith({ smokes: smokes(p, D1, 6).map((s) => ({ ...s, portion: 0.5 as Portion })) }), now);
    expect(half.byKey.get('2026-05-05')!.step).toBe(whole.byKey.get('2026-05-05')!.step);
  });
});

describe('timer : une demi-cigarette compte pour une demie, la fenêtre suit l’intervalle normal', () => {
  const base = { dayKey: '2026-05-05', wakeMin: 480, cutoffMin: 120, tz: TZ, mode: 'regular' as const };
  const wake = at(mkProfile(), '2026-05-05', '08:00');
  const H = 3_600_000;

  it('budget 4 : 1 + ½ + 1 = 2,5 → il en reste 1,5', () => {
    const t = computeTimer({ ...base, budget: 4, smokeTimes: [wake, wake + H, wake + 2 * H], smokePortions: [1, 0.5, 1], now: wake + 3 * H });
    expect(t.count).toBe(2.5);
    expect(t.remaining).toBe(1.5);
    expect(t.over).toBe(false);
    expect(t.status).not.toBe('budget_reached');
  });

  it('budget atteint à 4 demi + 3 entières, jamais avec 3 entières + une demie', () => {
    const times = [wake, wake + H, wake + 2 * H, wake + 3 * H];
    expect(computeTimer({ ...base, budget: 4, smokeTimes: times, smokePortions: [1, 1, 1, 0.5], now: wake + 4 * H }).status).not.toBe('budget_reached');
    expect(computeTimer({ ...base, budget: 4, smokeTimes: times, smokePortions: [1, 1, 1, 1], now: wake + 4 * H }).status).toBe('budget_reached');
    const over = computeTimer({ ...base, budget: 2, smokeTimes: times.slice(0, 3), smokePortions: [1, 0.5, 1], now: wake + 4 * H });
    expect(over.over).toBe(true);
    expect(over.remaining).toBe(0);
  });

  it('la fenêtre suivante s’ouvre à (dernière cigarette + intervalle), même pour une demie', () => {
    const end = dayBounds(base.dayKey, 120, TZ).end;
    const interval = (end - wake) / 12;
    const last = wake + 2 * H;
    const whole = computeTimer({ ...base, budget: 12, smokeTimes: [last], smokePortions: [1], now: last + 1 });
    const half = computeTimer({ ...base, budget: 12, smokeTimes: [last], smokePortions: [0.5], now: last + 1 });
    expect(half.nextWindowAt).toBe(Math.round(last + interval));
    expect(half.nextWindowAt).toBe(whole.nextWindowAt);
    expect(half.slots).toHaveLength(12);
  });

  it('mode libre : « il te reste 6,5 sur 12 »', () => {
    const t = computeTimer({ ...base, mode: 'free', budget: 12, smokeTimes: [wake, wake + H, wake + 2 * H, wake + 3 * H, wake + 4 * H, wake + 5 * H, wake + 6 * H], smokePortions: [1, 1, 1, 1, 1, 0.5, 1], now: wake + 8 * H });
    expect(t.remaining).toBe(5.5);
    const six = computeTimer({ ...base, mode: 'free', budget: 12, smokeTimes: [wake, wake + H, wake + 2 * H, wake + 3 * H, wake + 4 * H, wake + 5 * H, wake + 6 * H], smokePortions: [1, 1, 1, 1, 1, 0.5, 0.5], now: wake + 8 * H });
    expect(six.count).toBe(6);
    expect(six.remaining).toBe(6);
  });
});

describe('stats : tout est pondéré par les portions', () => {
  const p = mkProfile({ baseline: 20, packPrice: 10, packSize: 20 }, D1); // 0,50 € la cigarette
  const day2 = addDays(D1, 1);
  const now = at(p, addDays(D1, 3), '12:00');
  const journal: Journal = journalWith({
    smokes: [
      smoke(p, D1, '08:30', { portion: 0.5, trigger: 'cafe' }),
      smoke(p, D1, '08:45', { portion: 1, trigger: 'cafe' }),
      smoke(p, D1, '13:00', { portion: 0.25, trigger: 'repas' }),
      smoke(p, day2, '09:00', { portion: 1, trigger: 'cafe' }),
      smoke(p, day2, '09:10', { portion: 0.75 }),
    ],
  });
  const tl = buildTimeline(p, journal, now);
  const st = computeStats(tl, '30d', now);

  it('total, moyenne, courbe', () => {
    expect(st.totalSmoked).toBe(1.75 + 1.75);
    expect(tl.byKey.get(D1)!.count).toBe(1.75);
    expect(st.curve.find((c) => c.dayKey === D1)!.count).toBe(1.75);
    expect(st.averagePerDay).toBe(1.75);
  });

  it('cigarettes évitées et argent économisé au quart près', () => {
    // Deux jours terminés suivis : (20 - 1,75) × 2 = 36,5 évitées ; le troisième jour (vide, non suivi) ne compte pas.
    expect(st.avoided).toBe(36.5);
    expect(st.moneySaved).toBe(18.25);
  });

  it('heures et déclencheurs : parts en cigarettes-équivalents', () => {
    expect(st.byHour[8]).toBe(1.5);
    expect(st.byHour[13]).toBe(0.25);
    const cafe = st.triggers.find((t) => t.id === 'cafe')!;
    expect(cafe.count).toBe(2.5);
    expect(st.triggers.find((t) => t.id === 'repas')!.count).toBe(0.25);
    // la part est parmi les cigarettes AVEC déclencheur : 2,75 au total
    expect(cafe.share).toBeCloseTo(2.5 / 2.75, 10);
  });

  it('séries sous le budget : un jour à 2,5 sur un budget de 2 est au-dessus, à 1,5 il est dessous', () => {
    const q = mkProfile({ baseline: 4, target: 0, planWeeks: 8 }, D1); // palier 1 : budget 3
    const day = (n: number, portions: Portion[]) => buildTimeline(q, journalWith({ smokes: portions.map((x, i) => smoke(q, D1, `${String(9 + i).padStart(2, '0')}:00`, { portion: x })) }), at(q, addDays(D1, 1), '10:00')).byKey.get(D1)!;
    expect(day(1, [1, 1, 0.5]).over).toBe(false); // 2,5 ≤ 3
    expect(day(1, [1, 1, 0.75, 0.5]).over).toBe(true); // 3,25 > 3
    expect(day(1, [1, 1, 1]).over).toBe(false);
  });
});

describe('contexte : nettoyage et fusion', () => {
  it('cleanContext ne garde que les champs valides', () => {
    expect(cleanContext({ emotion: 'stress', place: 'dehors', company: 'seule', intensity: 4, automatic: true, note: '  un  mot  ' })).toEqual({
      emotion: 'stress',
      place: 'dehors',
      company: 'seule',
      intensity: 4,
      automatic: true,
      note: 'un mot',
    });
    expect(cleanContext({ emotion: 'zzz', intensity: 9, automatic: false, note: '   ' })).toBeUndefined();
    expect(cleanContext(null)).toBeUndefined();
    expect(cleanContext('x')).toBeUndefined();
    expect(cleanContext({ note: 'x'.repeat(500) })?.note).toHaveLength(140);
  });

  it('mergeContext : un champ à null s’efface, null seul efface tout', () => {
    const base = { emotion: 'stress' as const, intensity: 3 as const };
    expect(mergeContext(base, { place: 'travail' })).toEqual({ emotion: 'stress', intensity: 3, place: 'travail' });
    expect(mergeContext(base, { emotion: null })).toEqual({ intensity: 3 });
    expect(mergeContext(base, { emotion: null, intensity: null })).toBeUndefined();
    expect(mergeContext(base, null)).toBeUndefined();
    expect(mergeContext(undefined, { automatic: true })).toEqual({ automatic: true });
    expect(mergeContext({ automatic: true }, { automatic: null })).toBeUndefined();
  });
});

// ───────────── Base et sauvegardes ─────────────

let n = 0;
const dbName = () => `portions-db-${++n}-${Math.random().toString(36).slice(2)}`;

describe('migration Dexie v1 → v2', () => {
  it('une base créée avec l’ancien schéma se migre sans perte : cigarettes entières, profil 5-5 devenu 5-2-5', async () => {
    const name = dbName();
    const oldProfile = { ...mkProfile({}, D1), breathingPattern: { inhale: 5, exhale: 5 } };
    const old = new Dexie(name);
    old.version(1).stores({ profile: 'id', smokes: 'id, dayKey, ts', days: 'dayKey', cravings: 'id, dayKey', breathing: 'id, dayKey', reviews: 'dayKey', collection: 'id', meta: 'key' });
    await old.open();
    await old.table('profile').put(oldProfile);
    await old.table('smokes').bulkPut([
      { id: 'a', ts: at(oldProfile, D1, '09:00'), dayKey: D1, source: 'live', trigger: 'cafe' },
      { id: 'b', ts: at(oldProfile, D1, '10:00'), dayKey: D1, source: 'rattrapage', createdAt: 5 },
    ]);
    await old.table('cravings').put({ id: 'c1', dayKey: D1, startedAt: 1, durationSec: 100, outcome: 'resisted', trigger: 'stress' });
    await old.table('breathing').put({ id: 'br1', dayKey: D1, ts: 1, durationSec: 300, pattern: { inhale: 5, exhale: 5 } });
    await old.table('days').put({ dayKey: D1, status: 'clos' });
    await old.table('meta').put({ key: 'lastBackupAt', value: 123 });
    old.close();

    // Ouverture par l'application actuelle : la montée de version se fait toute seule.
    const repo = await openRepo({ dbName: name });
    expect(repo.mode).toBe('idb');
    const snap = await repo.load();
    expect(snap.journal.smokes).toHaveLength(2);
    expect(snap.journal.smokes.every((s) => s.portion === 1)).toBe(true);
    expect(snap.journal.smokes.find((s) => s.id === 'a')).toMatchObject({ trigger: 'cafe', dayKey: D1, source: 'live' });
    expect(snap.journal.smokes.find((s) => s.id === 'b')?.createdAt).toBe(5);
    expect(snap.journal.cravings[0]).toMatchObject({ id: 'c1', trigger: 'stress' });
    expect(snap.journal.breathing[0].pattern).toEqual({ inhale: 5, exhale: 5 }); // les anciennes séances ne bougent pas
    expect(snap.journal.days[0].status).toBe('clos');
    expect(snap.meta.lastBackupAt).toBe(123);
    expect(snap.profile?.breathingPattern).toEqual({ inhale: 5, holdIn: 2, exhale: 5 }); // 5-5 jamais choisi → 5-2-5
    expect(snap.profile?.name).toBe(oldProfile.name);
    // la lecture défensive accepte tout tel quel
    expect(sanitizeJournal(snap.journal).dropped).toBe(0);
    // la base est bien en v2 : l'ouvrir une seconde fois ne refait rien
    const again = await openRepo({ dbName: name });
    expect((await again.load()).journal.smokes).toHaveLength(2);
    expect(new NuageouDB(name).verno).toBe(DB_SCHEMA_VERSION);
  });

  it('un rythme déjà personnalisé (4-6) n’est pas touché', async () => {
    const name = dbName();
    const prof = { ...mkProfile({}, D1), breathingPattern: { inhale: 4, exhale: 6 } };
    const old = new Dexie(name);
    old.version(1).stores({ profile: 'id', smokes: 'id, dayKey, ts', days: 'dayKey', cravings: 'id, dayKey', breathing: 'id, dayKey', reviews: 'dayKey', collection: 'id', meta: 'key' });
    await old.open();
    await old.table('profile').put(prof);
    old.close();
    const snap = await (await openRepo({ dbName: name })).load();
    expect(snap.profile?.breathingPattern).toEqual({ inhale: 4, exhale: 6 });
  });

  it('écrit et relit portion et contexte', async () => {
    const repo = await openRepo({ dbName: dbName() });
    const s: Smoke = { id: 'x', ts: 1, dayKey: D1, source: 'live', portion: 0.5, context: { emotion: 'stress', intensity: 4, automatic: true } };
    await repo.commit({ smokes: { put: [s] } });
    expect((await repo.load()).journal.smokes[0]).toEqual(s);
  });
});

describe('sauvegarde versionnée', () => {
  const p = mkProfile({}, D1);
  const baseJournal = journalWith({ smokes: [smoke(p, D1, '09:00', { portion: 0.5, context: { emotion: 'calme' } }), smoke(p, D1, '12:00')] });
  const snap = { profile: p, collection: null, journal: baseJournal, meta: {} };

  it('l’export est au format courant (4) et contient la portion et le contexte', () => {
    const file = JSON.parse(JSON.stringify(buildBackup(snap, Date.now(), '1.0.0')));
    expect(BACKUP_FORMAT).toBe(4);
    expect(file.format).toBe(4);
    expect(file.schemaVersion).toBe(DB_SCHEMA_VERSION);
    expect(file.data.smokes[0]).toMatchObject({ portion: 0.5, context: { emotion: 'calme' } });
  });

  it('une sauvegarde de format 1 (sans portion) s’importe : cigarettes entières, rien n’est perdu', () => {
    const old = {
      app: 'nuageou',
      format: 1,
      schemaVersion: 1,
      exportedAt: '2026-09-01T10:00:00.000Z',
      catalogVersion: '1.0.0',
      data: {
        profile: { ...p, breathingPattern: { inhale: 5, exhale: 5 } },
        collection: null,
        smokes: [
          { id: 's1', ts: at(p, D1, '09:00'), dayKey: D1, source: 'live', trigger: 'cafe', createdAt: 1 },
          { id: 's2', ts: at(p, D1, '10:00'), dayKey: D1, source: 'rattrapage' },
        ],
        days: [],
        cravings: [{ id: 'c', dayKey: D1, startedAt: 1, durationSec: 80, outcome: 'smoked', trigger: 'stress' }],
        breathing: [{ id: 'b', dayKey: D1, ts: 1, durationSec: 200, pattern: { inhale: 5, exhale: 5 } }],
        reviews: [],
      },
    };
    const v = validateBackup(JSON.stringify(old));
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.backup.format).toBe(1);
    expect(v.backup.data.smokes.map((s) => s.portion)).toEqual([1, 1]);
    expect(v.backup.data.smokes[0].trigger).toBe('cafe');
    expect(v.backup.data.breathing[0].pattern).toEqual({ inhale: 5, exhale: 5 });
    // fusion dans un instantané existant : union par identifiant
    const merged = mergeSnapshots(snap, v.backup);
    expect(merged.journal.smokes).toHaveLength(4);
    const replaced = snapshotFromBackup(v.backup);
    expect(replaced.journal.smokes.every((s) => s.portion === 1)).toBe(true);
  });

  it('refuse un format plus récent et une portion fantaisiste ; nettoie un contexte abîmé', () => {
    const base = JSON.parse(JSON.stringify(buildBackup(snap, Date.now(), '1.0.0')));
    expect(validateBackup({ ...base, format: BACKUP_FORMAT + 1 }).ok).toBe(false);
    const bad = JSON.parse(JSON.stringify(base));
    bad.data.smokes[0].portion = 0.3;
    expect(validateBackup(bad).ok).toBe(false);
    const dirty = JSON.parse(JSON.stringify(base));
    dirty.data.smokes[0].context = { emotion: 'zzz', place: 'dehors', intensity: 12 };
    const v = validateBackup(dirty);
    expect(v.ok).toBe(true);
    if (v.ok) expect(v.backup.data.smokes[0].context).toEqual({ place: 'dehors' });
  });

  it('normalizeSmoke : portion manquante = 1, contexte vide retiré', () => {
    expect(normalizeSmoke({ id: 'a', ts: 1, dayKey: D1, source: 'live', context: {} })).toEqual({ id: 'a', ts: 1, dayKey: D1, source: 'live', portion: 1 });
  });
});

// ───────────── Store ─────────────

const S = () => useApp.getState();
const today = () => selectToday(S(), S().now)!;

async function boot(opts: { clock?: number; baseline?: number; target?: number } = {}) {
  resetStoreForTests();
  configureStore({ dbName: dbName(), storage: null, forceMemory: false });
  setClock(() => opts.clock ?? tsAtClock(D1, '10:00', 120, TZ));
  await S().init();
  S().completeOnboarding({ name: 'Léa', baseline: opts.baseline ?? 20, target: opts.target, planWeeks: 10, tz: TZ, installSalt: 'salt-portions' });
}

beforeEach(() => setClock());

describe('store : portions', () => {
  it('« J’ai fumé » note une cigarette entière ; changer la portion après coup met le compteur à jour', async () => {
    await boot();
    const id = S().logSmoke();
    expect(S().journal.smokes[0].portion).toBe(1);
    expect(today().count).toBe(1);
    S().editSmoke(id, { portion: 0.5 });
    expect(today().count).toBe(0.5);
    expect(today().remaining).toBe(today().budget! - 0.5);
    expect(today().bubbles.filter((b) => b === 'taken')).toHaveLength(1); // une bulle entamée
    S().logSmoke();
    S().logSmoke();
    expect(today().count).toBe(2.5);
    expect(selectDay(S(), D1)?.smokes.map((x) => x.portion)).toEqual([0.5, 1, 1]);
    expect(selectDay(S(), D1)?.count).toBe(2.5);
  });

  it('budget : 6½ sur 12 avec des demi-cigarettes, sans dépassement', async () => {
    await boot({ baseline: 14, target: 0 });
    const budget = today().budget as number;
    expect(budget).toBeGreaterThan(8);
    // budget - 3,5 entières puis une demie : on reste dessous
    for (let i = 0; i < budget; i++) S().logSmoke({ portion: 0.5 });
    expect(today().count).toBe(budget / 2);
    expect(today().day.over).toBe(false);
    expect(today().timer.status).not.toBe('budget_reached');
    // cinq demies de plus en entières : 2 × budget/2... on dépasse proprement
    for (let i = 0; i < budget; i++) S().logSmoke();
    expect(today().count).toBe(budget * 1.5);
    expect(today().day.over).toBe(true);
    expect(today().timer.over).toBe(true);
    expect(today().windowText).toMatch(/dépassé/);
  });

  it('portion refusée si elle n’est pas ¼ · ½ · ¾ · 1 ; l’ajout à l’heure et par plage la prennent', async () => {
    await boot({ clock: tsAtClock(D1, '20:00', 120, TZ) });
    expect(() => S().logSmoke({ portion: 0.3 as never })).toThrowError(StoreError);
    expect(() => S().editSmoke(S().logSmoke(), { portion: 2 as never })).toThrowError(/Portion/);
    const y = '2026-05-04';
    const a = S().addSmokeAt(y, '08:30', 'cafe', { portion: 0.25 });
    expect(S().journal.smokes.find((x) => x.id === a)?.portion).toBe(0.25);
    const ids = S().addSmokesInRange(y, '14:00', '17:00', 4, { portion: 0.5 });
    expect(ids).toHaveLength(4);
    expect(S().journal.smokes.filter((x) => ids.includes(x.id)).every((x) => x.portion === 0.5)).toBe(true);
    // 1 (la cigarette d'avant) + 0,25 + 4 × 0,5
    expect(selectDay(S(), y)?.count).toBe(1 + 0.25 + 2);
  });

  it('bilan du soir : le compte confirmé est la somme des portions', async () => {
    await boot();
    S().logSmoke({ portion: 0.5 });
    S().logSmoke({ portion: 0.75 });
    expect(S().closeDay(D1).count).toBe(1.25);
  });

  it('calendrier, stats et cigarettes évitées lisent les portions', async () => {
    await boot({ clock: tsAtClock(addDays(D1, 2), '10:00', 120, TZ), baseline: 20 });
    S().addSmokeAt(D1, '09:00', undefined, { portion: 0.5 });
    S().addSmokeAt(D1, '12:00');
    S().closeDay(D1);
    const cell = selectCalendar(S(), '2026-05').find((c) => c.dayKey === D1)!;
    expect(cell.count).toBe(1.5);
    const st = selectStats(S(), '30d', S().now)!;
    expect(st.totalSmoked).toBe(1.5);
    expect(st.avoided).toBe(18.5);
    // les cigarettes évitées créditées au bilan sont fractionnaires, et le registre reste cohérent
    expect(S().collection!.days[D1].avoided).toBe(18.5);
  });

  it('survit à une réouverture : portion et contexte persistés', async () => {
    resetStoreForTests();
    const name = dbName();
    configureStore({ dbName: name, storage: null });
    setClock(() => tsAtClock(D1, '10:00', 120, TZ));
    await S().init();
    S().completeOnboarding({ baseline: 20, tz: TZ, installSalt: 's' });
    const id = S().logSmoke({ portion: 0.5, trigger: 'cafe', context: { emotion: 'stress', intensity: 4 } });
    await S().flush();
    resetStoreForTests();
    configureStore({ dbName: name, storage: null });
    await S().init();
    expect(S().journal.smokes.find((x) => x.id === id)).toMatchObject({ portion: 0.5, trigger: 'cafe', context: { emotion: 'stress', intensity: 4 } });
    expect(today().count).toBe(0.5);
  });
});

describe('store : contexte', () => {
  it('editSmoke fusionne le contexte, null efface un champ ou tout', async () => {
    await boot();
    const id = S().logSmoke();
    S().editSmoke(id, { context: { emotion: 'ennui', place: 'maison' } });
    S().editSmoke(id, { context: { intensity: 2, note: ' un mot ' } });
    expect(S().journal.smokes[0].context).toEqual({ emotion: 'ennui', place: 'maison', intensity: 2, note: 'un mot' });
    S().editSmoke(id, { context: { place: null } });
    expect(S().journal.smokes[0].context).toEqual({ emotion: 'ennui', intensity: 2, note: 'un mot' });
    S().editSmoke(id, { context: null });
    expect(S().journal.smokes[0].context).toBeUndefined();
    expect('context' in S().journal.smokes[0]).toBe(false);
    expect(selectDay(S(), D1)?.why).toBeNull();
    S().editSmoke(id, { trigger: 'cafe', context: { automatic: true } });
    expect(selectDay(S(), D1)?.why?.parts).toContain('Café');
    expect(selectDay(S(), D1)?.why?.parts).toContain('1 automatique');
  });

  it('« J’ai fumé quand même » : la cigarette et l’envie reçoivent le contexte, les activités sont gardées', async () => {
    await boot();
    let t = tsAtClock(D1, '10:00', 120, TZ);
    setClock(() => t);
    S().startCraving();
    t += 120_000;
    const r = S().finishCraving('smoked', 'stress', { context: { emotion: 'anxiete', place: 'travail', intensity: 5 }, portion: 0.5, activities: ['water', 'breath', 'water'] });
    const smk = S().journal.smokes.find((x) => x.id === r.smokeId)!;
    expect(smk).toMatchObject({ trigger: 'stress', portion: 0.5, context: { emotion: 'anxiete', place: 'travail', intensity: 5 } });
    const cv = S().journal.cravings.find((x) => x.id === r.cravingId)!;
    expect(cv.context).toEqual({ emotion: 'anxiete', place: 'travail', intensity: 5 });
    expect(cv.activities).toEqual(['water', 'breath']);
    expect(today().count).toBe(0.5);
  });

  it('envie tenue : contexte ajouté après coup', async () => {
    await boot();
    let t = tsAtClock(D1, '10:00', 120, TZ);
    setClock(() => t);
    S().startCraving();
    t += 90_000;
    const r = S().finishCraving('resisted', undefined, { activities: ['walk'] });
    S().setCravingContext(r.cravingId, { emotion: 'ennui', intensity: 3 });
    S().setCravingContext(r.cravingId, { intensity: null });
    expect(S().journal.cravings[0].context).toEqual({ emotion: 'ennui' });
    expect(S().journal.cravings[0].activities).toEqual(['walk']);
    expect(() => S().setCravingContext('inconnue', {})).toThrowError(/introuvable/);
  });

  it('import puis export : le contexte voyage dans la sauvegarde', async () => {
    await boot();
    S().logSmoke({ portion: 0.75, context: { emotion: 'joie', company: 'accompagnee' } });
    const out = await S().exportBackup();
    expect(out.backup.format).toBe(4);
    const res = await S().importBackup(out.json, 'replace');
    expect(res.ok).toBe(true);
    expect(S().journal.smokes[0]).toMatchObject({ portion: 0.75, context: { emotion: 'joie', company: 'accompagnee' } });
  });
});

describe('store : respiration avec retenue', () => {
  it('le rythme choisi est mémorisé dans le profil, exporté et réimporté', async () => {
    await boot();
    expect(S().profile?.breathingPattern).toEqual({ inhale: 5, holdIn: 2, exhale: 5 }); // 5-2-5 par défaut
    expect(S().updateProfile({ breathingPattern: { inhale: 4, holdIn: 4, exhale: 4, holdOut: 4 } })).toEqual({ ok: true });
    expect(S().profile?.breathingPattern).toEqual({ inhale: 4, holdIn: 4, exhale: 4, holdOut: 4 });
    expect(S().updateProfile({ breathingPattern: { inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 } })).toEqual({ ok: true });
    expect(S().profile?.breathingPattern).toEqual({ inhale: 5, exhale: 5 }); // 5-5 = format d'origine
    const bad = S().updateProfile({ breathingPattern: { inhale: 9, exhale: 5 } });
    expect(bad.ok).toBe(false);
    expect(S().updateProfile({ breathingPattern: { inhale: 0, exhale: 0, holdIn: 4 } }).ok).toBe(false);
    S().updateProfile({ breathingPattern: { inhale: 3, holdIn: 1, exhale: 6, holdOut: 2 } });
    const out = await S().exportBackup();
    await S().importBackup(out.json, 'replace');
    expect(S().profile?.breathingPattern).toEqual({ inhale: 3, holdIn: 1, exhale: 6, holdOut: 2 });
  });

  it('logBreathing enregistre durée et rythme (par défaut celui du profil), les anciennes séances restent lisibles', async () => {
    await boot();
    S().logBreathing({ durationSec: 300 });
    S().updateProfile({ breathingPattern: { inhale: 4, holdIn: 4, exhale: 4, holdOut: 4 } });
    S().logBreathing({ durationSec: 200 });
    S().logBreathing({ durationSec: 200, pattern: { inhale: 5, exhale: 5 } });
    const b = S().journal.breathing;
    expect(b[0].pattern).toEqual({ inhale: 5, holdIn: 2, exhale: 5 });
    expect(b[1].pattern).toEqual({ inhale: 4, holdIn: 4, exhale: 4, holdOut: 4 });
    expect(b[2].pattern).toEqual({ inhale: 5, exhale: 5 });
    expect(b.map((x) => x.durationSec)).toEqual([300, 200, 200]);
    // les trois comptent pour les séances (3 plafonnées par jour, 180 s minimum)
    expect(S().collection!.days[D1].breathing).toBe(3);
    // le moteur lit sans souci une ancienne séance `{ inhale, exhale }`
    const tl = buildTimeline(S().profile!, S().journal, S().now);
    expect(tl.byKey.get(D1)!.breathing).toHaveLength(3);
  });
});
