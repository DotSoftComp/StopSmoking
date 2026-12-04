/**
 * Actions du module « Sorties » (échelle, sorties, épisodes, carnet, check-in, réglages).
 * Séparées de `index.ts` pour qu'il reste lisible : ce fichier reçoit les outils internes du store (état, validation,
 * écriture) et renvoie les actions, que `index.ts` fusionne dans `useApp`. Les règles (progression, suggestions,
 * statistiques) vivent dans `src/engine`, jamais ici.
 */
import {
  CARNET_MAX,
  GOAL_MAX,
  NAME_MAX,
  NOTE_MAX_OUTING,
  TEMPLATES_BY_ID,
  cleanKeywords,
  cleanText,
  clampScale,
  dayKeyForProfile,
  insertionIndex,
  isEpisodePlace,
  isEpisodeTrigger,
  isFeeling,
  isHelp,
  isLadderPlace,
  isOutcome,
  isSymptom,
  ladderItemFromTemplate,
  randomId,
  renumber,
  sortLadder,
  type AnxietyEpisode,
  type CarnetEntry,
  type CheckIn,
  type DayKey,
  type EpisodePlace,
  type EpisodeTrigger,
  type Feeling,
  type HelpId,
  type LadderItem,
  type LadderPlace,
  type LadderStatus,
  type Outing,
  type OutingOutcome,
  type Profile,
  type SymptomId,
  type Wellbeing,
  type WellbeingSettings,
} from '../engine';
import type { Mutation } from '../db';
import { getNow } from './clock';

/** Erreur d'action (le store fournit sa propre classe ; on n'en dépend pas pour éviter une importation circulaire). */
type Fail = (code: 'invalid' | 'not_found', message: string) => never;

/** Brouillon du carnet, conservé jusqu'à l'enregistrement. */
export interface CarnetDraft {
  text: string;
  mood: Feeling | null;
  promptId?: string;
  keywords: string[];
  /** Page en cours de modification (absent = nouvelle page). */
  entryId?: string;
  ts: number;
}

/** Outils internes fournis par `index.ts`. */
export interface WellbeingDeps {
  need(): { profile: Profile; wellbeing: Wellbeing; now: number; today: DayKey };
  /** Applique un nouveau module (état + réévaluation du jeu + écriture), un seul chemin d'écriture. */
  write(next: Wellbeing, mutation: Mutation, now: number): void;
  persistMeta(key: string, value: unknown): void;
  setDraft(d: CarnetDraft | null): void;
  fail: Fail;
}

export interface LadderItemInput {
  name: string;
  difficulty: number;
  accompanied?: boolean;
  place?: LadderPlace;
  detail?: string;
  templateId?: string;
}

export interface LadderItemPatch {
  name?: string;
  difficulty?: number;
  accompanied?: boolean;
  place?: LadderPlace;
  /** `null` efface. */
  detail?: string | null;
  status?: LadderStatus;
}

export interface PrepareOutingInput {
  /** Situation de l'échelle visée (ou null pour une sortie libre). */
  itemId?: string | null;
  /** Nom de la sortie libre. */
  label?: string;
  accompanied?: boolean;
}

export interface OutingPatch {
  accompanied?: boolean;
  anxietyBefore?: number | null;
  goal?: string | null;
  peak?: number | null;
  anxietyEnd?: number | null;
  helped?: HelpId[];
  mood?: Feeling | null;
  note?: string | null;
  outcome?: OutingOutcome | null;
  label?: string;
}

export interface EpisodeInput {
  place?: EpisodePlace | null;
  intensity: number;
  symptoms?: SymptomId[];
  trigger?: EpisodeTrigger | null;
  durationMin?: number | null;
  helped?: HelpId[];
  note?: string | null;
  /** Instant (défaut : maintenant). */
  ts?: number;
}

export interface CarnetInput {
  text: string;
  mood?: Feeling | null;
  promptId?: string;
  keywords?: string[];
  /** Page à modifier. */
  id?: string;
}

export interface WellbeingActions {
  addLadderItem(input: LadderItemInput): LadderItem;
  addLadderTemplates(templateIds: string[]): LadderItem[];
  updateLadderItem(id: string, patch: LadderItemPatch): void;
  moveLadderItem(id: string, delta: -1 | 1): void;
  sortLadderByDifficulty(): void;
  removeLadderItem(id: string): LadderItem | null;
  restoreLadderItem(item: LadderItem): void;

  prepareOuting(input: PrepareOutingInput): string;
  updateOuting(id: string, patch: OutingPatch): void;
  beginOuting(id: string): void;
  endOuting(id: string): void;
  finishOuting(id: string, outcome: OutingOutcome, patch?: OutingPatch): Outing;
  noteSos(id: string): void;
  deleteOuting(id: string): Outing | null;
  restoreOuting(o: Outing): void;

  logEpisode(input: EpisodeInput): string;
  deleteEpisode(id: string): AnxietyEpisode | null;
  restoreEpisode(e: AnxietyEpisode): void;

  saveCarnetEntry(input: CarnetInput): CarnetEntry;
  deleteCarnetEntry(id: string): CarnetEntry | null;
  restoreCarnetEntry(e: CarnetEntry): void;
  setCarnetDraft(d: Omit<CarnetDraft, 'ts'> | null): void;

  /** Check-in du matin : ressenti de 1 à 5 et/ou « pas aujourd'hui ». `feeling: null` efface le ressenti. */
  setCheckin(input: { feeling?: Feeling | null; badDay?: boolean }): CheckIn;
  markOutingsIntroSeen(): void;
  setOutingsCardHidden(hidden: boolean): void;
  /** « Autre idée » pour une carte : avance dans la liste des idées du jour. */
  anotherIdea(card: 'gentle' | 'step' | 'home'): void;
}

const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? clampScale(x) : null);

export function createWellbeingActions(d: WellbeingDeps): WellbeingActions {
  const { need, write, fail } = d;

  const withCheckin = (w: Wellbeing, c: CheckIn): CheckIn[] => [...w.checkins.filter((x) => x.dayKey !== c.dayKey), c];

  function applyOutingPatch(o: Outing, p: OutingPatch): Outing {
    const n: Outing = { ...o };
    if (p.accompanied !== undefined) n.accompanied = !!p.accompanied;
    if (p.anxietyBefore !== undefined) n.anxietyBefore = num(p.anxietyBefore);
    if (p.peak !== undefined) n.peak = num(p.peak);
    if (p.anxietyEnd !== undefined) n.anxietyEnd = num(p.anxietyEnd);
    if (p.goal !== undefined) {
      const g = cleanText(p.goal, GOAL_MAX);
      if (g) n.goal = g;
      else delete n.goal;
    }
    if (p.note !== undefined) {
      const t = cleanText(p.note, NOTE_MAX_OUTING);
      if (t) n.note = t;
      else delete n.note;
    }
    if (p.helped !== undefined) n.helped = [...new Set(p.helped.filter(isHelp))];
    if (p.mood !== undefined) n.mood = p.mood === null ? null : isFeeling(p.mood) ? p.mood : null;
    if (p.outcome !== undefined) {
      if (p.outcome !== null && !isOutcome(p.outcome)) fail('invalid', 'Issue de sortie inconnue.');
      n.outcome = p.outcome;
    }
    if (p.label !== undefined) {
      const l = cleanText(p.label, NAME_MAX);
      if (l) n.label = l;
    }
    return n;
  }

  /** Remplace une sortie dans le module et écrit. */
  function saveOuting(c: ReturnType<typeof need>, next: Outing): void {
    write({ ...c.wellbeing, outings: c.wellbeing.outings.map((x) => (x.id === next.id ? next : x)) }, { outings: { put: [next] } }, c.now);
  }

  function findOuting(c: ReturnType<typeof need>, id: string): Outing {
    const o = c.wellbeing.outings.find((x) => x.id === id);
    if (!o) fail('not_found', 'Sortie introuvable.');
    return o as Outing;
  }

  return {
    // ── échelle ──

    addLadderItem(input) {
      const c = need();
      const name = cleanText(input.name, NAME_MAX);
      if (!name) fail('invalid', 'Donne un nom à cette situation.');
      const difficulty = clampScale(input.difficulty);
      const tpl = input.templateId ? TEMPLATES_BY_ID[input.templateId] : undefined;
      const item: LadderItem = {
        id: randomId('lg_'),
        ...(input.templateId ? { templateId: input.templateId } : {}),
        name: name as string,
        difficulty,
        accompanied: input.accompanied ?? tpl?.accompanied ?? false,
        place: input.place && isLadderPlace(input.place) ? input.place : (tpl?.place ?? 'autre'),
        ...(cleanText(input.detail, 80) ? { detail: cleanText(input.detail, 80) } : {}),
        order: 0,
        status: 'active',
        createdAt: c.now,
      };
      const sorted = sortLadder(c.wellbeing.ladder);
      sorted.splice(insertionIndex(sorted, difficulty), 0, item);
      const ladder = renumber(sorted);
      const before = new Map(c.wellbeing.ladder.map((x) => [x.id, x.order]));
      write({ ...c.wellbeing, ladder }, { ladder: { put: ladder.filter((x) => before.get(x.id) !== x.order) } }, c.now);
      return ladder.find((x) => x.id === item.id) as LadderItem;
    },

    addLadderTemplates(templateIds) {
      const c = need();
      const have = new Set(c.wellbeing.ladder.map((x) => x.templateId).filter(Boolean));
      let list = sortLadder(c.wellbeing.ladder);
      const added: LadderItem[] = [];
      for (const tid of templateIds) {
        const tpl = TEMPLATES_BY_ID[tid];
        if (!tpl || have.has(tid)) continue;
        have.add(tid);
        const item = ladderItemFromTemplate(tpl, randomId('lg_'), 0, c.now);
        list = [...list];
        list.splice(insertionIndex(list, item.difficulty), 0, item);
        added.push(item);
      }
      if (added.length === 0) return [];
      const ladder = renumber(list);
      const before = new Map(c.wellbeing.ladder.map((x) => [x.id, x.order]));
      write({ ...c.wellbeing, ladder }, { ladder: { put: ladder.filter((x) => before.get(x.id) !== x.order) } }, c.now);
      const ids = new Set(added.map((x) => x.id));
      return ladder.filter((x) => ids.has(x.id));
    },

    updateLadderItem(id, patch) {
      const c = need();
      const cur = c.wellbeing.ladder.find((x) => x.id === id);
      if (!cur) fail('not_found', 'Situation introuvable.');
      const next: LadderItem = { ...(cur as LadderItem) };
      if (patch.name !== undefined) {
        const nm = cleanText(patch.name, NAME_MAX);
        if (!nm) fail('invalid', 'Donne un nom à cette situation.');
        next.name = nm as string;
      }
      if (patch.difficulty !== undefined) next.difficulty = clampScale(patch.difficulty);
      if (patch.accompanied !== undefined) next.accompanied = !!patch.accompanied;
      if (patch.place !== undefined && isLadderPlace(patch.place)) next.place = patch.place;
      if (patch.detail !== undefined) {
        const dt = cleanText(patch.detail, 80);
        if (dt) next.detail = dt;
        else delete next.detail;
      }
      if (patch.status !== undefined) next.status = patch.status;
      write({ ...c.wellbeing, ladder: c.wellbeing.ladder.map((x) => (x.id === id ? next : x)) }, { ladder: { put: [next] } }, c.now);
    },

    moveLadderItem(id, delta) {
      const c = need();
      const sorted = sortLadder(c.wellbeing.ladder);
      const i = sorted.findIndex((x) => x.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= sorted.length) return;
      [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
      const ladder = renumber(sorted);
      const before = new Map(c.wellbeing.ladder.map((x) => [x.id, x.order]));
      write({ ...c.wellbeing, ladder }, { ladder: { put: ladder.filter((x) => before.get(x.id) !== x.order) } }, c.now);
    },

    sortLadderByDifficulty() {
      const c = need();
      const sorted = [...c.wellbeing.ladder].sort((a, b) => a.difficulty - b.difficulty || a.order - b.order || a.createdAt - b.createdAt);
      const ladder = renumber(sorted);
      const before = new Map(c.wellbeing.ladder.map((x) => [x.id, x.order]));
      write({ ...c.wellbeing, ladder }, { ladder: { put: ladder.filter((x) => before.get(x.id) !== x.order) } }, c.now);
    },

    removeLadderItem(id) {
      const c = need();
      const cur = c.wellbeing.ladder.find((x) => x.id === id);
      if (!cur) return null;
      const ladder = renumber(sortLadder(c.wellbeing.ladder.filter((x) => x.id !== id)));
      const before = new Map(c.wellbeing.ladder.map((x) => [x.id, x.order]));
      write({ ...c.wellbeing, ladder }, { ladder: { del: [id], put: ladder.filter((x) => before.get(x.id) !== x.order) } }, c.now);
      return cur;
    },

    restoreLadderItem(item) {
      const c = need();
      if (c.wellbeing.ladder.some((x) => x.id === item.id)) return;
      const sorted = sortLadder(c.wellbeing.ladder);
      sorted.splice(Math.min(Math.max(0, item.order), sorted.length), 0, item);
      const ladder = renumber(sorted);
      const before = new Map(c.wellbeing.ladder.map((x) => [x.id, x.order]));
      write({ ...c.wellbeing, ladder }, { ladder: { put: ladder.filter((x) => x.id === item.id || before.get(x.id) !== x.order) } }, c.now);
    },

    // ── sorties ──

    prepareOuting(input) {
      const c = need();
      const item = input.itemId ? c.wellbeing.ladder.find((x) => x.id === input.itemId) : undefined;
      if (input.itemId && !item) fail('not_found', 'Situation introuvable.');
      // Une préparation déjà ouverte aujourd'hui pour la même situation est reprise (retour arrière, rechargement).
      const open = c.wellbeing.outings.find((o) => o.outcome === null && o.startedAt === undefined && o.dayKey === c.today && (item ? o.itemId === item.id : o.itemId === null && o.label === (cleanText(input.label, NAME_MAX) ?? 'Une sortie')));
      if (open) return open.id;
      const label = item ? item.name : (cleanText(input.label, NAME_MAX) ?? 'Une sortie');
      const o: Outing = {
        id: randomId('ou_'),
        itemId: item ? item.id : null,
        label,
        difficulty: item ? item.difficulty : null,
        dayKey: c.today,
        ts: c.now,
        accompanied: input.accompanied ?? item?.accompanied ?? false,
        anxietyBefore: null,
        peak: null,
        anxietyEnd: null,
        outcome: null,
        helped: [],
        sos: 0,
        mood: null,
        createdAt: c.now,
      };
      write({ ...c.wellbeing, outings: [...c.wellbeing.outings, o] }, { outings: { put: [o] } }, c.now);
      return o.id;
    },

    updateOuting(id, patch) {
      const c = need();
      saveOuting(c, applyOutingPatch(findOuting(c, id), patch));
    },

    beginOuting(id) {
      const c = need();
      const o = findOuting(c, id);
      if (o.startedAt !== undefined) return;
      saveOuting(c, { ...o, startedAt: c.now, ts: c.now, dayKey: c.today });
    },

    endOuting(id) {
      const c = need();
      const o = findOuting(c, id);
      if (o.endedAt !== undefined) return;
      const start = o.startedAt ?? c.now;
      saveOuting(c, { ...o, endedAt: c.now, durationSec: Math.max(0, Math.round((c.now - start) / 1000)) });
    },

    finishOuting(id, outcome, patch = {}) {
      const c = need();
      if (!isOutcome(outcome)) fail('invalid', 'Issue de sortie inconnue.');
      let o = applyOutingPatch(findOuting(c, id), { ...patch, outcome });
      // Les sorties « faite » ou « partielle » ont un départ et un retour ; une sortie tentée ou remise peut n'en avoir aucun.
      if (o.startedAt !== undefined && o.endedAt === undefined) o = { ...o, endedAt: c.now, durationSec: Math.max(0, Math.round((c.now - o.startedAt) / 1000)) };
      saveOuting(c, o);
      return o;
    },

    noteSos(id) {
      const c = need();
      const o = findOuting(c, id);
      saveOuting(c, { ...o, sos: o.sos + 1 });
    },

    deleteOuting(id) {
      const c = need();
      const o = c.wellbeing.outings.find((x) => x.id === id);
      if (!o) return null;
      write({ ...c.wellbeing, outings: c.wellbeing.outings.filter((x) => x.id !== id) }, { outings: { del: [id] } }, c.now);
      return o;
    },

    restoreOuting(o) {
      const c = need();
      if (c.wellbeing.outings.some((x) => x.id === o.id)) return;
      write({ ...c.wellbeing, outings: [...c.wellbeing.outings, o] }, { outings: { put: [o] } }, c.now);
    },

    // ── épisodes ──

    logEpisode(input) {
      const c = need();
      const ts = input.ts ?? c.now;
      if (ts > c.now + 60_000) fail('invalid', "Cette heure n'est pas encore arrivée.");
      const note = cleanText(input.note, NOTE_MAX_OUTING);
      const e: AnxietyEpisode = {
        id: randomId('ep_'),
        ts,
        dayKey: dayKeyForProfile(c.profile, ts),
        place: input.place && isEpisodePlace(input.place) ? input.place : null,
        intensity: clampScale(input.intensity),
        symptoms: [...new Set((input.symptoms ?? []).filter(isSymptom))],
        trigger: input.trigger && isEpisodeTrigger(input.trigger) ? input.trigger : null,
        ...(typeof input.durationMin === 'number' && Number.isFinite(input.durationMin) && input.durationMin > 0 ? { durationMin: Math.min(600, Math.round(input.durationMin)) } : {}),
        helped: [...new Set((input.helped ?? []).filter(isHelp))],
        ...(note ? { note } : {}),
        createdAt: c.now,
      };
      write({ ...c.wellbeing, episodes: [...c.wellbeing.episodes, e] }, { episodes: { put: [e] } }, c.now);
      return e.id;
    },

    deleteEpisode(id) {
      const c = need();
      const e = c.wellbeing.episodes.find((x) => x.id === id);
      if (!e) return null;
      write({ ...c.wellbeing, episodes: c.wellbeing.episodes.filter((x) => x.id !== id) }, { episodes: { del: [id] } }, c.now);
      return e;
    },

    restoreEpisode(e) {
      const c = need();
      if (c.wellbeing.episodes.some((x) => x.id === e.id)) return;
      write({ ...c.wellbeing, episodes: [...c.wellbeing.episodes, e] }, { episodes: { put: [e] } }, c.now);
    },

    // ── carnet ──

    saveCarnetEntry(input) {
      const c = need();
      const text = cleanText(input.text, CARNET_MAX);
      if (!text) fail('invalid', 'Écris au moins quelques mots, ou garde juste le brouillon.');
      const old = input.id ? c.wellbeing.carnet.find((x) => x.id === input.id) : undefined;
      const entry: CarnetEntry = {
        id: old?.id ?? randomId('cn_'),
        dayKey: old?.dayKey ?? c.today,
        ts: old?.ts ?? c.now,
        mood: input.mood === undefined ? (old?.mood ?? null) : input.mood === null ? null : isFeeling(input.mood) ? input.mood : null,
        text: text as string,
        ...((input.promptId ?? old?.promptId) ? { promptId: input.promptId ?? old?.promptId } : {}),
        keywords: cleanKeywords(input.keywords ?? old?.keywords ?? []),
        updatedAt: c.now,
      };
      const carnet = old ? c.wellbeing.carnet.map((x) => (x.id === entry.id ? entry : x)) : [...c.wellbeing.carnet, entry];
      write({ ...c.wellbeing, carnet }, { carnet: { put: [entry] } }, c.now);
      d.setDraft(null);
      return entry;
    },

    deleteCarnetEntry(id) {
      const c = need();
      const e = c.wellbeing.carnet.find((x) => x.id === id);
      if (!e) return null;
      write({ ...c.wellbeing, carnet: c.wellbeing.carnet.filter((x) => x.id !== id) }, { carnet: { del: [id] } }, c.now);
      return e;
    },

    restoreCarnetEntry(e) {
      const c = need();
      if (c.wellbeing.carnet.some((x) => x.id === e.id)) return;
      write({ ...c.wellbeing, carnet: [...c.wellbeing.carnet, e] }, { carnet: { put: [e] } }, c.now);
    },

    setCarnetDraft(draft) {
      // Un brouillon sans texte, sans humeur et sans mot-clé n'est pas gardé (la question proposée ne compte pas).
      if (!draft || (draft.text.trim().length === 0 && draft.mood === null && draft.keywords.length === 0)) {
        d.setDraft(null);
        return;
      }
      d.setDraft({ ...draft, text: draft.text.slice(0, CARNET_MAX), keywords: cleanKeywords(draft.keywords), ts: getNow() });
    },

    // ── check-in et réglages ──

    setCheckin(input) {
      const c = need();
      const old = c.wellbeing.checkins.find((x) => x.dayKey === c.today);
      const feeling = input.feeling === undefined ? (old?.feeling ?? null) : input.feeling === null ? null : isFeeling(input.feeling) ? input.feeling : null;
      const ci: CheckIn = { dayKey: c.today, feeling, badDay: input.badDay === undefined ? (old?.badDay ?? false) : !!input.badDay, ts: c.now };
      write({ ...c.wellbeing, checkins: withCheckin(c.wellbeing, ci) }, { checkins: { put: [ci] } }, c.now);
      return ci;
    },

    markOutingsIntroSeen() {
      const c = need();
      if (c.wellbeing.settings.introSeenAt !== undefined) return;
      const settings = { ...c.wellbeing.settings, introSeenAt: c.now };
      write({ ...c.wellbeing, settings }, { settings }, c.now);
    },

    setOutingsCardHidden(hidden) {
      const c = need();
      const settings: WellbeingSettings = { ...c.wellbeing.settings, cardHidden: hidden };
      if (!hidden) delete settings.cardHidden;
      write({ ...c.wellbeing, settings }, { settings }, c.now);
    },

    anotherIdea(card) {
      const c = need();
      const cur = c.wellbeing.settings.ideas;
      const base = cur && cur.dayKey === c.today ? cur : { dayKey: c.today, gentle: 0, step: 0, home: 0 };
      const ideas = { ...base, [card]: base[card] + 1 };
      const settings = { ...c.wellbeing.settings, ideas };
      write({ ...c.wellbeing, settings }, { settings }, c.now);
    },
  };
}
