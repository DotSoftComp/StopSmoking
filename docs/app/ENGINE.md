# Moteur Nuageou : architecture et règles de calcul

Document de référence pour qui modifie le cœur de l'application. L'API destinée aux écrans est dans `src/store/README.md`. Les règles du jeu viennent de `docs/nuagedex/SYSTEM.md` et `UNLOCK-DSL.md` ; les décisions produit, de `docs/APP-SPEC.md`. Ce document décrit ce qui est réellement implémenté et les écarts décidés.

## 1. Architecture

```
journal (Dexie)  ──►  buildTimeline(profile, journal, now)  ──►  Timeline (un DayFacts par jour, plan, objectif)
                                  │
                                  ▼
                     timelineToEvents ──► evaluateUnlocks(state, events, now) ──► { state', results[] }
                                                                                       │
                              store (Zustand) : état + vues mémoïsées + file d'écriture ◄┘
```

| Dossier | Rôle | Dépendances |
|---|---|---|
| `src/engine/` | logique pure : jours, plan, timer, stats, DSL, collection, Souffle du jour, pipeline | aucune (ni React, ni Dexie, ni `window`) ; l'heure est toujours un paramètre `now: number` |
| `src/data/` | `catalog.json` (70 créatures, 55 tenues, 12 quêtes, DSL), `index.ts` typé, `validate.mjs` | engine (types) |
| `src/db/` | Dexie (`nuageou`, schéma v3), repli mémoire, migration v1, sauvegarde JSON (format 3) | engine (types) |
| `src/store/` | Zustand : état, actions, sélecteurs, hooks | tout le reste |

Le moteur est **rejouable** : la chronologie et les événements se recalculent depuis le journal brut à chaque changement (quelques millisecondes pour des mois d'historique). Il n'y a aucun cache persistant à garder cohérent, sauf le registre de collection (monotone, voir §5).

Fichiers du moteur : `types.ts` (dictionnaire des types), `days.ts`, `plan.ts`, `timeline.ts`, `timer.ts`, `stats.ts`, `dsl.ts`, `collection.ts`, `souffle.ts`, `pipeline.ts`, `profile.ts`, `rng.ts`, `portion.ts` (portions et formats), `context.ts` (émotion, lieu, compagnie, intensité, réflexe, note), `breath.ts` (machine à phases de la cohérence cardiaque), `insights.ts` (« Pourquoi je fume »), `wellbeing.ts`, `outing-library.ts`, `outing-texts.ts`, `outings.ts`, `outing-stats.ts` (module Sorties, §9).

## 2. Jours

- **Jour logique** : `dayKeyOf(ts, cutoffMin, tz?)` = date locale de l'instant, ramenée à la veille si l'heure locale est antérieure à `cutoffMin`. Jamais `toISOString`. `tz` absent = fuseau de l'appareil ; les tests passent `Europe/Paris` explicitement.
- **Bornes** : `dayBounds(key, cutoffMin, tz)` renvoie `[début, fin)` en ms. Un jour fait 23 h ou 25 h autour des changements d'heure ; l'heure répétée d'octobre prend la première occurrence, l'heure inexistante de mars l'instant du saut. Les bornes de deux jours consécutifs se raccordent exactement.
- **Statuts** (`DayRecord.status`) : `suivi` (défaut), `off`, `clos` (bilan du soir validé). Un jour est **suivi au sens du jeu** (`DayFacts.followed`) s'il contient au moins une cigarette, un bilan, une envie ou une respiration, et n'est pas off.
- **Rattrapage** : aujourd'hui et les 30 jours précédents (`isEditableDay`). Une cigarette ajoutée à un jour passé a `source: 'rattrapage'`.
- Le `dayKey` d'une cigarette est **figé à l'écriture**. Changer l'heure de fin de journée ne redécoupe jamais le passé (les nouvelles saisies et « aujourd'hui » utilisent le nouveau réglage).

## 3. Plan

- 8 paliers. Durée d'un palier = (semaines du plan × 7) ÷ 8 **jours suivis** (7, 8,75 ou 10,5).
- Budget du palier k : `round(départ − (départ − cible) × k / 8)`, plafonné pour ne jamais croître, palier 1 toujours sous le départ, palier 8 = cible exacte.
- Le palier d'un jour = `1 + floor(joursSuivisAvantCeJour / durée)`. Il ne dépend **que** des jours suivis qui précèdent : pas de moyenne glissante, pas d'effet de l'ouverture de l'appli, pas d'effet des cigarettes du jour (le budget ne bouge pas quand on note). Les jours off et vides n'avancent rien et ne reculent rien.
- **Pause** (`profile.holds`, `holdPlanStep`) : les N prochains jours suivis à partir de `from` n'avancent pas le palier ; ils comptent pour tout le reste.
- **Arrêt total** : avant la date d'arrêt, pas de budget (`null`, phase `prep`) ; ensuite budget 0. Le palier équivalent (1 à 8) suit les jours sans cigarette : `1 + floor(7 × min(1, joursSansCigarette / 30))`.
- **Objectif final atteint** (`Timeline.goal`) : réduction = palier 8 atteint + 7 jours cumulés (non consécutifs) à ≤ cible ; arrêt total = 30 jours cumulés à zéro cigarette après la date ; dans les deux cas **au moins 40 jours suivis**. Seuls les jours terminés comptent (passés ou clos) et seulement s'ils sont suivis. Un jour au-dessus retarde sans remettre à zéro. L'événement `goal` porte un `goalId` (`reduction:<cible>` ou `stop:<date>`) : un nouvel objectif plus strict déclenche un nouvel événement.
- `plan_step_reached n` (DSL) lit le plus haut palier jamais atteint (`stepMax`, haute-eau) avec le plancher anti-compression `min(stepMax, 1 + floor((joursSuivis − 1) / 4))`.

## 4. Timer et stats

- **Timer** : intervalle = durée éveillée (réveil → fin de journée) ÷ budget ; prochaine fenêtre = max(réveil, dernière cigarette + intervalle). Statuts `free`, `early`, `open`, `budget_reached`, `no_budget`. Aucune fonction du moteur ne refuse une cigarette.
- **Stats** : cigarettes par jour et par heure, courbe réel/plan, évitées (jours suivis terminés : `max(0, départ − cigarettes)`), argent (évitées × prix du paquet ÷ taille), délai avant la première du matin (minutes après l'heure de réveil), déclencheurs, séries douces (tolérance de 2 jours vides, off transparent), repères « temps sans fumer » en wording prudent.

## 4 bis. Portions : le compte d'un jour est une somme

- `Smoke.portion` ∈ {0,25 · 0,5 · 0,75 · 1} ; une valeur manquante, invalide ou fantaisiste se lit **1** (`portionOf`). Aucune règle du moteur ne compte `smokes.length` comme un nombre de cigarettes : `DayFacts.count`, `Timer.count`, `StatsResult.totalSmoked`, `byHour`, `triggers[].count`, `avoided`, `moneySaved`, l'événement `day.cigarettes`, le crédit `avoided`, `EveningReview.count` et `DayView.count` sont des **sommes de portions**. `smokes.length` ne sert que pour « y a-t-il au moins une cigarette » (jour suivi, arrêt total sans cigarette, repères de santé).
- Les sommes se font en **quarts entiers** (`sumPortions`, `quartersOf`, `snapQuarter`) : 0,5 + 1 + 1 = 2,5 exactement, 40 quarts = 10, aucune dérive flottante. Les formats vivent dans `portion.ts` : `formatGlyph` (6,5 → « 6½ », compteurs et bulles), `formatCount` (« 1,5 », phrases) et `formatCigarettes` (pluriel français : au-dessous de 2, singulier : « 1,5 cigarette », « 2,5 cigarettes »).
- Budget : une demi-cigarette compte pour 0,5. Dépassement = somme **strictement** supérieure au budget. Timer : l'intervalle reste durée éveillée ÷ budget, la fenêtre suivante s'ouvre à (dernière cigarette + intervalle) **quelle que soit la portion** ; `remaining` = budget − somme, par quarts.
- Cigarettes évitées : `max(0, départ − somme)` par jour suivi terminé (fractionnaire, au quart près) ; le crédit `avoided` du registre garde ces quarts (plafond 40) ; les feuilles de progression du DSL arrondissent **vers le bas** (« 12 / 12 » ne s'affiche jamais avant 12 entières). Les seuils du catalogue sont des entiers : une demi-cigarette ne fait ni gagner ni perdre une créature par accident, elle compte pour ce qu'elle vaut.

## 4 ter. Cohérence cardiaque : machine à phases (`breath.ts`)

- Cycle : **inspire → retiens → expire → (retiens)** ; une phase de 0 s est sautée. `BreathingPattern = { inhale, holdIn?, exhale, holdOut? }` (retenues manquantes = 0, donc les anciennes séances `{ inhale, exhale }` et le rythme 5-5 d'origine restent valides). `normalizePattern` borne chaque temps à 0..8 s et impose un cycle d'au moins 2 s ; `toStoredPattern` omet les retenues à 0.
- Préréglages : 5-2-5 (défaut), 5-5 (classique : 6 respirations par minute), 4-6, 4-4-4-4 (carrée), personnalisé. `presetIdOf`, `patternLabel` (« 5 · 2 · 5 »), `patternSentence`, `breathsPerMinute` (5-2-5 = 5 par minute, carré = 3,75).
- `breathFrame(elapsedMs, pattern, totalMs)` est **pure** : phase, niveau du cercle (0..1, plein pendant la retenue qui suit l'inspiration, vide pendant l'autre), `pulse` (0..1, petite pulsation douce seulement pendant une retenue, nulle à l'entrée et à la sortie pour ne jamais sauter), décompte (« Retiens… 2 ») et cycles terminés. Le niveau est continu à travers toutes les phases (testé).
- Le temps vient **d'horodatages** (`SessionClock` : `clockStart`, `clockPause`, `clockResume`, `clockElapsed`), jamais de minuteurs cumulés : une séance dont l'onglet dort reste juste au retour. Le hook `useBreathSession` n'est qu'une couche mince au-dessus (animation par variables CSS `--lv`, `--pg`, `--pulse`, haptique à chaque changement de phase seulement si l'écran est visible).
- Le rythme choisi est mémorisé dans `profile.breathingPattern` (exporté et importé avec le profil) et réutilisé par « J'ai envie » et la séance seule. À la montée de schéma v2, un profil dont le rythme est exactement `{ inhale: 5, exhale: 5 }` passe à 5-2-5 : l'ancien écran ne mémorisait jamais ce choix, donc personne ne l'avait fait.

## 4 quater. Contexte d'une cigarette et « Pourquoi je fume »

- `Smoke.context` et `Craving.context` (`SmokeContext`) : `emotion` (stress, anxiété, ennui, tristesse, colère, fatigue, joie, calme, rien de particulier), `place` (chez moi, dehors, travail, voiture, chez quelqu'un, en sortie), `company` (seule, avec quelqu'un), `intensity` (1 à 5), `automatic` (réflexe), `note` (140 caractères). Le déclencheur existant reste `trigger`. `Craving.activities` garde ce qui a occupé l'envie (`water`, `walk`, `chew`, `breath`). **Tout est facultatif**, rien n'est jamais exigé ; `cleanContext` écarte ce qui est invalide (base, import) et `mergeContext` applique un patch (une valeur `null` efface un champ).
- Les choix fréquents passent en premier (`rankByUse` sur les 60 dernières cigarettes), sans stockage supplémentaire : l'historique est la mémoire. L'ordre est figé à l'ouverture de la carte pour qu'une puce touchée ne saute pas sous le doigt.
- `insights(smokes, cravings, range, now, { tz })` est **pure**. Règles de confiance : un constat n'est affiché qu'avec **au moins 5 occurrences** et un **écart net** avec le suivant (au moins 25 % du total, une cigarette d'écart et 25 % de plus que le deuxième) ; sinon rien. Avec moins de 5 cigarettes détaillées (motif ou contexte noté) : état `waiting` encourageant, aucun constat. Les parts et totaux pèsent les portions (une demie vaut 0,5), les seuils d'occurrences comptent les cigarettes notées. Les jours off sont exclus par le sélecteur (`selectInsights`).
- Constats (tous formulés avec « souvent » / « il semble que », jamais d'ordre, de culpabilité ni d'allégation médicale) : motif principal des 14 derniers jours ; tranche horaire la plus chargée (au moins 8 cigarettes) et son motif ou son émotion dominants ; part de cigarettes automatiques et son évolution (semaine contre semaine, chacune avec au moins 5 cigarettes détaillées, écart d'au moins 10 points) ; émotion la plus liée aux cigarettes du soir (« rien de particulier » n'est jamais mis en avant) ; forte envie (≥ 4) contre réflexe ; évolution d'un motif sur deux semaines (la semaine d'avant doit avoir au moins 5 cigarettes à motif, sinon c'est un début d'usage) ; ce qui aide à tenir une envie (activité, déclencheur) avec au moins 5 envies.
- `charts` : répartition des motifs, carte heure (8 tranches de 3 h) × motif ou émotion, cigarettes automatiques par jour (14 jours au plus) ou par semaine, émotion × intensité moyenne. `alternativesFor` donne au plus trois idées d'une phrase (motif dominant, émotion du soir, automatiques), avec un lien vers l'écran d'envie et la cohérence cardiaque quand c'est pertinent. `dayWhy` résume le « pourquoi » d'un jour pour le journal.

## 5. Collection

Le catalogue est **statique** et sans donnée de personne ; l'état de collection (`CollectionState`, un document) ne contient **aucune règle**.

- **Registre monotone** `days[dayKey]: DayCredit` : toutes les mises à jour sont des max / OU. Plafonds par jour : 5 envies, 3 respirations (≥ 180 s), 40 évitées. Une envie compte à partir de 60 s actives. Crédit « sous budget » et « évitées » lus **au bilan** seulement. Un jour passé à off garde ses crédits.
- **Chaleur** : par jour logique, 3 (jour suivi) + 2 (bilan) + 1 (envie affrontée) + 1 (respiration) + 1 (carnet remis à jour, 3 par semaine), plafonnée à 8. Rattrapage au-delà de 7 jours : moitié (le jour compte entièrement pour les compteurs). Bonus hors plafond : premier jour +12, retrouvailles +10 (après ≥ 3 jours vides, au plus tous les 14 jours), quête du jour +2, quête de la semaine +6. Aucune ligne ne dépend du nombre de cigarettes.
- **Œuf** : un seul à la fois ; coûts 12 (départ), puis 40, 40, 80 en cycle. À chaque nouvel œuf, **trois propositions** de types (la créature est tirée par `hash(installSalt, index, type)` et reste stable) ; un type absent depuis 4 œufs est imposé. Pas de doublon ; si le palier demandé est épuisé on prend le voisin, puis des œufs de **tenue**, puis le Nid se repose. La chaleur en trop est reportée (`heatCarry`). L'éclosion est **manuelle** (`hatchEgg`).
- **Déblocages** : `evaluateUnlocks` évalue en 3 tours au plus (rareté croissante puis ordre du catalogue) pour que `collection_count`/`evolution_of` voient les déblocages du même passage. Les `dayKey` futurs sont ignorés.
- **Évolutions** : dans le catalogue, chaque niveau est une créature distincte (`stage`, `evolvesFrom`, dessin à part). **Une créature avec `evolvesFrom` ne se débloque que si son parent est possédé** (règle implicite) ; sa condition est ensuite une condition DSL ordinaire (cumuls à vie). L'ancienne feuille `evolution_of` de ces conditions a donc été retirée du catalogue ; le type reste supporté par le moteur (`evolution_of {creatureId, level}` = la lignée de `creatureId` possède une créature de niveau ≥ `level`). Les déblocages d'un niveau supérieur sont émis comme célébration `evolution`.
- **Événements saisonniers** : `event_window {from, to, challenge, catchUp}` avec des dates complètes (première occurrence) ; `event.recurrence: 'yearly'` rouvre une fenêtre chaque année. `catchUp` compte à partir de `max(to + 1, premier jour)` sans date de fin. Dans le catalogue, le rattrapage est volontairement plus long que le défi de la fenêtre (écart assumé par rapport à « difficulté équivalente »).
- **Souffle du jour** : `souffleOfTheDay(dayKey, pool, history, favorite)` (RNG semée `fnv1a(installSalt:souffle:dayKey)` + `mulberry32`). Jamais deux fois la même créature d'affilée (sauf pool d'un seul élément), rotation douce (×0,35 si vue dans les 6 derniers jours), fraîcheur (×2,5 si débloquée depuis ≤ 3 jours), look favori environ 1 jour sur 4. Le look est **figé** dans `looks[dayKey]` à la première ouverture du jour (avant les nouveaux déblocages) ; le jour de l'objectif, la forme légendaire est imposée. L'humeur (`moodFor`) est indépendante du tirage.
- **Quêtes** : trois propositions du jour tirées de la date, une quête hebdomadaire par semaine ; facultatives, jamais « ratées ». Seuil hebdomadaire = `min(n, jours non off de la semaine)`. `days_backfilled_total` compte à la date de la saisie après coup.
- **Célébrations** : chaque résultat important ajoute une entrée dédupliquée (`id` stable) dans `CollectionState.celebrations`.
- **Propriétés testées** : idempotence (`evaluate(evaluate(s).state)` ne renvoie rien), `applyResults(s0, results) = state`, monotonie, rejouabilité (l'histoire entière d'un coup donne les mêmes crédits que jour par jour), anti-doublon.

## 6. Écarts par rapport à SYSTEM.md / UNLOCK-DSL.md

1. **Catalogue plat** : 70 entrées avec `acquisition: {mode, unlockWhen}` (au lieu de `unlock` et d'`evolutions[]` imbriquées) ; les lignées sont portées par `family`, `stage`, `evolvesFrom` parce que `src/art` dessine chaque niveau comme une créature. Syntaxe `{type:'all', of:[…]}` et `evolution_of.creatureId`, dates complètes dans `event_window`.
2. **Compteurs d'évolution à vie** (et non `since_discovery`) : les seuils du catalogue d'origine sont des cumuls à vie ; la cadence a été réglée avec eux.
3. **Palier de plan de 1 à 8** (réel) au lieu de 0 à 10 normalisé, comme le catalogue (`plan_step_reached` jusqu'à 8).
4. **`progress`** n'est pas un résultat de l'évaluateur : il est calculé à la demande par les sélecteurs (`selectCollection`).
5. `lastEvaluatedAt` et les célébrations sont dans l'état de collection ; `applyResults` rejoue les résultats mais pas `lastEvaluatedAt`.
6. Quêtes : pas de tenue de récompense dans le catalogue livré (le moteur la gère si `reward.outfitId` est renseigné).

## 7. Catalogue

`src/data/catalog.json` est la source de vérité (ne pas régénérer depuis `docs/nuagedex/`, qui reste inchangé). Pour ajouter une créature, une tenue, une quête ou un événement : éditer le JSON puis `npm run validate:catalog`. Le validateur refuse : id ou numéro dupliqué, numérotation non continue, cycle de dépendance, `plan_step_reached` hors 1..8, `evolution_of.level` hors 2..3, `event_window` sans défi, profondeur `all/any` > 3, créature d'œuf épique/légendaire (ou évolution, ou événement), `collection_count` inatteignable, comptage sensible au chiffre (`cigarettes_avoided_total`, `days_under_budget_total`) sans plancher `days_followed_total` dans un `all`, et exige exactement une créature de départ.

**Règle de confiance** : ne jamais relever un seuil pour une créature déjà possédée ; les nouvelles créatures dont la condition est déjà vraie sont données à la prochaine évaluation.

Cadence cible (moyenne de 400 parcours simulés, `tests/cadence-*.test.ts`, 20 → 0 cigarettes/jour, 2 mauvaises semaines, 3 jours off, une pause de palier) : 3 à J1, ~6-7 à J7, ~9-10 à J14, ~12 à J30, ~21 à J60, ~27-29 à J84, ~37-38 à J120, ~40 à J140. Réglage : modifier les seuils du JSON puis relancer ces tests (les fourchettes sont écrites dans les tests).

## 8. Base de données

Dexie `nuageou`, schéma **v3** (le module Sorties, §9, ajoute cinq tables ; ce qui suit décrit le schéma v2 sur lequel il s'appuie ; v1 inchangé dans le code : `version(1)` décrit les bases déjà installées ; `version(2)` garde les mêmes tables et index et ajoute une montée de version sans perte : chaque cigarette reçoit `portion: 1`, un rythme 5-5 d'origine devient 5-2-5, rien d'autre ne bouge). Tables : `profile`, `smokes` (`id, dayKey, ts`), `days`, `cravings`, `breathing`, `reviews`, `collection` (document `main`), `meta`. Toute écriture passe par `Repo.commit(mutation)` (une transaction). Si IndexedDB est indisponible ou refuse d'écrire, `openRepo` renvoie un dépôt en mémoire avec un avertissement (`storageMode: 'memory'`). Évolution de schéma : ajouter `version(3).stores(...).upgrade(...)` sans modifier les versions précédentes.

Sauvegarde : `{ app: 'nuageou', format: 2, schemaVersion, exportedAt, catalogVersion, data: {…} }`. Format 1 : cigarettes sans portion. Format 2 : `portion` et `context` sur les cigarettes, `context` et `activities` sur les envies, retenues dans les rythmes. **Un fichier de format 1 s'importe toujours** (portion manquante = 1) ; un contexte abîmé est nettoyé champ par champ ; une portion fantaisiste est refusée. L'import valide **toutes** les lignes avant d'écrire ; un format plus récent que 2 est refusé. Fusion : union des lignes par id, date la plus ancienne pour les créatures, maximum des crédits, œuf le plus avancé, profil local conservé ; remplacement : tout est écrit en une transaction. Les identifiants inconnus du catalogue sont conservés.

Schéma v3 (module Sorties) : `version(3).stores({ ladder: 'id, order', outings: 'id, dayKey, ts', episodes: 'id, dayKey, ts', carnet: 'id, dayKey, ts', checkins: 'dayKey' })`. **Migration purement additive** : les huit tables existantes ne sont pas redéclarées, aucune ligne n'est réécrite, une base v2 s'ouvre en v3 sans toucher à ses données (testé avec une vraie base v2 dans `fake-indexeddb` et dans Chrome). Les réglages du module vivent dans `meta` (clé `wellbeing.settings`) mais voyagent avec la sauvegarde. Sauvegarde **format 3** : `data.wellbeing` = `{ ladder, outings, episodes, carnet, checkins, settings }`, facultatif : les fichiers de format 1 et 2 s'importent toujours (module vide), un module abîmé est refusé en entier avant toute écriture, fusion = union par identifiant (le check-in le plus récent par jour, première ouverture la plus ancienne), les anciens crédits de collection sans champs de sorties restent valides.

Migration v1 : lit `stop-smoking-v1` (cigarettes `{id, timestamp}`, réglages), crée le profil (durée du plan déduite du taux de réduction), les cigarettes (ids `v1-<id>`, jour logique avec fin de journée 02:00) ; marque la migration en base et dans `localStorage` (`stop-smoking-v1-migrated`), ne supprime rien, ne remplace jamais un profil existant.

## 9. Module « Sorties » (accompagnement de l'agoraphobie)

Carnet d'accompagnement, **pas un soin** : aucun diagnostic, aucun score clinique, aucune promesse. Toutes les échelles (0 à 10) sont celles de la personne. Le texte « Ce carnet t'accompagne, il ne remplace pas un suivi… » est visible à la première ouverture et dans l'aide ; l'aide donne le 15 / 112, le 3114 (prévention du suicide, gratuit, 24 h/24) et le 39 89 (tabac), en liens `tel:`. Tout reste sur l'appareil.

### Données (`wellbeing.ts`, tables Dexie v3)
- `LadderItem` (échelle) : nom, difficulté 0-10, seule/accompagnée, lieu, durée ou distance, ordre, statut (`active`, `skipped` = « je saute ce palier », `mastered` = « à l'aise »). Bibliothèque de 36 modèles classés (`outing-library.ts`).
- `Outing` : situation (nom et difficulté figés), jour, heure, accompagnée, anxiété prévue, objectif, départ/retour (horodatages), durée, pic, anxiété finale, issue (`faite`, `partielle`, `tentee`, `reportee`, `null` tant que le bilan n'est pas fait), ce qui a aidé, SOS ouverts, humeur, note. **Les cigarettes ne sont pas copiées** : le lien se fait par horodatage avec les cigarettes existantes (1 h avant, pendant, 1 h après).
- `AnxietyEpisode`, `CarnetEntry` (20 invites de Souffle), `CheckIn` (ressenti 1-5 et « pas aujourd'hui », un par jour), `WellbeingSettings` (accueil vu, carte masquée, « autre idée » du jour).

### Règles de suggestion (`outings.ts`, pures, déterministes, testées)
1. **Tentative** = issue `faite`, `partielle` ou `tentee` ; `reportee` ne compte pour rien. **Difficile** = pic ≥ 8, retour anticipé ou tentée sans aller au bout. **Calme** = faite avec pic ≤ 5.
2. **Acquise** (durable) : parmi les 3 dernières tentatives de la situation, au moins 2 sorties calmes et la dernière non difficile ; ou 3 sorties faites de suite dont le pic baisse d'au moins 3 points sans dépasser 7. Une situation prévue seule ne s'acquiert pas accompagnée. On peut aussi se déclarer « à l'aise ».
3. **Niveau confortable** = difficulté la plus haute des situations acquises. **Palier suivant** = première situation non acquise dans l'ordre choisi ; proposé seulement si la précédente est acquise et s'il ne dépasse pas le niveau confortable de plus de 2 (sinon : suggestion d'ajouter une étape intermédiaire).
4. Trois cartes : *tout doux* (situation acquise sous le niveau confortable, ou la toute première marche), *un cran au-dessus* (palier suivant), *à la maison* (respiration avec retenue 5-2-5, ancrage 5-4-3-2-1, écrire dans le carnet ; deux idées quand aucune sortie n'est proposée).
5. **Adaptations** : après une sortie difficile (moins de 8 jours) → redescendre ou refaire, jamais de palier suivant ; ressenti du matin 1 = la maison seulement, 2 = très doux, 3 = sans palier, 4-5 = normal ; « Pas aujourd'hui » = la maison seulement ; pause de 8 à 14 jours = sans palier, 15 jours et plus = très doux ; épisode ≥ 8 hier ou aujourd'hui = très doux, ≥ 7 dans les 3 jours = sans palier ; à partir de 21 h 30 et avant 6 h = la maison ; déjà une sortie aujourd'hui = la maison. Aucune météo ni réseau.
6. **Stabilité** : graine = sel d'installation + jour ; mêmes propositions toute la journée (seules l'heure tardive et les nouvelles saisies les changent). « Autre idée » avance d'un cran dans la liste mélangée du jour (une par carte).

### Statistiques (`outing-stats.ts`)
Sorties par semaine (8 semaines), niveau confortable dans le temps (une situation « à l'aise » déclarée à la main ne compte que dans la semaine en cours), anxiété prévue contre vécue, durée moyenne, ce qui aide, déclencheurs / lieux / moments des épisodes. **Confiance** comme `insights()` : une phrase d'interprétation (« souvent », « il semble que ») n'apparaît qu'avec au moins 5 occurrences et un écart net ; les chiffres bruts s'affichent dès la première donnée. Prévu > vécu n'est dit qu'avec 5 sorties et un écart moyen d'au moins 1 point. **Liens avec le tabac** : cigarettes (somme des portions) arrivées pendant ou dans l'heure après une sortie ou un épisode, ou notées avec l'émotion « anxiété » / le lieu « en sortie » ; phrase de tendance seulement avec au moins 5 cigarettes ET 15 % des cigarettes notées sur 30 jours ; répartition avant / pendant / après les sorties à partir de 5. Toujours « un repère, pas une cause ».

### Branchement sur le jeu
`GameEvent` `outing` (une par sortie dont le bilan est fait, hors reportée) et `module` (module utilisé ?). `DayCredit.outingsAttempted/outingsDone` (facultatifs, max 3 par jour, monotones). **+2 de chaleur** par jour avec au moins une sortie tentée ou faite, dans le plafond de 8 (un jour off donne aussi ces 2). Deux conditions DSL (`UNLOCK-DSL.md` §2.16) et deux quêtes à module (`requires: "outings"`). Aucune créature ajoutée ; catalogue 1.1.0.
