/** Fabriques de données pour les tests du module « Sorties ». */
import { tsAtClock, type AnxietyEpisode, type CheckIn, type DayKey, type LadderItem, type Outing, type OutingOutcome, type Wellbeing, emptyWellbeing } from '../../src/engine';

export const TZ = 'Europe/Paris';
export const CUTOFF = 120;
let n = 0;
const uid = (p: string) => `${p}${++n}`;

export const at = (day: DayKey, hhmm = '10:00') => tsAtClock(day, hhmm, CUTOFF, TZ);

export function item(name: string, difficulty: number, order: number, extra: Partial<LadderItem> = {}): LadderItem {
  return { id: uid('it'), name, difficulty, accompanied: false, place: 'quartier', order, status: 'active', createdAt: 1000 + order, ...extra };
}

/** Une échelle de 5 marches : 2, 3, 4, 5, 7. */
export function ladder5(): LadderItem[] {
  return [item('Devant ma porte', 2, 0), item('Tour de l’immeuble', 3, 1), item('Boulangerie', 4, 2), item('Marcher 10 min', 5, 3), item('Supermarché', 7, 4)];
}

export interface OutingOpts {
  day: DayKey;
  hhmm?: string;
  outcome?: OutingOutcome;
  peak?: number | null;
  before?: number | null;
  end?: number | null;
  accompanied?: boolean;
  durationMin?: number;
  helped?: Outing['helped'];
}

/** Une sortie dont le bilan est fait. */
export function outing(it: LadderItem | null, o: OutingOpts): Outing {
  const ts = at(o.day, o.hhmm ?? '10:00');
  const dur = o.durationMin ?? 20;
  return {
    id: uid('ou'),
    itemId: it?.id ?? null,
    label: it?.name ?? 'Une sortie',
    difficulty: it?.difficulty ?? null,
    dayKey: o.day,
    ts,
    accompanied: o.accompanied ?? false,
    anxietyBefore: o.before === undefined ? 5 : o.before,
    peak: o.peak === undefined ? 4 : o.peak,
    anxietyEnd: o.end === undefined ? 2 : o.end,
    outcome: o.outcome ?? 'faite',
    helped: o.helped ?? [],
    sos: 0,
    mood: 4,
    startedAt: ts,
    endedAt: ts + dur * 60_000,
    durationSec: dur * 60,
    createdAt: ts,
  };
}

export function episode(day: DayKey, intensity: number, hhmm = '15:00', extra: Partial<AnxietyEpisode> = {}): AnxietyEpisode {
  const ts = at(day, hhmm);
  return { id: uid('ep'), ts, dayKey: day, place: 'dehors', intensity, symptoms: ['palpitations'], trigger: 'foule', helped: [], createdAt: ts, ...extra };
}

export const checkin = (day: DayKey, feeling: CheckIn['feeling'], badDay = false): CheckIn => ({ dayKey: day, feeling, badDay, ts: at(day, '08:00') });

export function wellbeing(over: Partial<Wellbeing> = {}): Wellbeing {
  return { ...emptyWellbeing(), ...over };
}

/** Deux sorties calmes de suite : la situation est acquise. */
export function acquire(it: LadderItem, d1: DayKey, d2: DayKey): Outing[] {
  return [outing(it, { day: d1, peak: 3 }), outing(it, { day: d2, peak: 4 })];
}
