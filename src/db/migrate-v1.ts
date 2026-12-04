/**
 * Migration depuis l'ancienne version (localStorage « stop-smoking-v1 »).
 * Idempotente (ids déterministes + marqueur) et non destructive (l'ancienne clé n'est jamais supprimée).
 */
import { dayKeyOf } from '../engine/days';
import { DEFAULT_CUTOFF_MIN, newProfile } from '../engine/profile';
import type { Profile, Smoke } from '../engine/types';
import type { Repo } from './repo';

export const V1_KEY = 'stop-smoking-v1';
export const V1_MIGRATED_KEY = 'stop-smoking-v1-migrated';

/** Forme minimale de localStorage (testable sans navigateur). */
export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

/** Données v1 lues telles quelles. */
export interface V1Data {
  smokes: Array<{ id: string; timestamp: number }>;
  settings: { initialDailyCount: number; ultimateGoal: number; reductionRate: number; name: string; minIntervalMinutes: number };
  setupComplete: boolean;
}

/** Lit et valide la forme v1. Renvoie null si la valeur est absente ou illisible. */
export function parseV1(raw: string | null): V1Data | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<V1Data> & { logs?: Array<{ date: string; count: number }> };
    const smokes: V1Data['smokes'] = [];
    if (Array.isArray(p.smokes)) {
      for (const s of p.smokes) {
        if (s && typeof s.timestamp === 'number' && Number.isFinite(s.timestamp) && s.timestamp > 0) {
          smokes.push({ id: String(s.id ?? `${s.timestamp}`), timestamp: s.timestamp });
        }
      }
    } else if (Array.isArray(p.logs)) {
      // Format v0 (compte par jour) : une cigarette par unité, à midi.
      for (const l of p.logs) {
        const base = new Date(`${l.date}T12:00:00`).getTime();
        if (!Number.isFinite(base)) continue;
        for (let i = 0; i < (l.count | 0); i++) smokes.push({ id: `v0-${l.date}-${i}`, timestamp: base + i * 60_000 });
      }
    }
    const st = (p.settings ?? {}) as Partial<V1Data['settings']>;
    return {
      smokes,
      settings: {
        initialDailyCount: Number(st.initialDailyCount) || 20,
        ultimateGoal: Number(st.ultimateGoal) || 0,
        reductionRate: Number(st.reductionRate) || 10,
        name: typeof st.name === 'string' ? st.name : '',
        minIntervalMinutes: Number(st.minIntervalMinutes) || 0,
      },
      setupComplete: !!p.setupComplete,
    };
  } catch {
    return null;
  }
}

/** Durée de plan la plus proche d'après le taux de réduction v1 (% par semaine). */
export function planWeeksFromRate(rate: number): 8 | 10 | 12 {
  if (rate >= 14) return 8;
  if (rate >= 9) return 10;
  return 12;
}

/** Convertit les données v1 en profil et cigarettes. Pur. */
export function v1ToModel(v1: V1Data, now: number, tz?: string): { profile: Profile; smokes: Smoke[] } {
  const seen = new Set<string>();
  const smokes: Smoke[] = [];
  for (const s of v1.smokes) {
    const id = `v1-${s.id}`;
    if (seen.has(id) || s.timestamp > now + 86_400_000) continue;
    seen.add(id);
    smokes.push({ id, ts: s.timestamp, dayKey: dayKeyOf(s.timestamp, DEFAULT_CUTOFF_MIN, tz), source: 'live', createdAt: s.timestamp });
  }
  smokes.sort((a, b) => a.ts - b.ts);
  const startTs = smokes.length > 0 ? Math.min(smokes[0].ts, now) : now;
  const st = v1.settings;
  const baseline = Math.min(60, Math.max(1, Math.round(st.initialDailyCount)));
  const profile = newProfile(
    {
      name: st.name,
      baseline,
      goalMode: 'reduction',
      target: Math.min(baseline, Math.max(0, Math.round(st.ultimateGoal))),
      planWeeks: planWeeksFromRate(st.reductionRate),
      timerMode: st.minIntervalMinutes > 0 ? 'regular' : 'free',
      tz,
    },
    startTs,
  );
  profile.createdAt = startTs;
  return { profile, smokes };
}

/** Résultat de la migration. */
export type MigrationStatus = 'none' | 'migrated' | 'already' | 'skipped';

/**
 * Migre le localStorage v1 vers la base. Ne fait rien s'il n'y a rien à migrer, si c'est déjà fait,
 * ou si un profil existe déjà (on n'écrase jamais). Marque la migration dans la base ET dans localStorage.
 */
export async function migrateFromLocalStorage(
  repo: Repo,
  storage: StorageLike | undefined,
  now: number,
  tz?: string,
): Promise<{ status: MigrationStatus; smokes: number }> {
  if (!storage) return { status: 'none', smokes: 0 };
  let raw: string | null = null;
  let marked: string | null = null;
  try {
    raw = storage.getItem(V1_KEY);
    marked = storage.getItem(V1_MIGRATED_KEY);
  } catch {
    return { status: 'none', smokes: 0 };
  }
  const snap = await repo.load();
  if (marked || snap.meta.migratedV1) return { status: 'already', smokes: 0 };
  const v1 = parseV1(raw);
  if (!v1 || (!v1.setupComplete && v1.smokes.length === 0)) return { status: 'none', smokes: 0 };
  const mark = (status: MigrationStatus, n: number) => {
    try {
      storage.setItem(V1_MIGRATED_KEY, JSON.stringify({ at: now, status, smokes: n }));
    } catch {
      /* stockage plein ou bloqué : la marque en base suffit */
    }
  };
  if (snap.profile) {
    await repo.commit({ meta: { migratedV1: { at: now, status: 'skipped', smokes: 0 } } });
    mark('skipped', 0);
    return { status: 'skipped', smokes: 0 };
  }
  const { profile, smokes } = v1ToModel(v1, now, tz);
  await repo.commit({ profile, smokes: { put: smokes }, meta: { migratedV1: { at: now, status: 'migrated', smokes: smokes.length } } });
  mark('migrated', smokes.length);
  return { status: 'migrated', smokes: smokes.length };
}
