# Store Nuageou : API pour les écrans

Tout ce qu'un écran doit savoir. Import unique :

```ts
import { useApp, useToday, useDay, useStats, useInsights, useCollection, useSouffle, usePath, useCalendar, useClock, StoreError } from '@/store';
import { CATALOG, CREATURES_BY_ID, OUTFITS_BY_ID, TYPES_BY_LABEL, RARITY_INFO } from '@/data';
import { TRIGGERS, EMOTIONS, PLACES, COMPANIES, PORTIONS, formatGlyph, formatCigarettes } from '@/engine'; // déclencheurs, contexte, portions et formats français
```

Principes : les écrans **lisent** des vues déjà calculées (hooks `use…`) et **appellent** des actions de haut niveau. Aucune règle (jour logique, budget, déblocages) n'est à recalculer côté interface. Les actions mettent l'état à jour **tout de suite** (synchrone) et écrivent en base en arrière-plan ; les hooks se rafraîchissent seuls.

Règles de ton à respecter dans l'interface : « J'ai fumé » n'est **jamais** bloqué ; un dépassement de budget se montre en **lavande**, jamais en rouge ; aucune culpabilité ; tutoiement ; aide : Tabac Info Service **39 89**.

---

## 1. Démarrage

`<AppGate>` appelle `init()` une fois, affiche un chargement jusqu'à `ready`, puis redirige vers `/onboarding` si `profile === null`.

```tsx
const { ready, profile, storageMode, storageWarning, error } = useApp();
useEffect(() => { void useApp.getState().init(); }, []);
if (!ready) return <LoadingScreen />;
if (!profile) redirect('/onboarding');
```

`init()` est idempotent (on peut l'appeler deux fois, StrictMode compris). Il ouvre IndexedDB, migre l'ancienne clé `localStorage` `stop-smoking-v1` si elle existe (une seule fois, sans rien supprimer), charge l'état, réévalue la collection et branche l'horloge. Il rejette si l'ouverture échoue (`state.error` contient le message).

### État (`useApp`)

| Champ | Description |
|---|---|
| `ready: boolean` | base ouverte et état calculé |
| `profile: Profile \| null` | `null` = inscription à faire. Expose entre autres `name`, `wakeMin`, `cutoffMin` (minutes depuis minuit), `baseline`, `goalMode`, `target`, `planWeeks`, `stopDay`, `packPrice`, `packSize`, `timerMode`, `reason`, `breathingPattern` (`{ inhale, holdIn?, exhale, holdOut? }`, 5-2-5 par défaut), `firstDelay` (facultatif : délai réveil → première cigarette déclaré à l'inscription : `'5min' | '30min' | '60min' | 'long'`) |
| `storageMode: 'idb' \| 'memory'` | `'memory'` = IndexedDB indisponible (mode privé) : les données seront perdues à la fermeture |
| `storageWarning: string \| null` | texte à afficher (bandeau doux) quand le stockage est en mémoire ou qu'une écriture a échoué ; propose d'exporter une sauvegarde |
| `error: string \| null` | échec d'ouverture |
| `now: number` | horloge unique du store (ms). Voir §6 |
| `pendingCelebrations: Celebration[]` | moments à célébrer, voir §5 |
| `activeCraving: { id, startedAt, trigger? } \| null` | envie en cours (survit à un rechargement) |
| `migration: { status, smokes } \| null` | résultat de la migration v1 (`'migrated'` : afficher « On a repris tes données ») |
| `rev: number` | numéro de version des données (changer = recalculer) |

`journal`, `collection` et `rev` sont aussi dans l'état mais les écrans passent par les vues.

---

## 2. Actions

Les actions fautives **lèvent une `StoreError`** (`error.code`, `error.message` déjà en français et affichable). Sauf mention, elles sont synchrones.

```ts
try { useApp.getState().addSmokeAt(day, '14:30'); }
catch (e) { if (e instanceof StoreError) toast(e.message); else throw e; }
```

Codes : `no_profile` (inscription non faite), `future_day`, `not_editable` (plus de 30 jours), `not_found`, `invalid`, `locked`, `egg`, `quest`.

### Inscription et profil
- `completeOnboarding(input): Profile`. `input` : `{ name?, baseline (1..60, obligatoire), goalMode?: 'reduction'|'stop' (défaut reduction), target? (défaut 0), planWeeks?: 8|10|12 (défaut 10), stopDay?: 'YYYY-MM-DD' (obligatoire si 'stop'), packPrice? (12), packSize? (20), cutoffMin? (120 = 02:00), wakeMin? (480 = 08:00), timerMode?: 'regular'|'free', reason?, breathingPattern?, firstDelay? }`. Lève `invalid` si une réponse est impossible.
- `updateProfile(patch): { ok: true } | { ok: false, reason }` (ne lève pas ; `reason` est affichable). Règles : la consommation de départ (`baseline`) est **verrouillée après 7 jours suivis** ; l'objectif (`target`) peut être **abaissé** à tout moment mais pas relevé ; `cutoffMin` 0..719 ; changer la fin de journée ne redécoupe jamais les jours passés.
- `setCravingContext(cravingId, patch | null)` : contexte d'une envie terminée (émotion, lieu, avec qui, intensité, note ; même sémantique de patch que `editSmoke`).
- `setCravingTrigger(cravingId, trigger | null)` : ajoute, change ou efface le déclencheur d'une envie terminée (écran « Tu as tenu »).
- `holdPlanStep(days = 7)` : « rester sur ce palier » pendant N jours **suivis** (les autres compteurs avancent, seul le palier attend). `resumePlan()` annule la pause en cours. Lève `invalid` hors réduction.

### Cigarettes
- `logSmoke({ ts?, trigger?, portion?, context? }): string` : bouton « J'ai fumé ». Renvoie l'**id** (pour l'annulation). Sans `ts` = maintenant. Jamais bloqué par le budget ou le timer. Lève `future_day` si l'heure est dans le futur. La cigarette est **entière** (`portion` 1) par défaut : l'écran ne demande rien avant de noter, puis `editSmoke(id, { portion: 0.5 })` depuis « Seulement une moitié ? ».
- `undoSmoke(id): boolean` (bouton « Annuler » du toast) ; `deleteSmoke(id): boolean` identique.
- `addSmokeAt(dayKey, 'HH:MM', trigger?, { portion?, context? }?): string` : rattrapage à une heure précise. Pour un jour passé la cigarette est marquée `rattrapage`. `'01:30'` d'un jour logique tombe la nuit suivante (avant la fin de journée).
- `addSmokesInRange(dayKey, from, to, n, { portion? }?): string[]` : « N cigarettes entre 14:00 et 18:00 », réparties régulièrement (n 1..60), chacune de la même portion (3 × ½ = 1,5).
- `editSmoke(id, { hhmm?, trigger?, portion?, context? })` : `trigger: null` efface le déclencheur ; `portion` ∈ {0,25 · 0,5 · 0,75 · 1} (`invalid` sinon) ; `context` est un **patch** du contexte (`{ emotion: 'stress', intensity: null }` pose l'émotion et efface l'intensité ; `context: null` efface tout).
- Rattrapage possible : aujourd'hui et les **30 derniers jours** (`DayView.editable`).

### Jours
- `setDayStatus(dayKey, 'suivi' | 'off')` : jour off (transparent partout : stats, plan, séries) ou retour à « suivi » (rouvre un jour clos : le bilan est supprimé).
- `closeDay(dayKey = aujourd'hui, { mood?: 'good'|'ok'|'hard'|null, note? }): EveningReview` : le **bilan du soir** (« tout est noté »). Un seul par jour ; le refaire le remplace. Lève `invalid` si le jour est off.

### Envies et respiration
- `startCraving(trigger?): string` démarre le compte à rebours (l'écran gère ses ~5 min ; le store mémorise le début).
- `finishCraving('resisted' | 'smoked', trigger?, { durationSec?, context?, activities?, portion? }?): { cravingId, smokeId?, durationSec }`. `'smoked'` ajoute automatiquement la cigarette (avec la `portion` et le `context` donnés), sans reproche. `activities` : ce qui a occupé l'envie (`water`, `walk`, `chew`, `breath`), gardé pour savoir ce qui aide à tenir. Compte pour les récompenses à partir de 60 s actives (quel que soit le résultat). `cancelCraving()` abandonne sans rien enregistrer.
- `logBreathing({ durationSec, pattern?, cravingId? }): string` : séance de cohérence cardiaque (compte à partir de 180 s). `pattern` par défaut = celui du profil (5-2-5 : `{ inhale: 5, holdIn: 2, exhale: 5 }`). Le rythme est enregistré avec la séance, retenues comprises ; les anciennes séances `{ inhale, exhale }` restent valides. Pour **mémoriser** le rythme choisi : `updateProfile({ breathingPattern })` (chaque temps de 0 à 8 s, au moins une inspiration ou une expiration) ; le même rythme sert dans « J'ai envie » et dans la séance seule.

### Collection
- `chooseEgg(offerId = 'auto')` : choisir un des trois œufs de `useCollection().egg.offers` (`'auto'` = « Laisser Souffle choisir »). Lève `egg` si impossible.
- `hatch(): { kind: 'creature', creatureId } | { kind: 'outfit', outfitId }` : toucher l'œuf **prêt** (`egg.phase === 'ready'`). L'éclosion est toujours manuelle ; l'œuf attend autant qu'il faut.
- `chooseDayQuest(questId)` : une des 3 quêtes proposées (facultatif).
- `setTodayLook(look)` : « La mettre aujourd'hui » (remplace le look du jour ; `locked` si non possédé). `pinLook(look?)` épingle le look favori (par défaut le look du jour), `unpinLook()`.
- `markSeen(creatureId)` retire le marqueur « Nouveau ».
- `ackCelebration(id)`, `ackAllCelebrations()` : acquitter après affichage.

### Sauvegarde
- `exportBackup(): Promise<{ filename, json, backup }>` : à proposer en téléchargement (`new Blob([json], { type: 'application/json' })`).
- `importBackup(fichier: File | Blob | string | object, mode: 'merge' | 'replace'): Promise<ImportReport>` ; **ne lève jamais**. `{ ok: false, errors: string[] }` si le fichier est invalide : **rien n'est modifié**. `merge` (défaut conseillé) fait l'union des lignes, garde la date la plus ancienne des créatures et le maximum des crédits ; `replace` remplace tout. Après import, toute l'histoire est réévaluée.
- `resetAll(): Promise<void>` : efface tout (demander une confirmation avant). L'ancienne clé `stop-smoking-v1` n'est jamais supprimée mais ne sera pas migrée de nouveau.
- `markBackedUp(ts?)` : à appeler quand un export a vraiment été remis (téléchargé, partagé, copié) ; la date vit en base (`meta.lastBackupAt`, état `lastBackupAt`). `snoozeBackupReminder(days = 3)` met le rappel en veille. `useBackupDue()` / `selectBackupDue` : plus de 7 jours d'usage et aucune sauvegarde depuis 14 jours.
- `requestPersistence(): Promise<boolean | null>` : `navigator.storage.persist()` (appelé après l'inscription) ; l'état est dans `persisted` (null = non géré par le navigateur).
- `flush(): Promise<void>` attend la fin des écritures (utile avant un export ou un test).

---

## 3. Vues (hooks et sélecteurs)

Chaque hook a son sélecteur pur `selectX(useApp.getState(), now)` (utile hors React). Les résultats sont **mémoïsés** : même référence tant que les données et l'instant ne changent pas. Toutes les vues renvoient `null` tant qu'il n'y a pas de profil.

### `useToday(tickMs = 0): TodayView | null`
Accueil. `tickMs > 0` recalcule régulièrement (compte à rebours de fenêtre, repère « maintenant » de la frise ; 30 000 suffit).

| Champ | Contenu |
|---|---|
| `dayKey`, `dayNumber` | jour logique `YYYY-MM-DD`, n-ième jour d'utilisation |
| `count`, `budget` (`null` = pas de budget, ex. préparation d'un arrêt), `remaining` | « 7 / 12 ». `count` est la **somme des portions** (0,5 + 1 + 1 = 2,5) : à afficher avec `formatGlyph(count)` (« 6½ ») ou `<Counter format={…}>`, jamais avec `String(count)` ; `remaining` va par quarts |
| `bubbles: ('taken'\|'free'\|'over')[]` | une bulle par cigarette du budget puis une par dépassement (`over` = lavande) ; une portion entamée occupe une bulle. Pour le rendu « à demi remplie », passer `count` à `<ProgressDots used={count}>` (camembert ¼ · ½ · ¾) |
| `timer` | `{ status: 'free'\|'early'\|'open'\|'budget_reached'\|'no_budget', nextWindowAt, msUntilOpen, earlyByMs, remaining, over, intervalMs, slots[], wakeAt, dayEnd, mode }` |
| `windowText` | phrase prête à afficher (« Prochaine fenêtre à 14:30, dans 42 min. »), jamais une interdiction |
| `frise` | `{ startTs, endTs, nowX (0..1), smokes: [{id,ts,x}], slots: [{at,x}], nextWindow: {at,x}\|null }` |
| `mood` | `'happy'\|'cheer'\|'calm'\|'comfort'\|'sleepy'` : humeur conseillée de Souffle (`comfort` après un jour lourd) |
| `look` | `{ form: {creatureId, level}, hat, face, neck, held }` : Souffle du jour (clés de dessin = ids du catalogue) |
| `bubble` | `{ id, text }` : ce que Souffle dit à l'ouverture |
| `streak` | `{ current, best }` série douce |
| `canReview`, `reviewed`, `eveningSoon` | état du bilan du soir (`eveningSoon` : dans les 3 dernières heures de la journée) |
| `egg` | `{ phase: 'none'\|'choose'\|'incubating'\|'ready'\|'resting', heat, cost, ratio }` |
| `step`, `stepCount (8)`, `goal` | palier courant et avancement de l'objectif |
| `quest` | `{ day, week, dayOffer[] }` avec `{ quest, done, progress, heat }` |
| `day` | le `DayView` d'aujourd'hui (liste des cigarettes, etc.) |
| `pendingCelebrations` | nombre d'événements à célébrer |

```tsx
const today = useToday(30_000);
if (!today) return null;
<Counter value={today.count} max={today.budget} />
<SmokeButton onClick={() => { const id = useApp.getState().logSmoke(); toast('Noté', { undo: () => useApp.getState().undoSmoke(id) }); }} />
```

### `useDay(dayKey): DayView | null`
(`smokes[].portion` et `smokes[].context` en plus ; `count` = somme des portions ; `why` = petit récapitulatif du « pourquoi » du jour, `null` si rien n'est noté.)

Détail d'un jour (journal) : `{ dayKey, isToday, isFuture, editable, status: 'suivi'|'off'|'clos', off, followed, reviewed, review, smokes: [{id, ts, hhmm, trigger, source}], count, budget, over, withinBudget, step, cravings, breathing, canClose }`. `useCalendar('2026-05'): CalendarCell[]` donne les cases du mois (lundi d'abord) : `{ dayKey, inMonth, isToday, tone: 'none'|'under'|'over'|'off'|'future', count }` (`under` = au plus le budget, `over` = lavande).

### `useStats(range = '30d'): StatsResult | null`
`range` : `'7d' | '30d' | '90d' | 'all' | { from, to }`. Retour : `curve` (réel contre plan par jour : `{ dayKey, count, plan, off, followed, over }`), `totalSmoked`, `averagePerDay`, `avoided`, `moneySaved` (€, d'après le prix du paquet), `byHour[24]` + `peakHour`, `firstMorning { averageMin, series }`, `streak { current, best }`, `triggers [{id,label,count,share}]`, `cravings`, `breathing`, `reviews`, `daysFollowed`, `daysOff`, `milestones` (repères « temps sans fumer » en wording prudent, avec `disclaimer` à afficher dessous).

### `useCollection(): CollectionView | null`
Nuagédex, œuf, garde-robe.
- `creatures: CreatureEntry[]` (une entrée par créature du catalogue, dans son ordre). `state` : `'locked'` (afficher `#014 ???`, rien d'autre), `'preview'` (silhouette teintée + `type` + `rarity` + `hint` + `progress`), `'discovered'`, `'evolved'` (niveau 2 ou 3). `displayName` est `null` tant que la créature n'est pas découverte (sauf nom partiel `P _ _ _ _` d'un œuf à 85 %). `inEgg` : « Dans un œuf ». `isNew` : marqueur « Nouveau ». `owned` : date et façon d'arriver (`unlockedOn`, `via`, `souvenir`, `companionDays`). `creature` : l'entrée complète du catalogue (lore, visuel, `id` = clé de dessin). Une évolution (`stage` 2 ou 3) est une créature à part entière, `parentId` donne le niveau précédent.
- `outfits: OutfitEntry[]` (`owned`, `hint`, `progress`, `slot`).
- `discovered` (« 14 découvertes »), `hidden` (« + 3 cachées »), `newCount`, `soon` (les 3 plus proches : bandeau « Bientôt »), `outfitsOwned`, `nestResting`.
- `egg: EggView` : `phase` (`'choose'` trois œufs à choisir, `'incubating'`, `'ready'`, `'resting'`), `offers` (n'affichent que `type`/`slot` : le contenu reste une surprise), `current { heat, cost, ratio, tier }`, `reveal` (`'none'`, `'silhouette'` à 50 % avec `revealType`, `'name'` à 85 % avec `partialName`), `gestures` (ce qui chauffe l'œuf aujourd'hui et ce qui est déjà fait), `heatToday`/`heatCap` (8), `carry`.
- Interface : pas de pourcentage ni de « manquantes », jamais de rouge.

### `useSouffle(): SouffleView | null`
Souffle du jour : `{ dayKey, look, mood, creature, favorite, companionDays, preview[7] }` (l'aperçu des 7 prochains jours n'est pas garanti).

### `usePath(): PathView | null`
Parcours : `steps` (8 paliers `{ n, budget, status: 'done'|'current'|'upcoming', daysDone, daysTotal }`), `currentStep`, `held`/`holdRemaining`/`canHold`, `daysToNextStep`, `goal` (`{ reachedOn, goalDays, goalDaysNeeded, followedDays, followedDaysNeeded }` : 7 jours à l'objectif en réduction, 30 jours sans cigarette en arrêt total, 40 jours suivis minimum), `milestones`, `stop { stopDay, daysUntil }`.

### Autres
`useClock(periodMs)` : instant courant qui avance tout seul. `selectCalendar`, `selectDay`, `selectStats`, … exportés pour un usage hors hook.

---

### `useInsights(range = '30d'): InsightsResult | null`
« Pourquoi je fume » : `{ state: 'waiting' | 'nothing' | 'ready', smokes, detailed, need, items, alternatives, charts }`. `items` : constats chiffrés et prudents (`id`, `title`, `text`, `figure`, `n`, `tone: 'good' | 'neutral'`), **vides** tant qu'il y a moins de 5 cigarettes détaillées ou qu'aucun constat n'atteint 5 occurrences et un écart net. `charts` : `triggers`, `heatTrigger`, `heatEmotion` (heure × motif / émotion), `automatic` (par jour ou par semaine), `emotionIntensity`. `alternatives` : au plus trois idées d'une phrase (avec lien éventuel vers `/craving`). Les jours off sont exclus. Détail des règles : `docs/app/ENGINE.md` §4 quater.

## 4. Jours, budget et timer en deux mots

- **Jour logique** : le jour finit à `profile.cutoffMin` (défaut 02:00), pas à minuit. Une cigarette à 01:30 appartient à la veille. Les clés `YYYY-MM-DD` sont en heure locale (jamais `toISOString`).
- **Budget** : 8 paliers du départ vers la cible ; un palier dure (durée du plan ÷ 8) **jours suivis** ; les jours off et les jours sans rien noté n'avancent rien ; le budget d'un jour ne dépend que des jours suivis avant lui (pas de moyenne glissante). Cinq jours sans ouvrir l'appli n'abaissent rien.
- **Portions** : une cigarette vaut 1 par défaut, on peut noter ¼, ½ ou ¾. Le compte d'un jour est la **somme des portions** (budget, bulles, stats, évitées, argent, séries, quêtes). Les nombres se formatent en français : `formatGlyph` (« 6½ ») pour les compteurs, `formatCigarettes` (« 1,5 cigarette », « 2,5 cigarettes » : le pluriel commence à 2) pour les phrases ; le helper `cigarettes(n)` de `@/ui` fait pareil.
- **Timer** : intervalle = durée éveillée ÷ budget, une fenêtre s'ouvre à (dernière cigarette + intervalle), quelle que soit la portion. C'est un repère visuel.
- **Séries** douces : 2 jours vides tolérés, jours off transparents, la meilleure série est conservée.

---

## 5. Événements à célébrer (`pendingCelebrations`)

Après chaque action le store peut ajouter des moments à fêter ; ils restent en file (même après fermeture) jusqu'à `ackCelebration(id)`. Afficher **au plus 3 à la suite par session** (les autres restent « Nouveau » dans la liste). Jamais pendant une envie, une respiration ou un bilan. Ordre conseillé : tel quel (rareté croissante, la plus rare en dernier).

| `kind` | Champs | Moment |
|---|---|---|
| `egg_ready` | `eggId` | l'œuf est plein (« Quelque chose bouge dans l'œuf ») : proposer `hatch()` |
| `creature` | `creatureId`, `via: 'starter'\|'egg'\|'milestone'\|'event'` | nouvelle créature (éclosion si `via === 'egg'`) |
| `evolution` | `creatureId`, `fromId` | une créature a grandi (avant / après côte à côte) |
| `outfit` | `outfitId` | nouvelle tenue |
| `step` | `step`, `budget` | palier franchi |
| `goal` | `goalId` | objectif atteint (confettis, Souffle du jour légendaire) |
| `quest` | `questId`, `heat` | quête terminée |
| `welcome` | | retour après quelques jours : « Souffle est content de te revoir » |

Chaque entrée a `id` (stable) et `at`. Acquitter une `creature`/`evolution` marque aussi la créature comme vue.

---

## 6. Horloge

`state.now` est la seule horloge. Elle est rafraîchie à l'ouverture, au retour au premier plan (`visibilitychange`, `focus`, `pageshow`) et au passage de la fin de journée (minuteur interne), ce qui recalcule le jour, le budget, le look et les quêtes : l'écran ne reste jamais sur la veille. Pour un compte à rebours fluide, utiliser `useToday(tickMs)` ou `useClock(tickMs)` plutôt qu'un `Date.now()` local. `refreshNow()` force un rafraîchissement.

Tests : `import { setClock, configureStore, resetStoreForTests } from '@/store'` (`setClock(() => ms)` fige l'heure ; `configureStore({ dbName, forceMemory, storage })` avant `init()`).

## 7. Cas d'erreur et garanties

- Rien n'est jamais retiré à la personne : créatures, évolutions, crédits et séries les plus longues sont monotones, même si elle corrige ou supprime des cigarettes.
- Les écritures échouées n'interrompent pas l'interface : `storageWarning` est renseigné ; l'export reste disponible.
- Modifier l'horloge de l'appareil ne rapporte rien : les jours futurs sont ignorés, un jour ne crédite qu'une fois.
- Un fichier d'import invalide ne modifie rien (`importBackup` renvoie les erreurs).

---

## 8. Module « Sorties » (`/outings`)

État : `wellbeing` (`{ ladder, outings, episodes, carnet, checkins, settings }`) et `carnetDraft` (brouillon du carnet, gardé jusqu'à l'enregistrement). Les actions lèvent une `StoreError` (`invalid`, `not_found`) au message affichable. Toutes ont besoin d'une inscription faite et passent par le même chemin d'écriture que le reste : réévaluation du jeu (chaleur, quêtes) puis écriture dans la base. Pas de notification, aucun appel réseau.

```ts
import { useApp, selectOutingPlan, selectOutingStats, selectLadder, selectCheckin } from '@/store';
// hooks prêts à l'emploi : src/features/outings/hooks.ts (useOutingPlan, useLadder, useOutingStats, useCheckin, useOngoingOuting)
```

- **Échelle** : `addLadderItem({ name, difficulty, accompanied?, place?, detail? })`, `addLadderTemplates(ids)` (bibliothèque, sans doublon, placées par difficulté), `updateLadderItem(id, { name?, difficulty?, accompanied?, place?, detail?, status? })`, `moveLadderItem(id, -1 | 1)`, `sortLadderByDifficulty()`, `removeLadderItem(id)` (renvoie la ligne pour **annuler** avec `restoreLadderItem(item)`).
- **Sortie** : `prepareOuting({ itemId? | label?, accompanied? })` → id (reprend la préparation du jour si elle existe) ; `updateOuting(id, patch)` ; `beginOuting(id)` (départ) ; `endOuting(id)` (retour) ; `finishOuting(id, 'faite' | 'partielle' | 'tentee' | 'reportee', patch?)` (bilan) ; `noteSos(id)` ; `deleteOuting(id)` / `restoreOuting(o)`. L'état d'une sortie vit en base (horodatages) : l'écran `/outings/go/<id>` survit au rechargement et à l'arrière-plan.
- **Épisodes** : `logEpisode({ intensity, symptoms?, place?, trigger?, durationMin?, helped?, note?, ts? })`, `deleteEpisode(id)` / `restoreEpisode(e)`.
- **Carnet** : `saveCarnetEntry({ id?, text, mood?, promptId?, keywords? })` (vide le brouillon), `deleteCarnetEntry(id)` / `restoreCarnetEntry(e)`, `setCarnetDraft({ text, mood, promptId?, keywords, entryId? } | null)`.
- **Jour** : `setCheckin({ feeling?: 1..5 | null, badDay?: boolean })`, `anotherIdea('gentle' | 'step' | 'home')`, `markOutingsIntroSeen()`, `setOutingsCardHidden(boolean)`.
- **Vues pures** : `selectOutingPlan(state, now)` (`{ dayKey, suggestions[1..3], level, ambition, notes, message }`), `selectLadder(wellbeing)` (`{ rungs, level, progress }`), `selectOutingStats(state, now)`, `selectCheckin(state, now)`.
- **Sauvegarde** : le module est dans l'export (format 3) et l'import (`counts` compte aussi `outings`, `episodes`, `carnet`, `ladder`). `resetAll()` l'efface aussi.
