/**
 * Module « Sorties » : types, listes, validation et nettoyage des données de bien-être.
 *
 * C'est un carnet d'accompagnement, pas un soin : rien ici ne pose de diagnostic, ne calcule de score clinique
 * ni ne promet quoi que ce soit. Toutes les échelles (0 à 10) sont celles de la personne, pour elle.
 *
 * Fonctions pures (aucun React, Dexie ni navigateur). Les données sont stockées par `src/db` et pilotées par
 * le store ; ce fichier porte les formes, les garde-fous (import, lecture de la base) et les petits utilitaires.
 */
import { isDayKey } from './days';
import type { DayKey } from './types';

// ───────────────────────── Échelle de sorties ─────────────────────────

/** Grand type de lieu d'une situation de l'échelle (sert au classement et aux statistiques). */
export type LadderPlace = 'maison' | 'quartier' | 'commerce' | 'transport' | 'route' | 'loisirs' | 'sante' | 'autre';

export const LADDER_PLACES: ReadonlyArray<{ id: LadderPlace; label: string }> = [
  { id: 'maison', label: 'Chez moi' },
  { id: 'quartier', label: 'Mon quartier' },
  { id: 'commerce', label: 'Commerces' },
  { id: 'transport', label: 'Transports' },
  { id: 'route', label: 'En voiture' },
  { id: 'loisirs', label: 'Loisirs' },
  { id: 'sante', label: 'Rendez-vous' },
  { id: 'autre', label: 'Autre' },
];

/** État d'une situation dans l'échelle : active, mise de côté (« je saute ce palier ») ou déclarée à l'aise. */
export type LadderStatus = 'active' | 'skipped' | 'mastered';

/** Une situation de l'échelle de la personne. */
export interface LadderItem {
  id: string;
  /** Modèle de la bibliothèque d'où elle vient (absent = sur mesure). */
  templateId?: string;
  name: string;
  /** Anxiété anticipée estimée par la personne, de 0 (aucune) à 10 (maximale). */
  difficulty: number;
  /** Prévue accompagnée (true) ou seule (false). */
  accompanied: boolean;
  place: LadderPlace;
  /** Durée ou distance, en clair (« 10 min », « jusqu'à la boulangerie »). */
  detail?: string;
  /** Position dans l'échelle (croissante). Réorganisable à la main. */
  order: number;
  status: LadderStatus;
  createdAt: number;
}

// ───────────────────────── Sorties réalisées ─────────────────────────

/** Issue d'une sortie. Une sortie tentée compte autant qu'une sortie réussie pour les récompenses. */
export type OutingOutcome = 'faite' | 'partielle' | 'tentee' | 'reportee';

export const OUTCOMES: ReadonlyArray<{ id: OutingOutcome; label: string }> = [
  { id: 'faite', label: 'Faite' },
  { id: 'partielle', label: 'Rentrée plus tôt' },
  { id: 'tentee', label: 'Tentée' },
  { id: 'reportee', label: 'Remise à plus tard' },
];

/** Ce qui a aidé (sorties et épisodes). */
export type HelpId = 'respiration' | 'ancrage' | 'musique' | 'objet' | 'personne' | 'parler' | 'marcher' | 'autre';

export const HELPS: ReadonlyArray<{ id: HelpId; label: string }> = [
  { id: 'respiration', label: 'Respirer' },
  { id: 'ancrage', label: 'Les 5 sens' },
  { id: 'musique', label: 'Musique' },
  { id: 'objet', label: 'Un objet rassurant' },
  { id: 'personne', label: "Quelqu'un avec moi" },
  { id: 'parler', label: 'En parler' },
  { id: 'marcher', label: 'Marcher' },
  { id: 'autre', label: 'Autre chose' },
];

/** Humeur ou ressenti de 1 (très difficile) à 5 (très bien). */
export type Feeling = 1 | 2 | 3 | 4 | 5;

export const FEELINGS: ReadonlyArray<{ value: Feeling; label: string }> = [
  { value: 1, label: 'Très difficile' },
  { value: 2, label: 'Plutôt difficile' },
  { value: 3, label: 'Moyen' },
  { value: 4, label: 'Plutôt bien' },
  { value: 5, label: 'Très bien' },
];

/** Une sortie, de sa préparation à son bilan. Les cigarettes ne sont PAS copiées ici : le lien se fait par horodatage. */
export interface Outing {
  id: string;
  /** Situation de l'échelle visée (absente : sortie libre ou situation supprimée depuis). */
  itemId: string | null;
  /** Nom de la situation au moment de la sortie (reste lisible même si la situation est supprimée ou renommée). */
  label: string;
  /** Difficulté estimée de la situation à ce moment-là. */
  difficulty: number | null;
  dayKey: DayKey;
  /** Instant du départ (ou de la préparation tant qu'elle n'est pas partie). */
  ts: number;
  accompanied: boolean;
  /** Anxiété prévue avant de partir, 0 à 10. */
  anxietyBefore: number | null;
  /** Objectif en une phrase. */
  goal?: string;
  /** Départ réel (phase « pendant ») et retour (phase « après »). */
  startedAt?: number;
  endedAt?: number;
  /** Durée en secondes (de startedAt à endedAt). */
  durationSec?: number;
  /** Pic d'anxiété vécu, 0 à 10. */
  peak: number | null;
  /** Anxiété à la fin, 0 à 10. */
  anxietyEnd: number | null;
  /** null tant que le bilan n'est pas fait. */
  outcome: OutingOutcome | null;
  helped: HelpId[];
  /** Nombre de fois où le bouton SOS a été ouvert pendant la sortie. */
  sos: number;
  /** Humeur après. */
  mood: Feeling | null;
  note?: string;
  createdAt: number;
}

// ───────────────────────── Épisodes ─────────────────────────

export type SymptomId =
  | 'palpitations'
  | 'souffle'
  | 'oppression'
  | 'vertiges'
  | 'tremblements'
  | 'sueurs'
  | 'nausee'
  | 'chaleur'
  | 'picotements'
  | 'irrealite'
  | 'controle'
  | 'fuite'
  | 'autre';

export const SYMPTOMS: ReadonlyArray<{ id: SymptomId; label: string }> = [
  { id: 'palpitations', label: 'Palpitations' },
  { id: 'souffle', label: 'Souffle court' },
  { id: 'oppression', label: 'Oppression' },
  { id: 'vertiges', label: 'Vertiges' },
  { id: 'tremblements', label: 'Tremblements' },
  { id: 'sueurs', label: 'Sueurs' },
  { id: 'nausee', label: 'Nausée' },
  { id: 'chaleur', label: 'Bouffées de chaleur' },
  { id: 'picotements', label: 'Picotements' },
  { id: 'irrealite', label: "Sensation d'irréalité" },
  { id: 'controle', label: 'Peur de perdre le contrôle' },
  { id: 'fuite', label: 'Besoin de fuir' },
  { id: 'autre', label: 'Autre' },
];

/** Lieu d'un épisode. */
export type EpisodePlace = 'maison' | 'dehors' | 'magasin' | 'transport' | 'travail' | 'voiture' | 'chez_quelquun' | 'autre';

export const EPISODE_PLACES: ReadonlyArray<{ id: EpisodePlace; label: string }> = [
  { id: 'maison', label: 'Chez moi' },
  { id: 'dehors', label: 'Dehors' },
  { id: 'magasin', label: 'Magasin' },
  { id: 'transport', label: 'Transports' },
  { id: 'travail', label: 'Travail' },
  { id: 'voiture', label: 'Voiture' },
  { id: 'chez_quelquun', label: "Chez quelqu'un" },
  { id: 'autre', label: 'Ailleurs' },
];

/** Déclencheur d'un épisode (ce que la personne a remarqué, jamais une cause établie). */
export type EpisodeTrigger = 'foule' | 'seule' | 'loin' | 'attente' | 'clos' | 'pensee' | 'fatigue' | 'inconnu' | 'autre';

export const EPISODE_TRIGGERS: ReadonlyArray<{ id: EpisodeTrigger; label: string }> = [
  { id: 'foule', label: 'Beaucoup de monde' },
  { id: 'seule', label: "Être seule" },
  { id: 'loin', label: 'Loin de chez moi' },
  { id: 'attente', label: 'Attendre, faire la queue' },
  { id: 'clos', label: 'Lieu fermé' },
  { id: 'pensee', label: 'Une pensée' },
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'inconnu', label: "Je ne sais pas" },
  { id: 'autre', label: 'Autre' },
];

/** Un moment d'anxiété noté en quelques secondes. */
export interface AnxietyEpisode {
  id: string;
  ts: number;
  dayKey: DayKey;
  place: EpisodePlace | null;
  /** Intensité, 0 à 10. */
  intensity: number;
  symptoms: SymptomId[];
  trigger: EpisodeTrigger | null;
  /** Durée en minutes (facultative). */
  durationMin?: number;
  helped: HelpId[];
  note?: string;
  createdAt: number;
}

// ───────────────────────── Carnet libre ─────────────────────────

/** Une page du carnet libre. */
export interface CarnetEntry {
  id: string;
  dayKey: DayKey;
  ts: number;
  mood: Feeling | null;
  text: string;
  /** Invite proposée par Souffle (voir `CARNET_PROMPTS`), le cas échéant. */
  promptId?: string;
  /** Mots-clés facultatifs. */
  keywords: string[];
  updatedAt: number;
}

// ───────────────────────── Check-in et réglages ─────────────────────────

/** Le check-in du matin (un par jour) : ressenti de 1 à 5, et « pas aujourd'hui » si c'est un mauvais jour. */
export interface CheckIn {
  dayKey: DayKey;
  /** null si seulement « pas aujourd'hui ». */
  feeling: Feeling | null;
  /** « Pas aujourd'hui » : un choix légitime, sans pénalité. Aucune sortie n'est proposée ce jour-là. */
  badDay: boolean;
  ts: number;
}

/** Réglages du module (voyagent avec la sauvegarde). */
export interface WellbeingSettings {
  /** Instant où le texte d'accueil du module a été vu. */
  introSeenAt?: number;
  /** La carte « Ma sortie du jour » est masquée sur l'accueil. */
  cardHidden?: boolean;
  /** « Autre idée » : combien de fois, par carte, pour un jour donné (les propositions restent stables toute la journée). */
  ideas?: { dayKey: DayKey; gentle: number; step: number; home: number };
}

/** Tout le module « Sorties ». */
export interface Wellbeing {
  ladder: LadderItem[];
  outings: Outing[];
  episodes: AnxietyEpisode[];
  carnet: CarnetEntry[];
  checkins: CheckIn[];
  settings: WellbeingSettings;
}

export const emptyWellbeing = (): Wellbeing => ({ ladder: [], outings: [], episodes: [], carnet: [], checkins: [], settings: {} });

// ───────────────────────── Textes obligatoires ─────────────────────────

/** Phrase visible à la première ouverture du module et dans l'écran d'aide. */
export const DISCLAIMER =
  "Ce carnet t'accompagne, il ne remplace pas un suivi. Un médecin ou un psychologue (par exemple en thérapie cognitivo-comportementale) peut t'aider à avancer à ton rythme.";

/** Numéros utiles (France). */
export const HELP_NUMBERS: ReadonlyArray<{ id: string; number: string; tel: string; label: string; text: string }> = [
  { id: 'urgence', number: '15 ou 112', tel: '15', label: 'Urgence', text: "SAMU (15) ou numéro d'urgence européen (112) : en cas de danger immédiat ou de malaise inquiétant." },
  { id: 'prevention', number: '3114', tel: '3114', label: 'Idées noires', text: "Numéro national de prévention du suicide : gratuit, 24 h sur 24, 7 jours sur 7. Si tu as des idées noires, tu peux appeler, même si tu n'es pas sûre." },
  { id: 'tabac', number: '39 89', tel: '3989', label: 'Arrêter de fumer', text: "Tabac Info Service : des professionnels t'écoutent et t'accompagnent pour le tabac." },
];

// ───────────────────────── Utilitaires ─────────────────────────

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const optStr = (x: unknown) => x === undefined || typeof x === 'string';
const optNum = (x: unknown) => x === undefined || isNum(x);
const nullableScale = (x: unknown) => x === null || (isNum(x) && x >= 0 && x <= 10);
const nullableFeeling = (x: unknown) => x === null || isFeeling(x);

/** Borne une valeur d'échelle à 0..10 (entier). */
export function clampScale(n: number): number {
  return Math.min(10, Math.max(0, Math.round(n)));
}

export const isFeeling = (x: unknown): x is Feeling => x === 1 || x === 2 || x === 3 || x === 4 || x === 5;

const ids = (l: ReadonlyArray<{ id: string }>) => l.map((o) => o.id);
const HELP_IDS = ids(HELPS);
const SYMPTOM_IDS = ids(SYMPTOMS);
const PLACE_IDS = ids(LADDER_PLACES);
const EPISODE_PLACE_IDS = ids(EPISODE_PLACES);
const TRIGGER_IDS = ids(EPISODE_TRIGGERS);
const OUTCOME_IDS = ids(OUTCOMES);

export const isHelp = (x: unknown): x is HelpId => typeof x === 'string' && HELP_IDS.includes(x);
export const isSymptom = (x: unknown): x is SymptomId => typeof x === 'string' && SYMPTOM_IDS.includes(x);
export const isLadderPlace = (x: unknown): x is LadderPlace => typeof x === 'string' && PLACE_IDS.includes(x);
export const isEpisodePlace = (x: unknown): x is EpisodePlace => typeof x === 'string' && EPISODE_PLACE_IDS.includes(x);
export const isEpisodeTrigger = (x: unknown): x is EpisodeTrigger => typeof x === 'string' && TRIGGER_IDS.includes(x);
export const isOutcome = (x: unknown): x is OutingOutcome => typeof x === 'string' && OUTCOME_IDS.includes(x);

const listOf = <T>(x: unknown, guard: (y: unknown) => y is T): boolean => Array.isArray(x) && x.every(guard);

export function isLadderItem(x: unknown): x is LadderItem {
  return (
    isObj(x) &&
    isStr(x.id) &&
    isStr(x.name) &&
    isNum(x.difficulty) &&
    x.difficulty >= 0 &&
    x.difficulty <= 10 &&
    typeof x.accompanied === 'boolean' &&
    isLadderPlace(x.place) &&
    isNum(x.order) &&
    (x.status === 'active' || x.status === 'skipped' || x.status === 'mastered') &&
    isNum(x.createdAt) &&
    optStr(x.templateId) &&
    optStr(x.detail)
  );
}

export function isOuting(x: unknown): x is Outing {
  return (
    isObj(x) &&
    isStr(x.id) &&
    (x.itemId === null || typeof x.itemId === 'string') &&
    typeof x.label === 'string' &&
    (x.difficulty === null || isNum(x.difficulty)) &&
    isDayKey(x.dayKey) &&
    isNum(x.ts) &&
    typeof x.accompanied === 'boolean' &&
    nullableScale(x.anxietyBefore) &&
    nullableScale(x.peak) &&
    nullableScale(x.anxietyEnd) &&
    (x.outcome === null || isOutcome(x.outcome)) &&
    listOf(x.helped, isHelp) &&
    isNum(x.sos) &&
    nullableFeeling(x.mood) &&
    optStr(x.goal) &&
    optStr(x.note) &&
    optNum(x.startedAt) &&
    optNum(x.endedAt) &&
    optNum(x.durationSec) &&
    isNum(x.createdAt)
  );
}

export function isEpisode(x: unknown): x is AnxietyEpisode {
  return (
    isObj(x) &&
    isStr(x.id) &&
    isNum(x.ts) &&
    isDayKey(x.dayKey) &&
    (x.place === null || isEpisodePlace(x.place)) &&
    isNum(x.intensity) &&
    x.intensity >= 0 &&
    x.intensity <= 10 &&
    listOf(x.symptoms, isSymptom) &&
    (x.trigger === null || isEpisodeTrigger(x.trigger)) &&
    optNum(x.durationMin) &&
    listOf(x.helped, isHelp) &&
    optStr(x.note) &&
    isNum(x.createdAt)
  );
}

export function isCarnetEntry(x: unknown): x is CarnetEntry {
  return (
    isObj(x) &&
    isStr(x.id) &&
    isDayKey(x.dayKey) &&
    isNum(x.ts) &&
    nullableFeeling(x.mood) &&
    typeof x.text === 'string' &&
    optStr(x.promptId) &&
    Array.isArray(x.keywords) &&
    x.keywords.every((k) => typeof k === 'string') &&
    isNum(x.updatedAt)
  );
}

export function isCheckIn(x: unknown): x is CheckIn {
  return isObj(x) && isDayKey(x.dayKey) && nullableFeeling(x.feeling) && typeof x.badDay === 'boolean' && isNum(x.ts);
}

/** Réglages lisibles seulement : le reste est écarté. */
export function cleanSettings(x: unknown): WellbeingSettings {
  if (!isObj(x)) return {};
  const out: WellbeingSettings = {};
  if (isNum(x.introSeenAt)) out.introSeenAt = x.introSeenAt;
  if (typeof x.cardHidden === 'boolean') out.cardHidden = x.cardHidden;
  const i = x.ideas;
  if (isObj(i) && isDayKey(i.dayKey) && isNum(i.gentle) && isNum(i.step) && isNum(i.home)) {
    out.ideas = { dayKey: i.dayKey, gentle: Math.max(0, Math.floor(i.gentle)), step: Math.max(0, Math.floor(i.step)), home: Math.max(0, Math.floor(i.home)) };
  }
  return out;
}

/** Lecture défensive d'un module venu de la base ou d'un fichier : écarte (en mémoire) ce qui est illisible. */
export function sanitizeWellbeing(w: Partial<Wellbeing> | null | undefined): { wellbeing: Wellbeing; dropped: number } {
  const src = w ?? {};
  const keep = <T,>(rows: unknown, guard: (x: unknown) => x is T): T[] => (Array.isArray(rows) ? rows.filter(guard) : []);
  const wellbeing: Wellbeing = {
    ladder: keep(src.ladder, isLadderItem),
    outings: keep(src.outings, isOuting),
    episodes: keep(src.episodes, isEpisode),
    carnet: keep(src.carnet, isCarnetEntry),
    checkins: keep(src.checkins, isCheckIn),
    settings: cleanSettings(src.settings),
  };
  const size = (x: Partial<Wellbeing>) => [x.ladder, x.outings, x.episodes, x.carnet, x.checkins].reduce<number>((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
  return { wellbeing, dropped: Math.max(0, size(src) - size(wellbeing)) };
}

/** Nettoie un texte libre : espaces de bord retirés, longueur bornée. */
export function cleanText(x: unknown, max: number): string | undefined {
  if (typeof x !== 'string') return undefined;
  const t = x.trim().slice(0, max);
  return t.length > 0 ? t : undefined;
}

export const GOAL_MAX = 120;
export const NOTE_MAX_OUTING = 500;
export const CARNET_MAX = 8000;
export const NAME_MAX = 60;
export const KEYWORD_MAX = 24;

/** Mots-clés propres : minuscules, sans doublon, 8 au plus. */
export function cleanKeywords(x: unknown): string[] {
  if (!Array.isArray(x)) return [];
  const out: string[] = [];
  for (const k of x) {
    if (typeof k !== 'string') continue;
    const t = k.trim().toLowerCase().replace(/^#/, '').slice(0, KEYWORD_MAX);
    if (t && !out.includes(t)) out.push(t);
    if (out.length >= 8) break;
  }
  return out;
}

/** Libellé d'un identifiant dans une liste `{ id, label }`. */
export function labelFor(list: ReadonlyArray<{ id: string; label: string }>, id: string | null | undefined): string {
  return list.find((o) => o.id === id)?.label ?? '';
}

/** Une sortie dont le bilan est fait et qui compte (tentée, partielle ou faite). « Reportée » ne compte pour rien, sans pénalité. */
export const isAttempt = (o: Outing): boolean => o.outcome === 'faite' || o.outcome === 'partielle' || o.outcome === 'tentee';

/** Fusion de listes par identifiant, la ligne locale gagne (union sans doublon). */
export function unionById<T>(a: readonly T[], b: readonly T[], key: (t: T) => string): T[] {
  const m = new Map<string, T>(a.map((x) => [key(x), x]));
  for (const y of b) if (!m.has(key(y))) m.set(key(y), y);
  return [...m.values()];
}

/** Fusion de deux modules (import « fusionner ») : union par identifiant, check-in le plus récent par jour, réglages cumulés. */
export function mergeWellbeing(local: Wellbeing, incoming: Wellbeing): Wellbeing {
  const checkins = new Map<DayKey, CheckIn>(local.checkins.map((c) => [c.dayKey, c]));
  for (const c of incoming.checkins) {
    const mine = checkins.get(c.dayKey);
    if (!mine || c.ts > mine.ts) checkins.set(c.dayKey, c);
  }
  const lo = local.settings;
  const inc = incoming.settings;
  const settings: WellbeingSettings = { ...inc, ...lo };
  if (lo.introSeenAt !== undefined || inc.introSeenAt !== undefined) settings.introSeenAt = Math.min(lo.introSeenAt ?? Infinity, inc.introSeenAt ?? Infinity);
  return {
    ladder: unionById(local.ladder, incoming.ladder, (x) => x.id),
    outings: unionById(local.outings, incoming.outings, (x) => x.id),
    episodes: unionById(local.episodes, incoming.episodes, (x) => x.id),
    carnet: unionById(local.carnet, incoming.carnet, (x) => x.id),
    checkins: [...checkins.values()],
    settings,
  };
}
