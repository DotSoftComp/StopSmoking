/**
 * Migration d'une personne qui a déjà une collection quand le catalogue passe de 1.1.0 (48 créatures, 47 tenues) à 1.2.0 (collection Kawaii) :
 * rien ne disparaît, les nouveautés arrivent une seule fois, la file de célébrations est conservée (3 au plus par session).
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOG } from '../src/data';
import { buildBackup, type Snapshot } from '../src/db';
import { addDays, createEvaluator, refresh, tsAtClock, type Catalog, type Celebration, type CollectionState, type UnlockResult } from '../src/engine';
import { MAX_PER_SESSION, nextCelebration } from '../src/features/celebrations/queue';
import { StoreError, configureStore, resetStoreForTests, setClock, useApp } from '../src/store';
import { BAD_WEEKS, OFF_DAYS } from './helpers/cadence';
import { simulate } from './helpers/simulate';

void StoreError;
const KAWAII_CREATURES = new Set(CATALOG.creatures.slice(48).map((c) => c.id));
const KAWAII_OUTFITS = new Set(CATALOG.outfits.slice(47).map((o) => o.id));
const RANK: Record<string, number> = { commun: 0, rare: 1, epique: 2, legendaire: 3 };

/** Vrai pour une créature d'avant dont le jalon est « N créatures dans le Nuagédex » (Cumulon) : elle peut s'ouvrir plus tôt, la collection étant plus grande. */
const countsCollection = (id: string) => {
  const a = CATALOG.creatures.find((c) => c.id === id)?.acquisition;
  return a?.mode === 'milestone' && JSON.stringify(a.unlockWhen).includes('collection_count');
};
const isExpectedNewcomer = (id: string) => KAWAII_CREATURES.has(id) || countsCollection(id);

/** Le catalogue 1.1.0 tel que l'app l'embarquait avant la collection Kawaii. */
function legacyCatalog(): Catalog {
  const c = structuredClone(CATALOG) as Catalog;
  c.version = '1.1.0';
  c.creatures = c.creatures.filter((x) => !KAWAII_CREATURES.has(x.id));
  c.outfits = c.outfits.filter((x) => !KAWAII_OUTFITS.has(x.id));
  c.types = c.types.filter((t) => t.label !== 'Sucré' && t.label !== 'Douceur');
  for (const q of c.quests) if (q.reward.outfitId && KAWAII_OUTFITS.has(q.reward.outfitId)) q.reward = { heat: q.reward.heat };
  return c;
}

/** Une personne comme celle de la base installée aujourd'hui : plusieurs mois d'usage avec le catalogue 1.1.0, toutes ses célébrations vues. */
function existingUser(days = 100) {
  const legacy = legacyCatalog();
  const r = simulate({ catalog: legacy, planWeeks: 12, badRanges: BAD_WEEKS, offDays: OFF_DAYS, holdOn: 43, seed: 5_000, days });
  const now = tsAtClock(addDays(r.profile.firstDay, days - 1), '22:00', r.profile.cutoffMin, r.profile.tz);
  // Persistée puis relue (comme IndexedDB), célébrations acquittées lors des sessions précédentes.
  const collection = JSON.parse(JSON.stringify({ ...r.collection, celebrations: [], catalogVersionSeen: '1.1.0' })) as CollectionState;
  return { r, now, collection, legacy };
}

const kinds = (rs: UnlockResult[], k: UnlockResult['kind']) => rs.filter((x) => x.kind === k);

describe('migration vers le catalogue 1.2.0 : moteur', () => {
  it('le catalogue 1.1.0 reconstitué a bien 48 créatures et 47 tenues (la base de la comparaison)', () => {
    const { legacy } = existingUser(5);
    expect(legacy.creatures).toHaveLength(48);
    expect(legacy.outfits).toHaveLength(47);
  });

  it('rien ne disparaît ni ne change : créatures, tenues, œuf, dates d\'arrivée', () => {
    const { r, now, collection } = existingUser();
    const ev = createEvaluator(CATALOG);
    const out = refresh(ev, r.profile, r.journal, collection, now);
    for (const [id, c] of Object.entries(collection.creatures)) expect(out.collection.creatures[id], id).toEqual(c);
    for (const [id, o] of Object.entries(collection.outfits)) expect(out.collection.outfits[id], id).toEqual(o);
    expect(out.collection.eggsHatched).toBe(collection.eggsHatched);
    expect(out.collection.egg).toEqual(collection.egg);
    expect(out.collection.goals).toEqual(collection.goals);
    expect(out.collection.stepMax).toBe(collection.stepMax);
  });

  it('plusieurs créatures de la collection Kawaii s\'ouvrent d\'un coup, chacune une seule fois, et seulement elles', () => {
    const { r, now, collection } = existingUser();
    const ev = createEvaluator(CATALOG);
    const out = refresh(ev, r.profile, r.journal, collection, now);
    const added = Object.keys(out.collection.creatures).filter((id) => !collection.creatures[id]);
    expect(added.length).toBeGreaterThan(MAX_PER_SESSION); // le cas qui compte : plus de 3 nouveautés d'un coup
    for (const id of added) expect(isExpectedNewcomer(id), id).toBe(true);
    const unlocked = kinds(out.results, 'creature_unlocked') as Array<Extract<UnlockResult, { kind: 'creature_unlocked' }>>;
    expect(unlocked.map((u) => u.creatureId).sort()).toEqual([...added].sort());
    // Une célébration par nouveauté, aucun doublon, aucune pour une créature déjà vue.
    const cel = out.collection.celebrations;
    expect(new Set(cel.map((c) => c.id)).size).toBe(cel.length);
    const creatureCel = cel.filter((c): c is Extract<Celebration, { kind: 'creature' | 'evolution' }> => c.kind === 'creature' || c.kind === 'evolution');
    expect(creatureCel.map((c) => c.creatureId).sort()).toEqual([...added].sort());
    for (const c of creatureCel) expect(collection.creatures[c.creatureId]).toBeUndefined();
    // Nouvelles créatures « Nouveau » : jamais révélées.
    for (const id of added) expect(out.collection.creatures[id].revealedAt).toBeUndefined();
  });

  it('les nouveautés sont dans l\'ordre « la plus rare en dernier » (rareté croissante)', () => {
    const { r, now, collection } = existingUser(140);
    const out = refresh(createEvaluator(CATALOG), r.profile, r.journal, collection, now);
    const ranks = out.collection.celebrations.filter((c) => c.kind === 'creature' || c.kind === 'evolution').map((c) => RANK[CATALOG.creatures.find((x) => x.id === (c as { creatureId: string }).creatureId)!.rarity]);
    expect(ranks.length).toBeGreaterThan(5);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('un second recalcul ne donne rien de plus : pas de doublon de déblocage ni de célébration', () => {
    const { r, now, collection } = existingUser();
    const ev = createEvaluator(CATALOG);
    const first = refresh(ev, r.profile, r.journal, collection, now);
    const second = refresh(ev, r.profile, r.journal, first.collection, now);
    expect(kinds(second.results, 'creature_unlocked')).toHaveLength(0);
    expect(kinds(second.results, 'outfit_unlocked')).toHaveLength(0);
    expect(second.collection.celebrations.map((c) => c.id)).toEqual(first.collection.celebrations.map((c) => c.id));
    expect(Object.keys(second.collection.creatures).sort()).toEqual(Object.keys(first.collection.creatures).sort());
    // Même chose après un aller-retour de stockage.
    const stored = JSON.parse(JSON.stringify(first.collection)) as CollectionState;
    const third = refresh(ev, r.profile, r.journal, stored, now + 3_600_000);
    expect(kinds(third.results, 'creature_unlocked')).toHaveLength(0);
    expect(third.collection.celebrations.map((c) => c.id)).toEqual(first.collection.celebrations.map((c) => c.id));
  });

  it('la file est plafonnée à 3 par session et les autres célébrations sont conservées pour les sessions suivantes', () => {
    const { r, now, collection } = existingUser();
    const out = refresh(createEvaluator(CATALOG), r.profile, r.journal, collection, now);
    let pending: Celebration[] = [...out.collection.celebrations];
    const total = pending.length;
    expect(total).toBeGreaterThan(MAX_PER_SESSION);
    const seenOrder: string[] = [];
    let sessions = 0;
    while (pending.length > 0 && sessions < 30) {
      sessions++;
      const shown = new Set<string>(); // une session = une page ouverte
      let played = 0;
      for (;;) {
        const next = nextCelebration(pending, shown, now);
        if (!next) break;
        shown.add(next.id);
        played++;
        seenOrder.push(next.id);
        pending = pending.filter((c) => c.id !== next.id); // « Génial ! » acquitte
      }
      // Jamais plus de 3 par session, sauf éclosion déclenchée par un geste (aucune ici).
      expect(played).toBeLessThanOrEqual(MAX_PER_SESSION);
      if (pending.length > 0) expect(played).toBe(MAX_PER_SESSION);
      if (sessions === 1) expect(pending).toHaveLength(total - MAX_PER_SESSION); // le reste attend, rien n'est perdu
    }
    expect(pending).toHaveLength(0);
    expect(seenOrder).toHaveLength(total);
    expect(sessions).toBe(Math.ceil(total / MAX_PER_SESSION));
    expect(new Set(seenOrder).size).toBe(total); // aucune célébration jouée deux fois
  });

  it('une éclosion déclenchée par un geste se joue même quand le quota de la session est atteint', () => {
    const hatch: Celebration = { id: 'creature:chantilly', kind: 'creature', creatureId: 'chantilly', via: 'egg', at: 1_000_000 };
    const others: Celebration[] = ['a', 'b', 'c', 'd'].map((x) => ({ id: `creature:${x}`, kind: 'creature', creatureId: x, via: 'milestone', at: 1 }));
    const shown = new Set(['creature:a', 'creature:b', 'creature:c']);
    expect(nextCelebration([others[3], hatch], shown, 1_000_000 + 60_000)?.id).toBe(hatch.id);
    expect(nextCelebration([others[3]], shown, 1_000_000)).toBeNull();
  });

  it('les créatures et tenues inconnues du catalogue (version plus récente) sont conservées sans erreur', () => {
    const { r, now, collection } = existingUser(40);
    const withFuture: CollectionState = JSON.parse(JSON.stringify(collection));
    withFuture.creatures['creature-du-futur'] = { id: 'creature-du-futur', unlockedOn: withFuture.firstDay, via: 'milestone', unlockedAt: now, companionDays: 0 };
    withFuture.outfits['tenue-du-futur'] = { id: 'tenue-du-futur', unlockedOn: withFuture.firstDay, via: 'milestone' };
    withFuture.favoriteLook = { form: { creatureId: 'creature-du-futur', level: 1 }, hat: 'tenue-du-futur', face: 'none', neck: 'none', held: 'none' };
    const ev = createEvaluator(CATALOG);
    const out = refresh(ev, r.profile, r.journal, withFuture, now);
    expect(out.collection.creatures['creature-du-futur']).toBeDefined();
    expect(out.collection.outfits['tenue-du-futur']).toBeDefined();
    const again = refresh(ev, r.profile, r.journal, out.collection, now + 86_400_000);
    expect(again.collection.creatures['creature-du-futur']).toBeDefined();
  });

  it('une personne toute neuve ne reçoit aucune créature Kawaii le jour 1', () => {
    const r = simulate({ planWeeks: 12, seed: 5_001, days: 1 });
    for (const id of KAWAII_CREATURES) expect(r.collection.creatures[id], id).toBeUndefined();
  });
});

describe('migration vers le catalogue 1.2.0 : application (store et base)', () => {
  let n = 0;
  const S = () => useApp.getState();
  const fakeStorage = () => {
    const data: Record<string, string> = {};
    return { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) } as unknown as Storage;
  };
  beforeEach(() => setClock());

  async function open(dbName: string, now: number) {
    resetStoreForTests();
    configureStore({ dbName, storage: fakeStorage() });
    setClock(() => now);
    await S().init();
  }

  it('une sauvegarde de la version 1.1.0 s\'ouvre en 1.2.0 : version du catalogue mise à jour, nouveautés en file, rien ne recule', async () => {
    const { r, now, collection } = existingUser();
    const snap: Snapshot = { profile: r.profile, collection, journal: r.journal, meta: {} };
    const json = JSON.stringify(buildBackup(snap, now, '1.1.0'));
    const dbName = `migration-${++n}-${Math.random().toString(36).slice(2)}`;
    await open(dbName, now);
    const res = await S().importBackup(json, 'replace');
    expect(res.ok, res.errors.join(' ')).toBe(true);

    const col = S().collection as CollectionState;
    expect(col.catalogVersionSeen).toBe(CATALOG.version);
    for (const id of Object.keys(collection.creatures)) expect(col.creatures[id], id).toEqual(collection.creatures[id]);
    const added = Object.keys(col.creatures).filter((id) => !collection.creatures[id]);
    expect(added.length).toBeGreaterThan(MAX_PER_SESSION);
    expect(added.every(isExpectedNewcomer)).toBe(true);

    const pending = S().pendingCelebrations;
    const creatureCel = pending.filter((c) => c.kind === 'creature' || c.kind === 'evolution');
    expect(creatureCel).toHaveLength(added.length);
    expect(new Set(pending.map((c) => c.id)).size).toBe(pending.length);

    // Première session : 3 célébrations jouées puis acquittées ; le reste est conservé.
    const shown = new Set<string>();
    for (;;) {
      const next = nextCelebration(S().pendingCelebrations, shown, now);
      if (!next) break;
      shown.add(next.id);
      S().ackCelebration(next.id);
    }
    expect(shown.size).toBe(MAX_PER_SESSION);
    const left = S().pendingCelebrations.length;
    expect(left).toBe(pending.length - MAX_PER_SESSION);

    // Fermeture et réouverture de l'app : la file restante est toujours là, sans doublon, et rien de plus n'apparaît.
    await S().flush();
    await open(dbName, now + 60_000);
    const reopened = S().collection as CollectionState;
    expect(reopened.catalogVersionSeen).toBe(CATALOG.version);
    expect(Object.keys(reopened.creatures).sort()).toEqual(Object.keys(col.creatures).sort());
    expect(S().pendingCelebrations).toHaveLength(left);
    expect(new Set(S().pendingCelebrations.map((c) => c.id)).size).toBe(left);
    // Deuxième session : 3 de plus (ou moins s'il n'en reste pas).
    const shown2 = new Set<string>();
    for (;;) {
      const next = nextCelebration(S().pendingCelebrations, shown2, now);
      if (!next) break;
      shown2.add(next.id);
      S().ackCelebration(next.id);
    }
    expect(shown2.size).toBe(Math.min(MAX_PER_SESSION, left));
    // Les fiches vues ne sont plus « Nouveau », les autres le restent.
    const col2 = S().collection as CollectionState;
    const ackedCreatures = pending
      .filter((c) => (c.kind === 'creature' || c.kind === 'evolution') && (shown.has(c.id) || shown2.has(c.id)))
      .map((c) => (c as { creatureId: string }).creatureId);
    expect(added.filter((id) => col2.creatures[id].revealedAt !== undefined).sort()).toEqual(ackedCreatures.sort());
  });
});
