/**
 * Échelle de sorties : progression par situation et moteur de suggestion « sortie du jour ».
 *
 * Fonctions pures et déterministes (aucun Math.random, l'heure est un paramètre). Esprit : on avance à son rythme,
 * on peut répéter, redescendre ou sauter un palier, sans pénalité. « Pas aujourd'hui » est toujours légitime.
 *
 * Règles retenues (toutes testées, voir tests/outings-engine.test.ts) :
 *
 * 1. Tentative : une sortie dont le bilan est fait et dont l'issue est `faite`, `partielle` ou `tentee`
 *    (`reportee` ne compte pour rien). Les tentatives sont lues dans l'ordre du temps.
 * 2. Sortie difficile : pic d'anxiété ≥ 8, ou retour anticipé (`partielle`), ou sortie `tentee` sans aller au bout.
 * 3. Sortie calme : `faite` avec un pic ≤ 5 (à défaut de pic, anxiété finale ≤ 3).
 * 4. Situation acquise (état durable une fois atteint) : parmi ses 3 dernières tentatives il y a au moins 2 sorties
 *    calmes (qui comptent : une situation prévue seule ne s'acquiert pas en étant accompagnée) et la dernière n'est pas
 *    difficile ; OU 3 sorties faites de suite dont le pic a baissé d'au moins 3 points, sans dépasser 7.
 *    Une situation peut aussi être déclarée « à l'aise » à la main.
 * 5. Niveau confortable : la difficulté la plus haute parmi les situations acquises (nul tant qu'aucune ne l'est).
 * 6. Palier suivant : la première situation non acquise de l'échelle, dans l'ordre choisi. Il n'est proposé que si le
 *    précédent est acquis (donc seulement après la douce), et seulement s'il ne dépasse pas le niveau confortable de plus de 2.
 * 7. Après une sortie difficile (moins de 8 jours) : plus de palier suivant ; on propose de redescendre (une situation acquise
 *    plus facile, sinon la précédente) et de répéter la même, sans pénalité.
 * 8. Ressenti du matin (1 à 5) : 1 = pas de sortie proposée (juste la maison) ; 2 = très doux (une situation bien en dessous
 *    du niveau confortable) ; 3 = pas de palier suivant ; 4 et 5 = normal. « Pas aujourd'hui » = pas de sortie proposée.
 * 9. Reprise après une pause : 8 à 14 jours sans tentative = pas de palier suivant ; 15 jours ou plus = très doux. Jamais de reproche.
 * 10. Épisode récent d'anxiété : intensité ≥ 8 aujourd'hui ou hier = très doux ; ≥ 7 dans les 3 derniers jours = pas de palier suivant.
 * 11. Heure : à partir de 21 h 30 et avant 6 h, on garde les sorties pour demain (la maison seulement).
 * 12. Déjà une sortie tentée aujourd'hui : on félicite, la maison est proposée, rien de plus (on peut en choisir une autre à la main).
 * 13. Les propositions sont stables toute la journée (graine = jour + sel d'installation) ; « Autre idée » avance dans la
 *     liste des idées possibles de la journée (une par carte).
 */
import { diffDays, wallParts, dayKeyOf } from './days';
import { rngFrom, shuffled } from './rng';
import { sortLadder } from './outing-library';
import { isAttempt, type AnxietyEpisode, type CheckIn, type LadderItem, type Outing, type Wellbeing } from './wellbeing';
import type { DayKey, GameEvent } from './types';

// ───────────── Tentatives, sorties difficiles et calmes ─────────────

/** Instant de référence d'une sortie (départ réel si connu). */
export const outingTime = (o: Outing): number => o.startedAt ?? o.ts;

/** Les tentatives (issue tentée, partielle ou faite), de la plus ancienne à la plus récente. */
export function attemptsOf(outings: readonly Outing[]): Outing[] {
  return outings.filter(isAttempt).sort((a, b) => outingTime(a) - outingTime(b) || (a.id < b.id ? -1 : 1));
}

/** Sortie difficile : pic ≥ 8, retour anticipé ou tentée sans aller au bout. */
export const isHard = (o: Outing): boolean => o.outcome === 'partielle' || o.outcome === 'tentee' || (o.peak !== null && o.peak >= 8);

/** Sortie calme : faite avec un pic ≤ 5 (à défaut de pic, anxiété finale ≤ 3). */
export function isCalm(o: Outing): boolean {
  if (o.outcome !== 'faite') return false;
  if (o.peak !== null) return o.peak <= 5;
  return o.anxietyEnd !== null && o.anxietyEnd <= 3;
}

/**
 * Une sortie compte pour acquérir la situation ? Une situation prévue seule ne s'acquiert pas accompagnée
 * (c'est plus facile) ; une situation prévue accompagnée peut très bien se faire seule.
 */
const countsFor = (item: LadderItem, o: Outing): boolean => item.accompanied || !o.accompanied;

/** Vrai si la fenêtre de tentatives (les plus récentes en dernier) remplit la règle d'acquisition. */
function windowAcquires(item: LadderItem, att: readonly Outing[]): boolean {
  if (att.length === 0) return false;
  const last3 = att.slice(-3);
  const calm = last3.filter((o) => isCalm(o) && countsFor(item, o)).length;
  if (calm >= 2 && !isHard(att[att.length - 1])) return true;
  // Tendance nette à la baisse : trois sorties faites de suite, pic en baisse d'au moins 3 points, sans dépasser 7.
  if (last3.length === 3 && last3.every((o) => o.outcome === 'faite' && o.peak !== null && countsFor(item, o))) {
    const [a, , c] = last3.map((o) => o.peak as number);
    if (a - c >= 3 && c <= 7) return true;
  }
  return false;
}

/** Instant où la situation est devenue acquise (état durable), ou null. `att` : ses tentatives, dans l'ordre. */
export function acquiredAt(item: LadderItem, att: readonly Outing[]): number | null {
  for (let i = 1; i <= att.length; i++) if (windowAcquires(item, att.slice(0, i))) return outingTime(att[i - 1]);
  return null;
}

// ───────────── Vue de l'échelle ─────────────

export type RungState = 'acquise' | 'en_cours' | 'a_venir' | 'sautee';

export interface RungView {
  item: LadderItem;
  state: RungState;
  /** Tentatives comptées (hors sorties remises à plus tard). */
  attempts: number;
  /** Sorties menées à terme. */
  done: number;
  acquiredAt: number | null;
  /** Déclarée à l'aise à la main. */
  manual: boolean;
  lastAt: number | null;
  /** La dernière tentative a été difficile. */
  lastHard: boolean;
}

/** L'échelle avec l'état de chaque situation, dans l'ordre choisi. */
export function buildRungs(ladder: readonly LadderItem[], outings: readonly Outing[]): RungView[] {
  const att = attemptsOf(outings);
  const sorted = sortLadder(ladder);
  const views = sorted.map((item): RungView => {
    const mine = att.filter((o) => o.itemId === item.id);
    const manual = item.status === 'mastered';
    const at = acquiredAt(item, mine);
    const last = mine[mine.length - 1];
    return {
      item,
      state: item.status === 'skipped' ? 'sautee' : manual || at !== null ? 'acquise' : 'a_venir',
      attempts: mine.length,
      done: mine.filter((o) => o.outcome === 'faite').length,
      acquiredAt: manual && at === null ? null : at,
      manual,
      lastAt: last ? outingTime(last) : null,
      lastHard: last ? isHard(last) : false,
    };
  });
  // « En cours » : la première situation non acquise (le palier suivant) et celles déjà essayées.
  const frontier = views.find((v) => v.state === 'a_venir');
  for (const v of views) if (v.state === 'a_venir' && (v === frontier || v.attempts > 0)) v.state = 'en_cours';
  return views;
}

/** Niveau confortable : la difficulté la plus haute parmi les situations acquises (null si aucune). */
export function comfortLevel(rungs: readonly RungView[]): number | null {
  const acquired = rungs.filter((r) => r.state === 'acquise');
  return acquired.length ? Math.max(...acquired.map((r) => r.item.difficulty)) : null;
}

/** Avancement global : situations acquises sur situations actives (les situations sautées ne comptent pas). */
export function ladderProgress(rungs: readonly RungView[]): { acquired: number; total: number } {
  const active = rungs.filter((r) => r.state !== 'sautee');
  return { acquired: active.filter((r) => r.state === 'acquise').length, total: active.length };
}

// ───────────── Suggestion « sortie du jour » ─────────────

export type SuggestionKind = 'gentle' | 'step' | 'home';
export type SuggestionMode = 'start' | 'maintain' | 'repeat' | 'down' | 'stretch' | 'breath' | 'grounding' | 'carnet';
export type HomeId = 'breath' | 'grounding' | 'carnet';

export interface OutingSuggestion {
  /** Stable pour une journée : jour + type + situation. */
  id: string;
  kind: SuggestionKind;
  mode: SuggestionMode;
  /** Situation de l'échelle (cartes « douce » et « un cran au-dessus »). */
  itemId?: string;
  homeId?: HomeId;
  difficulty?: number;
  accompanied?: boolean;
  /** Étiquette de la carte : « Tout doux », « Un cran au-dessus », « À la maison ». */
  label: string;
  title: string;
  text: string;
  /** Combien d'autres idées existent pour cette carte aujourd'hui (0 : « Autre idée » n'a pas d'intérêt). */
  alternatives: number;
}

export type PlanNote =
  | 'empty_ladder'
  | 'bad_day'
  | 'low_mood'
  | 'hard_last'
  | 'pause'
  | 'long_pause'
  | 'episode'
  | 'late'
  | 'done_today'
  | 'big_gap'
  | 'all_acquired'
  | 'first';

export interface PlanOptions {
  /** Fin de journée du profil (minutes depuis minuit) et fuseau. */
  cutoffMin?: number;
  tz?: string;
  /** Sel d'installation (tirages stables propres à chaque personne). */
  salt?: string;
  /** « Autre idée » : décalage par carte pour la journée. */
  ideas?: { gentle?: number; step?: number; home?: number };
}

export interface OutingPlan {
  dayKey: DayKey;
  suggestions: OutingSuggestion[];
  level: number | null;
  /** 0 = la maison seulement · 1 = très doux · 2 = doux · 3 = normal. */
  ambition: 0 | 1 | 2 | 3;
  notes: PlanNote[];
  /** Une phrase douce qui explique le choix du jour. */
  message: string;
}

export const LATE_HOUR = 21.5;
export const EARLY_HOUR = 6;
export const HARD_WINDOW_DAYS = 7;
export const PAUSE_DAYS = 8;
export const LONG_PAUSE_DAYS = 15;
export const MAX_STRETCH = 2;

const HOME_CARDS: Record<HomeId, { title: string; text: string }> = {
  breath: { title: 'Respirer avec une retenue', text: '3 minutes au rythme 5-2-5 : tu inspires, tu retiens, tu expires. Rien d\'autre à faire.' },
  grounding: { title: "L'ancrage 5-4-3-2-1", text: 'Reprendre pied avec les cinq sens, en cinq petites étapes guidées.' },
  carnet: { title: 'Écrire dans ton carnet', text: 'Quelques lignes pour poser ce qui est là. Souffle te propose une question.' },
};

export const homeCard = (id: HomeId): { title: string; text: string } => HOME_CARDS[id];

const MESSAGES: Record<PlanNote, string> = {
  empty_ladder: "Ton échelle est vide pour l'instant. Choisis quelques situations quand tu veux : en attendant, voici des douceurs à la maison.",
  bad_day: "Pas aujourd'hui : c'est un choix légitime, et il ne coûte rien. Voici de quoi prendre soin de toi à la maison.",
  low_mood: "Tu ne te sens pas au top, alors on reste tout doux. Rien à prouver aujourd'hui.",
  hard_last: "La dernière sortie était costaude. Rien à prouver : tu peux la refaire à ton rythme, ou redescendre d'un cran.",
  pause: "Content de te retrouver. On reprend tranquillement, sans rien rattraper.",
  long_pause: "Content de te retrouver. On reprend tout doucement, comme si c'était un nouveau départ : ça n'enlève rien à ce que tu as déjà fait.",
  episode: "Un moment difficile est passé récemment. On garde les propositions douces aujourd'hui.",
  late: "Il se fait tard : on garde les sorties pour demain. Voici de quoi finir la journée en douceur.",
  done_today: "Une sortie aujourd'hui, c'est déjà beaucoup. Le reste de la journée est pour toi.",
  big_gap: "Le prochain palier est un grand pas. Tu peux ajouter une étape intermédiaire dans ton échelle, pour avancer plus doucement.",
  all_acquired: "Tu as apprivoisé toutes les situations de ton échelle. Tu peux en ajouter de nouvelles quand tu en as envie.",
  first: "Pour commencer, on prend la toute première marche, à ton rythme.",
};

/** Ordre de priorité des phrases : la plus utile à la personne d'abord. */
const MESSAGE_ORDER: PlanNote[] = ['bad_day', 'late', 'done_today', 'low_mood', 'hard_last', 'episode', 'long_pause', 'pause', 'empty_ladder', 'big_gap', 'all_acquired', 'first'];

const itemText = (it: LadderItem, extra: string): string => {
  const detail = it.detail ? `${it.detail}. ` : '';
  return `${detail}${extra}`.trim();
};

/**
 * Plan complet de la journée : propositions et contexte. `suggestOutings` n'en renvoie que les propositions.
 * `checkin` est celui du jour (ignoré s'il date d'un autre jour).
 */
export function planOutingDay(
  ladder: readonly LadderItem[],
  outings: readonly Outing[],
  episodes: readonly AnxietyEpisode[],
  checkin: CheckIn | null | undefined,
  now: number,
  opts: PlanOptions = {},
): OutingPlan {
  const cutoff = opts.cutoffMin ?? 120;
  const today = dayKeyOf(now, cutoff, opts.tz);
  const salt = opts.salt ?? 'nuageou';
  const seed = `${salt}:outings:${today}`;
  const notes: PlanNote[] = [];
  const rungs = buildRungs(ladder, outings);
  const level = comfortLevel(rungs);
  const att = attemptsOf(outings);
  const last = att[att.length - 1];
  const ci = checkin && checkin.dayKey === today ? checkin : null;

  let ambition = 3 as 0 | 1 | 2 | 3;
  const cap = (n: 0 | 1 | 2 | 3) => {
    if (n < ambition) ambition = n;
  };

  if (ci?.badDay) {
    cap(0);
    notes.push('bad_day');
  } else if (ci?.feeling === 1) {
    cap(0);
    notes.push('low_mood');
  } else if (ci?.feeling === 2) {
    cap(1);
    notes.push('low_mood');
  } else if (ci?.feeling === 3) cap(2);

  // Heure : on garde les sorties pour demain la nuit tombée.
  const w = wallParts(now, opts.tz);
  const hour = w.h + w.mi / 60;
  if (hour >= LATE_HOUR || hour < EARLY_HOUR) {
    cap(0);
    notes.push('late');
  }

  // Dernière sortie : difficile (moins de 8 jours), pause depuis la dernière tentative.
  const lastDay = last ? dayKeyOf(outingTime(last), cutoff, opts.tz) : null;
  const gap = lastDay ? diffDays(lastDay, today) : null;
  const hardLast = !!last && isHard(last) && gap !== null && gap <= HARD_WINDOW_DAYS;
  if (hardLast) notes.push('hard_last');
  if (gap !== null && gap >= LONG_PAUSE_DAYS) {
    cap(1);
    notes.push('long_pause');
  } else if (gap !== null && gap >= PAUSE_DAYS) {
    cap(2);
    notes.push('pause');
  }

  // Épisode récent.
  const recentEpisode = episodes.some((e) => e.intensity >= 8 && diffDays(e.dayKey, today) >= 0 && diffDays(e.dayKey, today) <= 1);
  const midEpisode = episodes.some((e) => e.intensity >= 7 && diffDays(e.dayKey, today) >= 0 && diffDays(e.dayKey, today) <= 2);
  if (recentEpisode) {
    cap(1);
    notes.push('episode');
  } else if (midEpisode) {
    cap(2);
    notes.push('episode');
  }

  const doneToday = att.some((o) => dayKeyOf(outingTime(o), cutoff, opts.tz) === today);
  if (doneToday) notes.push('done_today');

  const active = rungs.filter((r) => r.state !== 'sautee');
  if (active.length === 0) notes.push('empty_ladder');

  const idea = (k: 'gentle' | 'step' | 'home') => Math.max(0, Math.floor(opts.ideas?.[k] ?? 0));
  const suggestions: OutingSuggestion[] = [];

  const canOuting = ambition >= 1 && !doneToday && active.length > 0;

  if (canOuting) {
    const acquired = active.filter((r) => r.state === 'acquise');
    const frontier = active.find((r) => r.state !== 'acquise') ?? null;
    if (!frontier) notes.push('all_acquired');

    const card = (kind: SuggestionKind, mode: SuggestionMode, label: string, r: RungView, text: string, alternatives: number): OutingSuggestion => ({
      id: `${today}:${kind}:${mode}:${r.item.id}`,
      kind,
      mode,
      itemId: r.item.id,
      difficulty: r.item.difficulty,
      accompanied: r.item.accompanied,
      label,
      title: r.item.name,
      text,
      alternatives,
    });
    /** Idée de rang `shift` dans la liste du jour, mélangée de façon stable (le même jour, les mêmes idées). */
    const pickFrom = <T,>(list: readonly T[], key: string, shift: number): T => {
      const order = shuffled(list, rngFrom(`${seed}:${key}`));
      return order[shift % order.length];
    };

    if (hardLast && last) {
      // Redescendre (une situation acquise plus facile, sinon la précédente de l'échelle) ou répéter la même.
      const hardRung = rungs.find((r) => r.item.id === last.itemId) ?? null;
      const hardDiff = hardRung?.item.difficulty ?? last.difficulty ?? 10;
      const below = active.filter((r) => r.item.id !== hardRung?.item.id && r.item.difficulty < hardDiff);
      const downPool = below.filter((r) => r.state === 'acquise');
      const pool = downPool.length ? downPool : below;
      if (pool.length) {
        const sortedPool = [...pool].sort((a, b) => b.item.difficulty - a.item.difficulty);
        const near = sortedPool.slice(0, 3);
        const r = pickFrom(near, 'down', idea('gentle'));
        suggestions.push(card('gentle', 'down', 'Redescendre', r, itemText(r.item, 'Un palier plus facile, pour reprendre confiance.'), near.length - 1));
      }
      if (hardRung && hardRung.state !== 'sautee') {
        suggestions.push(card('step', 'repeat', 'La refaire', hardRung, itemText(hardRung.item, 'La même, à ton rythme, quand tu te sens prêt.'), 0));
      } else if (!suggestions.length && frontier) {
        suggestions.push(card('gentle', 'start', 'Tout doux', frontier, itemText(frontier.item, 'Un petit pas, à ton rythme.'), 0));
      }
    } else {
      // Carte « tout doux ».
      let gentlePool: RungView[] = [];
      let gentleMode: SuggestionMode = 'maintain';
      if (acquired.length) {
        const limit = ambition === 1 ? Math.max(0, (level ?? 0) - 2) : level ?? 10;
        let pool = acquired.filter((r) => r.item.difficulty <= limit);
        if (pool.length === 0) pool = [[...acquired].sort((a, b) => a.item.difficulty - b.item.difficulty)[0]];
        // Pas deux fois la même de suite si on a le choix.
        const lastId = last?.itemId;
        const fresh = pool.filter((r) => r.item.id !== lastId);
        gentlePool = fresh.length ? fresh : pool;
      } else if (frontier && (ambition >= 2 || frontier.item.difficulty <= 2)) {
        gentlePool = [frontier];
        gentleMode = 'start';
        notes.push('first');
      }
      let gentle: RungView | null = null;
      if (gentlePool.length) {
        gentle = pickFrom(gentlePool, 'gentle', idea('gentle'));
        const sentence = gentleMode === 'start' ? 'Un petit pas pour commencer, à ton rythme.' : 'Tu connais déjà : un moment sûr, pour entretenir ta confiance.';
        suggestions.push(card('gentle', gentleMode, 'Tout doux', gentle, itemText(gentle.item, sentence), gentlePool.length - 1));
      }

      // Carte « un cran au-dessus » : seulement si le précédent est acquis, l'humeur et le contexte le permettent.
      if (ambition >= 3 && acquired.length && frontier) {
        if (frontier.item.difficulty - (level ?? 0) <= MAX_STRETCH) {
          const stretchPool = active.filter(
            (r) => r.state !== 'acquise' && (r === frontier || (rungs.indexOf(r) > rungs.indexOf(frontier) && r.item.difficulty <= frontier.item.difficulty + 1)) && r.item.difficulty - (level ?? 0) <= MAX_STRETCH,
          );
          const r = pickFrom(stretchPool, 'step', idea('step'));
          suggestions.push(card('step', 'stretch', 'Un cran au-dessus', r, itemText(r.item, 'Un petit étirement, juste un cran plus haut. Tu peux t\'arrêter quand tu veux.'), stretchPool.length - 1));
        } else notes.push('big_gap');
      }
    }
  }

  // La maison : toujours présente (deux idées quand on ne propose aucune sortie).
  const recentHigh = episodes.some((e) => e.intensity >= 6 && diffDays(e.dayKey, today) >= 0 && diffDays(e.dayKey, today) <= 1);
  const homeOrder: HomeId[] = recentHigh || ambition === 0 ? ['grounding', 'breath', 'carnet'] : ['breath', 'grounding', 'carnet'];
  // Après un moment difficile ou un jour sans sortie, l'ancrage passe en premier ; sinon l'ordre du jour est tiré (stable).
  const homes = recentHigh || ambition === 0 ? homeOrder : shuffled(homeOrder, rngFrom(`${seed}:home`));
  const wantHome = suggestions.length === 0 ? 2 : 1;
  const hshift = idea('home');
  for (let i = 0; i < wantHome; i++) {
    const id = homes[(hshift + i) % homes.length];
    const c = HOME_CARDS[id];
    suggestions.push({
      id: `${today}:home:${id}`,
      kind: 'home',
      mode: id,
      homeId: id,
      label: 'À la maison',
      title: c.title,
      text: c.text,
      alternatives: homes.length - 1,
    });
  }

  const message = MESSAGE_ORDER.find((n) => notes.includes(n));
  return { dayKey: today, suggestions: suggestions.slice(0, 3), level, ambition, notes, message: message ? MESSAGES[message] : '' };
}

/**
 * Propositions du jour : 1 à 3 cartes (tout doux · un cran au-dessus · à la maison), voir les règles en tête de fichier.
 * Pure et stable pour une journée donnée.
 */
export function suggestOutings(
  ladder: readonly LadderItem[],
  outings: readonly Outing[],
  episodes: readonly AnxietyEpisode[],
  checkin: CheckIn | null | undefined,
  now: number,
  opts: PlanOptions = {},
): OutingSuggestion[] {
  return planOutingDay(ladder, outings, episodes, checkin, now, opts).suggestions;
}

// ───────────── Aides diverses ─────────────

/** Jours depuis la dernière tentative (calendaires, jour logique), null s'il n'y en a jamais eu. */
export function daysSinceLastAttempt(outings: readonly Outing[], now: number, cutoffMin = 120, tz?: string): number | null {
  const att = attemptsOf(outings);
  const last = att[att.length - 1];
  if (!last) return null;
  return diffDays(dayKeyOf(outingTime(last), cutoffMin, tz), dayKeyOf(now, cutoffMin, tz));
}


// ───────────── Branchement sur le jeu ─────────────

/** Le module est-il « utilisé » ? Ni masqué, et déjà ouvert (accueil vu) ou déjà alimenté. Décide si ses quêtes sont proposées. */
export function isOutingsActive(w: Pick<Wellbeing, 'ladder' | 'outings' | 'settings'>): boolean {
  if (w.settings.cardHidden) return false;
  return w.settings.introSeenAt !== undefined || w.ladder.length > 0 || w.outings.length > 0;
}

/**
 * Événements du jeu issus du module : une entrée par sortie dont le bilan est fait (tentée, partielle ou faite : la
 * récompense va à l'essai, pas à la performance) et l'état du module (pour les quêtes). Les sorties remises à plus tard
 * ou restées sans bilan ne comptent pour rien, sans aucune pénalité.
 */
export function wellbeingEvents(w: Pick<Wellbeing, 'ladder' | 'outings' | 'settings'>): GameEvent[] {
  const ev: GameEvent[] = [{ type: 'module', module: 'outings', active: isOutingsActive(w) }];
  for (const o of w.outings) {
    if (o.outcome === 'faite' || o.outcome === 'partielle' || o.outcome === 'tentee') {
      ev.push({ type: 'outing', id: o.id, dayKey: o.dayKey, outcome: o.outcome });
    }
  }
  return ev;
}
