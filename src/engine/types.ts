/**
 * Types partagés du moteur Nuageou. Aucune dépendance (ni React, ni Dexie, ni navigateur).
 * Une ligne de commentaire par type : ce fichier sert de dictionnaire.
 */

// ───────────────────────── Jours ─────────────────────────

/** Clé de jour logique « YYYY-MM-DD » (heure locale, décalée par l'heure de fin de journée). */
export type DayKey = string;
/** Heure d'horloge « HH:MM ». */
export type Hhmm = string;
/** Statut explicite d'un jour : suivi (par défaut), off (jour mis de côté) ou clos (bilan du soir validé). */
export type DayStatus = 'suivi' | 'off' | 'clos';

// ───────────────────────── Journal ─────────────────────────

/** Origine d'une cigarette : saisie à chaud ou ajoutée après coup sur un jour passé. */
export type SmokeSource = 'live' | 'rattrapage';

/** Portion fumée d'une cigarette : un quart, une moitié, trois quarts ou entière. */
export type Portion = 0.25 | 0.5 | 0.75 | 1;

/** Émotion du moment (facultative). */
export type Emotion = 'stress' | 'anxiete' | 'ennui' | 'tristesse' | 'colere' | 'fatigue' | 'joie' | 'calme' | 'rien';
/** Lieu ou contexte (facultatif). */
export type Place = 'maison' | 'dehors' | 'travail' | 'voiture' | 'chez_quelquun' | 'sortie';
/** Seule ou accompagnée (facultatif). */
export type Company = 'seule' | 'accompagnee';
/** Intensité de l'envie, de 1 (légère) à 5 (très forte). */
export type CravingIntensity = 1 | 2 | 3 | 4 | 5;

/**
 * Contexte riche d'une cigarette ou d'une envie : tout est facultatif, rien n'est jamais exigé.
 * (Le déclencheur « café, pause… » reste le champ `trigger` de la cigarette.)
 */
export interface SmokeContext {
  emotion?: Emotion;
  place?: Place;
  company?: Company;
  /** Intensité de l'envie avant la cigarette (1..5). */
  intensity?: CravingIntensity;
  /** « Automatique / réflexe » : je n'avais pas vraiment envie. */
  automatic?: boolean;
  /** Note libre courte (140 caractères au plus). */
  note?: string;
}

/** Une cigarette notée. `dayKey` est figé à l'écriture (jamais recalculé). */
export interface Smoke {
  id: string;
  /** Instant de la cigarette (ms depuis epoch). */
  ts: number;
  dayKey: DayKey;
  /** Déclencheur facultatif (voir TRIGGERS). */
  trigger?: string;
  source: SmokeSource;
  /** Instant de saisie (utile pour détecter un rattrapage). */
  createdAt?: number;
  /** Portion fumée (valeur manquante = 1, une cigarette entière). Voir `portionOf`. */
  portion?: Portion;
  /** Contexte facultatif : émotion, lieu, compagnie, intensité de l'envie, réflexe, note. */
  context?: SmokeContext;
}

/** Enregistrement explicite d'un jour (absent = jour « suivi » normal). */
export interface DayRecord {
  dayKey: DayKey;
  status: DayStatus;
  /** Instant de la clôture (bilan du soir). */
  closedAt?: number;
  /** Budget du jour figé à la clôture (null = pas de budget). */
  budgetAtClose?: number | null;
  /** Instant du dernier changement (sert à la fusion des sauvegardes). */
  updatedAt?: number;
}

/** Issue d'une envie : tenue ou « fumé quand même ». */
export type CravingOutcome = 'resisted' | 'smoked';

/** Une session « J'ai envie » terminée. */
export interface Craving {
  id: string;
  dayKey: DayKey;
  startedAt: number;
  /** Durée active en secondes (60 s minimum pour compter dans les récompenses). */
  durationSec: number;
  outcome: CravingOutcome;
  trigger?: string;
  /** Cigarette ajoutée automatiquement si l'issue est « smoked ». */
  smokeId?: string;
  /** Contexte facultatif de l'envie (émotion, lieu, compagnie, intensité, note). */
  context?: SmokeContext;
  /** Ce qui a occupé l'envie : `water`, `walk`, `chew`, `breath` (voir ACTIVITIES). */
  activities?: string[];
}

/**
 * Rythme respiratoire en secondes : inspire, retiens (après l'inspiration), expire, retiens (après l'expiration).
 * Les retenues sont facultatives (manquantes = 0) : les anciennes séances `{ inhale, exhale }` restent valides.
 */
export interface BreathingPattern {
  inhale: number;
  /** Retenue après l'inspiration (poumons pleins), 0 à 8 s. */
  holdIn?: number;
  exhale: number;
  /** Retenue après l'expiration (poumons vides), 0 à 8 s. */
  holdOut?: number;
}

/** Une séance de cohérence cardiaque. */
export interface BreathingSession {
  id: string;
  dayKey: DayKey;
  ts: number;
  /** Durée active en secondes (180 s minimum pour compter). */
  durationSec: number;
  pattern: BreathingPattern;
  /** Identifiant de l'envie d'où part la séance, le cas échéant. */
  cravingId?: string;
}

/** Humeur de fin de journée (facultative). */
export type ReviewMood = 'good' | 'ok' | 'hard';

/** Bilan du soir : clôt un jour. Un seul par jour logique. */
export interface EveningReview {
  dayKey: DayKey;
  ts: number;
  mood: ReviewMood | null;
  note?: string;
  /** Nombre de cigarettes (somme des portions, ex. 6,5) confirmé au moment du bilan. */
  count: number;
}

/** Les données de journal que le moteur lit. */
export interface Journal {
  smokes: Smoke[];
  days: DayRecord[];
  cravings: Craving[];
  breathing: BreathingSession[];
  reviews: EveningReview[];
}

// ───────────────────────── Profil et plan ─────────────────────────

export type GoalMode = 'reduction' | 'stop';
export type TimerMode = 'regular' | 'free';

/** « Rester sur ce palier » : les N prochains jours suivis à partir de `from` n'avancent pas le palier. */
export interface PlanHold {
  from: DayKey;
  /** Jours suivis couverts par la pause. */
  days: number;
}

/** Profil de la personne : réglages, plan et objectif. Une seule ligne. */
/** Délai déclaré entre le réveil et la première cigarette, à l'inscription (repère de départ des stats du matin). */
export type FirstDelay = '5min' | '30min' | '60min' | 'long';

export interface Profile {
  id: 'me';
  name: string;
  createdAt: number;
  /** Graine aléatoire d'installation (tirages stables). Conservée dans la sauvegarde. */
  installSalt: string;
  /** Premier jour logique d'utilisation. */
  firstDay: DayKey;
  /** Cigarettes par jour au départ (verrouillé après 7 jours suivis). */
  baseline: number;
  goalMode: GoalMode;
  /** Réduction : budget quotidien visé en fin de plan (0 = arrêt complet). */
  target: number;
  /** Réduction : durée du plan (8, 10 ou 12 semaines). */
  planWeeks: 8 | 10 | 12;
  /** Réduction : nombre de paliers. Absent = 8 (plans existants) ; 9 pour les nouveaux plans. */
  planSteps?: 8 | 9;
  /** Arrêt total : jour d'arrêt (inclus). */
  stopDay: DayKey | null;
  /** Prix d'un paquet (€) et nombre de cigarettes par paquet. */
  packPrice: number;
  packSize: number;
  /** Fin de journée logique, en minutes depuis minuit (défaut 120 = 02:00). */
  cutoffMin: number;
  /** Heure de réveil, en minutes depuis minuit (défaut 480 = 08:00). */
  wakeMin: number;
  timerMode: TimerMode;
  /** Raison personnelle affichée pendant une envie. */
  reason: string;
  breathingPattern: BreathingPattern;
  holds: PlanHold[];
  /** Délai déclaré avant la première cigarette du matin (facultatif). */
  firstDelay?: FirstDelay;
  /** Fuseau forcé (tests / voyage). Absent = fuseau de l'appareil. */
  tz?: string;
  /** Version de schéma du profil. */
  v: 1;
}

/** Résumé du plan pour un jour donné. */
export interface PlanDay {
  /** Palier du jour, 1..8. */
  step: number;
  /** Budget du jour (null = pas de budget : préparation d'un arrêt total). */
  budget: number | null;
  /** Phase : préparation (arrêt à venir), active, ou objectif atteint. */
  phase: 'prep' | 'active' | 'goal';
}

// ───────────────────────── Collection ─────────────────────────

export type Rarity = 'commun' | 'rare' | 'epique' | 'legendaire';
/** Libellé de type de créature (« Air », « Câlin »…). Défini par le catalogue. */
export type CreatureType = string;
export type CreatureId = string;
export type OutfitId = string;
export type OutfitSlot = 'hat' | 'face' | 'neck' | 'held';

/** Condition de déblocage du DSL (voir docs/nuagedex/UNLOCK-DSL.md). */
export type UnlockCondition =
  | { type: 'plan_step_reached'; n: number }
  | { type: 'streak_followed_days'; n: number }
  | { type: 'days_followed_total'; n: number }
  | { type: 'cravings_resisted_total'; n: number }
  | { type: 'cravings_faced_total'; n: number }
  | { type: 'evening_reviews_total'; n: number }
  | { type: 'breathing_sessions_total'; n: number }
  | { type: 'cigarettes_avoided_total'; n: number }
  | { type: 'days_under_budget_total'; n: number }
  | { type: 'days_backfilled_total'; n: number }
  | { type: 'outings_attempted_total'; n: number }
  | { type: 'outings_done_total'; n: number }
  | { type: 'goal_reached' }
  | {
      type: 'event_window';
      from: DayKey;
      to: DayKey;
      challenge: UnlockCondition;
      catchUp?: UnlockCondition;
    }
  | { type: 'collection_count'; n: number; rarity?: Rarity; creatureType?: CreatureType }
  | { type: 'evolution_of'; creatureId: CreatureId; level: 2 | 3 }
  | { type: 'all'; of: UnlockCondition[] }
  | { type: 'any'; of: UnlockCondition[] };

export type EggTier = 'speckled' | 'iridescent';

/** Comment une créature ou une tenue s'obtient : départ, œuf ou jalon (condition DSL). */
export type Acquisition =
  | { mode: 'starter' }
  | { mode: 'egg'; tier: EggTier; eligibleWhen?: UnlockCondition }
  | { mode: 'milestone'; unlockWhen: UnlockCondition };

/** Brief visuel d'une créature (repris tel quel du catalogue d'origine). */
export interface CreatureVisual {
  palette: Record<string, string>;
  appendages: string[];
  signature: string;
  expression: 'happy' | 'cheer' | 'calm' | 'comfort' | 'sleepy';
}

export type Reveal = 'silhouette' | 'progress' | 'secret';

/** Une créature du catalogue. Chaque niveau d'évolution est une entrée distincte (`stage`, `evolvesFrom`). */
export interface Creature {
  id: CreatureId;
  /** Numéro Nuagédex sur 3 chiffres, stable. */
  num: string;
  name: string;
  family: string;
  stage: 1 | 2 | 3;
  /** Parent direct de la lignée. Une évolution ne se débloque que si le parent est possédé. */
  evolvesFrom: CreatureId | null;
  type: CreatureType;
  rarity: Rarity;
  flavor: string;
  lore: string;
  habitat: string;
  reveal: Reveal;
  acquisition: Acquisition;
  /** Créature d'événement saisonnier. */
  event?: { id: string; label: string; recurrence?: 'yearly' };
  /** Indice affiché en silhouette (sinon généré depuis la condition). */
  hint?: string;
  visual: CreatureVisual;
  tags: string[];
}

/** Une tenue du catalogue. */
export interface Outfit {
  id: OutfitId;
  name: string;
  slot: OutfitSlot;
  rarity: Rarity;
  acquisition: Acquisition;
  event?: { id: string; label: string; recurrence?: 'yearly' };
  visual: { palette: string[]; description: string };
}

/** Une quête du jour ou de la semaine. */
export interface Quest {
  id: string;
  cadence: 'day' | 'week';
  title: string;
  text: string;
  when: UnlockCondition;
  reward: { heat: number; outfitId?: OutfitId };
  /** Quête proposée seulement si le module concerné est utilisé (« outings » : le module Sorties n'est pas masqué). */
  requires?: 'outings';
}

/** Un type de créature (libellé + couleur). */
export interface TypeInfo {
  label: CreatureType;
  color: string;
}

/** Catalogue complet (statique, versionné). */
export interface Catalog {
  version: string;
  types: TypeInfo[];
  rarities: Array<{ id: Rarity; label: string; color: string }>;
  creatures: Creature[];
  outfits: Outfit[];
  quests: Quest[];
}

/** Crédits d'un jour dans le registre monotone de la collection (toutes les mises à jour sont des max / OR). */
export interface DayCredit {
  followed: boolean;
  off: boolean;
  reviewed: boolean;
  underBudget: boolean;
  /** Cigarettes évitées créditées (0..40, par quarts : 12,75). */
  avoided: number;
  /** Envies affrontées (0..5). */
  cravingsFaced: number;
  /** Envies tenues (0..5). */
  cravingsResisted: number;
  /** Séances de respiration (0..3). */
  breathing: number;
  backfilled: boolean;
  /** Jour de la saisie après coup (le plus ancien), pour les quêtes de rattrapage. */
  backfilledAt?: DayKey;
  /** Rempli plus de 7 jours après : la chaleur est réduite de moitié. */
  late: boolean;
  /** Le +1 « carnet remis à jour » a été accordé. */
  corrected: boolean;
  /** Chaleur de geste déjà créditée pour ce jour (0..8). */
  heat: number;
  /** Sorties tentées ou faites ce jour-là (0..3). Absent dans les anciens registres = 0. */
  outingsAttempted?: number;
  /** Sorties menées à terme ou écourtées ce jour-là (0..3). Absent = 0. */
  outingsDone?: number;
}

/** Une créature possédée. */
export interface OwnedCreature {
  id: CreatureId;
  unlockedOn: DayKey;
  via: 'starter' | 'egg' | 'milestone' | 'event' | 'collection';
  eggId?: string;
  /** Instant de découverte. */
  unlockedAt: number;
  /** Instant où la personne a vu la fiche ; absent = « Nouveau ». */
  revealedAt?: number;
  /** Jours passés comme Souffle du jour. */
  companionDays: number;
  /** Phrase positive figée à la découverte. */
  souvenir?: string;
}

export interface OwnedOutfit {
  id: OutfitId;
  unlockedOn: DayKey;
  via: string;
}

/** Un œuf en cours. */
export interface Egg {
  id: string;
  index: number;
  tier: 'tutorial' | 'speckled' | 'iridescent';
  cost: number;
  heat: number;
  /** Créature décidée à l'avance ; null pour un œuf de tenue. */
  creatureId: CreatureId | null;
  outfitId?: OutfitId;
  startedOn: DayKey;
  status: 'incubating' | 'ready' | 'hatched';
  hatchedOn?: DayKey;
}

/** Une des trois propositions d'œuf. `creatureId`/`outfitId` sont secrets : n'afficher que le type (ou le slot). */
export interface EggOffer {
  id: string;
  kind: 'creature' | 'outfit';
  tier: 'tutorial' | 'speckled' | 'iridescent';
  /** Type de créature (œuf de créature). */
  type?: CreatureType;
  /** Emplacement de tenue (œuf de tenue). */
  slot?: OutfitSlot;
  creatureId?: CreatureId;
  outfitId?: OutfitId;
}

/** Aspect de Souffle : forme et tenues. */
export interface SouffleLook {
  form: { creatureId: CreatureId; level: 1 | 2 | 3 };
  hat: OutfitId | 'none';
  face: OutfitId | 'none';
  neck: OutfitId | 'none';
  held: OutfitId | 'none';
}

/** Événement à célébrer par l'interface (persisté jusqu'à `ackCelebration`). */
export type Celebration =
  | { id: string; kind: 'egg_ready'; eggId: string; at: number }
  | { id: string; kind: 'creature'; creatureId: CreatureId; via: OwnedCreature['via']; at: number }
  | { id: string; kind: 'evolution'; creatureId: CreatureId; fromId: CreatureId; at: number }
  | { id: string; kind: 'outfit'; outfitId: OutfitId; at: number }
  | { id: string; kind: 'step'; step: number; budget: number | null; at: number }
  | { id: string; kind: 'goal'; goalId: string; at: number }
  | { id: string; kind: 'quest'; questId: string; heat: number; at: number }
  | { id: string; kind: 'welcome'; at: number };

/** Quêtes en cours. */
export interface QuestState {
  dayKey?: DayKey;
  /** Les trois propositions du jour. */
  dayOffer: string[];
  /** Quête du jour choisie. */
  dayId?: string;
  doneDay: boolean;
  weekStart?: DayKey;
  weekId?: string;
  doneWeek: boolean;
  /** Quêtes hebdomadaires déjà réussies (pour la tenue de première réussite). */
  weeklyDone: string[];
}

/** État complet de la collection (un document). Contient des données, aucune règle. */
export interface CollectionState {
  schemaVersion: 1;
  installSalt: string;
  catalogVersionSeen: string;
  firstDay: DayKey;
  /** Réglages de jour logique copiés du profil (le moteur calcule « aujourd'hui » avec). */
  prefs: { cutoffMin: number; tz?: string };
  /** Registre monotone par jour. */
  days: Record<DayKey, DayCredit>;
  /** Plus haut palier (1..8) jamais atteint. */
  stepMax: number;
  /** Objectifs atteints : jour et identifiant. */
  goals: Array<{ dayKey: DayKey; goalId: string }>;
  creatures: Record<CreatureId, OwnedCreature>;
  outfits: Record<OutfitId, OwnedOutfit>;
  egg: Egg | null;
  eggOffers: EggOffer[] | null;
  /** Nombre d'œufs éclos (sert d'index au prochain œuf). */
  eggsHatched: number;
  /** Chaleur en attente (œuf prêt non ouvert ou pas d'œuf). */
  heatCarry: number;
  /** Combien d'œufs consécutifs un type n'a pas été proposé. */
  typeNotOffered: Record<string, number>;
  /** Bonus uniques accordés. */
  bonuses: { firstDay: boolean; welcomeOn?: DayKey };
  correctionsThisWeek: { weekStart: DayKey; count: number };
  quests: QuestState;
  looks: Record<DayKey, SouffleLook>;
  favoriteLook?: SouffleLook;
  celebrations: Celebration[];
  /** Dernier palier célébré. */
  stepCelebrated: number;
  lastEvaluatedAt: number;
}

// ───────────────────────── Événements du jeu (entrée de l'évaluateur) ─────────────────────────

/** Événements projetés depuis le journal. La dernière révision par dayKey gagne. */
export type GameEvent =
  | {
      type: 'day';
      dayKey: DayKey;
      status: 'followed' | 'off' | 'empty';
      /** Somme des portions du jour (peut être fractionnaire : 6,5). */
      cigarettes: number | null;
      budget: number | null;
      baseline: number;
      reviewed: boolean;
      /** Jour de saisie si rempli après coup. */
      backfilledAt?: DayKey;
      /** Des cigarettes ont été ajoutées après coup à ce jour. */
      corrected: boolean;
      /** Palier du plan ce jour-là (1..8). */
      step: number;
    }
  | { type: 'craving'; id: string; dayKey: DayKey; activeSec: number; outcome: CravingOutcome }
  | { type: 'breathing'; id: string; dayKey: DayKey; activeSec: number }
  | { type: 'goal'; dayKey: DayKey; goalId: string }
  /** Une sortie dont le bilan est fait (tentée, partielle ou faite). Compte autant tentée que réussie. */
  | { type: 'outing'; id: string; dayKey: DayKey; outcome: 'faite' | 'partielle' | 'tentee' }
  /** Le module Sorties est-il utilisé (non masqué) ? Décide si ses quêtes sont proposées. */
  | { type: 'module'; module: 'outings'; active: boolean };

/** Résultat atomique d'une évaluation. `applyResults` les rejoue de façon idempotente. */
export type UnlockResult =
  | { kind: 'credits'; dayKey: DayKey; credit: DayCredit }
  | { kind: 'step'; stepMax: number }
  | { kind: 'goal'; dayKey: DayKey; goalId: string }
  | { kind: 'heat'; amount: number; reasons: HeatReason[]; dayKey: DayKey }
  | { kind: 'bonus'; bonus: 'firstDay' | 'welcome'; dayKey: DayKey }
  | { kind: 'correction_used'; weekStart: DayKey }
  | { kind: 'egg_offers'; offers: EggOffer[]; notOffered: string[] }
  | { kind: 'egg_started'; egg: Egg }
  | { kind: 'egg_ready'; eggId: string }
  | { kind: 'egg_hatched'; eggId: string; on: DayKey }
  | {
      kind: 'creature_unlocked';
      creatureId: CreatureId;
      via: OwnedCreature['via'];
      unlockedOn: DayKey;
      at: number;
      eggId?: string;
      /** Parent de la lignée si c'est une évolution. */
      fromId?: CreatureId;
      souvenir: string;
    }
  | { kind: 'outfit_unlocked'; outfitId: OutfitId; unlockedOn: DayKey; via: string }
  | { kind: 'quests_offered'; quests: QuestState }
  | { kind: 'quest_done'; questId: string; cadence: 'day' | 'week'; heat: number; outfitId?: OutfitId }
  | { kind: 'step_celebrated'; step: number; budget: number | null };

export type HeatReason =
  | 'followed'
  | 'review'
  | 'craving'
  | 'breathing'
  | 'correction'
  | 'onboarding'
  | 'quest_day'
  | 'quest_week'
  | 'welcome'
  | 'outing';

// ───────────────────────── Dérivés pour l'interface ─────────────────────────

/** Faits calculés pour un jour logique. */
export interface DayFacts {
  dayKey: DayKey;
  status: DayStatus;
  off: boolean;
  smokes: Smoke[];
  /** Somme des portions (0,25 + 1 + 1 = 2,25). Jamais `smokes.length`. */
  count: number;
  cravings: Craving[];
  breathing: BreathingSession[];
  review?: EveningReview;
  /** Au moins un geste de suivi (cigarette, bilan, envie, respiration) et pas off. */
  followed: boolean;
  reviewed: boolean;
  step: number;
  budget: number | null;
  phase: PlanDay['phase'];
  /** Dépassement du budget (jamais « rouge » : lavande). */
  over: boolean;
  /** Jour terminé (passé ou clos) : son compte est final. */
  complete: boolean;
  backfilledAt?: DayKey;
  corrected: boolean;
}

/** Avancement de l'objectif final. */
export interface GoalProgress {
  id: string;
  mode: GoalMode;
  reachedOn: DayKey | null;
  /** Jours « à l'objectif » cumulés / nécessaires (7 en réduction, 30 en arrêt total). */
  goalDays: number;
  goalDaysNeeded: number;
  /** Jours suivis cumulés / minimum (40). */
  followedDays: number;
  followedDaysNeeded: number;
}

/** Chronologie complète : un DayFacts par jour du premier jour à aujourd'hui, plus le plan. */
export interface Timeline {
  profile: Profile;
  today: DayKey;
  days: DayFacts[];
  byKey: Map<DayKey, DayFacts>;
  goal: GoalProgress;
  /** Jours suivis qui font avancer le palier (hors jours off et hors pauses). */
  advanceDays: number;
  /** Jours de pause restants au jour courant. */
  holdRemaining: number;
  followedTotal: number;
  /** Palier du jour courant. */
  step: number;
  budget: number | null;
}
