# Nuagédex — Référence du DSL de conditions de déblocage

Version du DSL : `1`. Ce document est la référence courte et précise. Le contexte de conception est dans `SYSTEM.md`.

Un déblocage (créature, tenue, évolution, quête) est décrit par un objet JSON `UnlockCondition`. Le catalogue ne contient que des données : ajouter une créature ne demande aucun code. Le moteur `evaluateUnlocks` lit ces conditions, jamais l'inverse.

## 1. Principes de sémantique (valables pour tous les types)

1. **Monotone.** Une condition ne devient jamais fausse. Un compteur ne diminue pas en cas d'écart, et un déblocage obtenu n'est jamais retiré. Il n'existe pas de condition « ne pas faire X » (pas de `not`, pas de « sans écart »).
2. **Jour logique.** Tous les jours sont des jours logiques (`DayKey`, `"YYYY-MM-DD"`), calculés avec l'heure de fin de journée réglée par l'utilisatrice. Une cigarette à 01:30 avec une fin de journée à 02:00 appartient à la veille. Le `DayKey` est figé à l'écriture de l'événement : changer de fuseau ou d'heure de bascule ne réécrit jamais le passé.
3. **Statuts de jour.** Chaque jour logique est `followed` (suivi), `off` (jour off, déclaré par elle) ou `empty` (rien noté, rien déclaré). Un jour `off` ne rapporte rien, ne coûte rien, et est **transparent** : il n'est ni compté ni considéré comme un trou. Un jour `empty` est neutre : aucun crédit, aucune pénalité.
4. **Registre de crédits monotone.** Les compteurs sont des sommes sur un registre par jour (`DayCredit`). Un crédit déjà accordé à un jour n'est jamais retiré, même si elle corrige ce jour ensuite. Corriger une donnée vers le plus honnête ne fait donc jamais reculer un déblocage.
5. **Plafonds par jour** (anti-spam) : 5 envies comptées par jour, 3 séances de respiration, 1 bilan. Les plafonds s'appliquent au jour logique concerné.
6. **Plage de comptage (`range`).** Les feuilles de type « total » ne comptent que les jours de la plage fournie par le contexte d'évaluation. Par défaut la plage est illimitée (toute l'histoire). Elle est restreinte par : `event_window` (défi ou rattrapage), l'évolution (`since_discovery`) et les quêtes (jour ou semaine). Les feuilles « d'état » (voir §3) ignorent la plage sauf mention contraire.
7. **Pas de date limite.** Aucune condition ne peut expirer. `event_window` n'est pas une exception (voir §2.12).
8. **Progression.** Chaque condition produit `progress` entre 0 et 1 pour l'interface : feuille = `min(1, courant / cible)`, `all` = minimum des enfants, `any` = maximum des enfants.
9. **Pas de cycle.** `collection_count` et `evolution_of` peuvent dépendre d'autres créatures. Le validateur de catalogue refuse tout cycle de dépendance.

## 2. Types de condition

Tous les `n` sont des entiers `>= 1`. Les types marqués **[ext]** ne figurent pas dans la liste imposée ; ils sont ajoutés et justifiés au §4.

### 2.1 `plan_step_reached`

```json
{ "type": "plan_step_reached", "n": 3 }
```

Vrai quand le palier normalisé du parcours atteint `n` (échelle de 1 à 10, voir ci-dessous). Feuille d'état.

- **Échelle.** Le moteur de plan expose un palier normalisé `ladder` de 0 à 10. Pour une réduction : `ladder = min(10, ceil(10 × paliersEntrés / paliersTotaux))`, où le palier 1 est atteint dès le premier jour suivi. Le palier 10 est le palier final (budget = objectif). Pour un arrêt total avec date : `ladder = floor(10 × (0,2 + 0,8 × min(1, joursSansCigaretteAprèsLaDate / H)))`, avec `H = 30` par défaut.
- **Haute-eau.** On lit `ladderMax`, le plus haut palier jamais atteint. Un changement ou une réinitialisation de plan ne le fait jamais baisser.
- **Pause de palier.** Pendant une pause, les jours suivis comptent pour tous les autres compteurs mais pas pour l'avancée du palier. La condition est donc retardée, jamais perdue.
- **Jours off.** Ils n'avancent pas le palier (ils ne sont pas suivis) et ne le bloquent pas.
- **Plancher anti-compression.** Pour éviter qu'un plan très court ou un arrêt immédiat ne vide la collection en quelques jours, la valeur lue est `min(ladderMax, 1 + floor((joursSuivisTotal − 1) / 4))`.

### 2.2 `streak_followed_days`

```json
{ "type": "streak_followed_days", "n": 7 }
```

Vrai si la **meilleure série douce** de jours suivis atteint `n`. Respecte la plage.

- Une série est une suite de jours suivis. Deux jours suivis consécutifs peuvent être séparés par **au plus 2 jours `empty`** sans casser la série (tolérance de 2 jours).
- Les jours `off` sont transparents : ils ne sont pas comptés dans la longueur et ne comptent pas dans la tolérance. `suivi, off, off, suivi` donne une série de 2.
- Trois jours `empty` consécutifs ou plus terminent la série en cours. La meilleure série, elle, reste acquise. Remplir ensuite ces jours (rattrapage) ou les marquer `off` raccorde les séries (le registre est recalculé).
- Le jour en cours n'est jamais un trou : il n'est pas fini.
- Exemples : `S S E E S` = 3 (tolérance utilisée). `S E E E S` = deux séries de 1.

### 2.3 `days_followed_total`

```json
{ "type": "days_followed_total", "n": 30 }
```

Nombre de jours `followed` crédités. Un jour est suivi s'il contient au moins un geste de suivi : une cigarette notée, un bilan du soir validé (y compris « zéro cigarette »), une envie ou une séance de respiration. Les jours `off` ne comptent pas. Un jour rempli après coup (rattrapage, 30 jours maximum en arrière) compte comme un jour suivi.

### 2.4 `cravings_resisted_total`

```json
{ "type": "cravings_resisted_total", "n": 10 }
```

Nombre de sessions « J'ai envie » terminées avec le résultat « j'ai tenu », d'au moins 60 secondes actives, plafonné à 5 par jour. Une envie qui finit par une cigarette ne compte pas ici (elle compte dans `cravings_faced_total`).

### 2.5 `cravings_faced_total` **[ext]**

```json
{ "type": "cravings_faced_total", "n": 1 }
```

Nombre de sessions « J'ai envie » d'au moins 60 secondes actives, **quel que soit le résultat** (tenu ou « j'ai fumé quand même »), plafonné à 5 par jour. C'est ce type qui récompense l'honnêteté après une envie qui finit mal.

### 2.6 `evening_reviews_total`

```json
{ "type": "evening_reviews_total", "n": 14 }
```

Nombre de jours avec un bilan du soir validé (« tout est noté »), un par jour logique. Le bilan est accepté à tout moment du jour ou après coup (rattrapage). Il n'existe que pour les jours `followed`.

### 2.7 `breathing_sessions_total`

```json
{ "type": "breathing_sessions_total", "n": 12 }
```

Nombre de séances de cohérence cardiaque d'au moins 180 secondes actives (5 s d'inspiration, 5 s d'expiration), plafonné à 3 par jour. La respiration intégrée au flux « J'ai envie » compte comme envie, pas comme séance, sauf si elle dure 180 s ou plus.

### 2.8 `cigarettes_avoided_total`

```json
{ "type": "cigarettes_avoided_total", "n": 100 }
```

Somme, sur les jours suivis et **dont le bilan est validé**, de `min(40, max(0, base − cigarettes))`, où `base` est la consommation quotidienne de départ (verrouillée après 7 jours). Les jours off n'y contribuent pas. Le crédit du jour est lu au moment du bilan et ne baisse jamais ensuite (un oubli noté après le bilan ne retire rien).

### 2.9 `days_under_budget_total`

```json
{ "type": "days_under_budget_total", "n": 10 }
```

Nombre de jours dont le bilan est validé et où `cigarettes <= budget` du jour (le budget respecté, égalité comprise). Les jours sans budget (semaine d'observation) ne comptent pas. Même règle de lecture au bilan que ci-dessus.

### 2.10 `goal_reached`

```json
{ "type": "goal_reached" }
```

Vrai quand le moteur de plan a émis au moins un événement « objectif atteint » dans la plage. Feuille d'état, sans paramètre. Définition fournie par le moteur de plan :

- Réduction : être au palier final et cumuler **7 jours** (pas forcément consécutifs) où le nombre de cigarettes est inférieur ou égal à l'objectif.
- Arrêt total : cumuler **30 jours** sans cigarette notée après la date d'arrêt (pas forcément consécutifs).
- Dans les deux cas, au moins 40 jours suivis au total (plancher de temps).
- Un jour au-dessus de l'objectif retarde l'atteinte, il ne remet jamais le cumul à zéro.
- Un nouvel objectif plus strict (par exemple un arrêt total après une réduction) émet un nouvel événement. Il ne redonne pas la créature (déjà acquise) mais peut déclencher une évolution via la plage `since_discovery` (le jour de découverte lui-même est exclu).

### 2.11 `collection_count`

```json
{ "type": "collection_count", "n": 36, "rarity": "rare", "creatureType": "pluie" }
```

Nombre de créatures possédées (débloquées, qu'elles aient été ouvertes ou non), hors la créature évaluée. `rarity` et `creatureType` sont des filtres optionnels. Feuille d'état.

### 2.12 `event_window`

```json
{
  "type": "event_window",
  "from": "2026-11-01",
  "to": "2026-11-30",
  "challenge": { "type": "days_followed_total", "n": 20 },
  "catchUp":   { "type": "days_followed_total", "n": 20 }
}
```

Défi d'événement saisonnier. Vrai si :

- `challenge` est vrai en ne comptant que les jours de `[from, to]` (bornes incluses), **ou**
- `catchUp` est vrai en ne comptant que les jours à partir de `max(to + 1 jour, premier jour d'utilisation)`, sans date de fin.

Règles :
- `catchUp` est absent = identique à `challenge`. Il est recommandé de toujours le renseigner explicitement et de le garder d'une difficulté équivalente.
- Un événement n'expire jamais : la créature reste obtenable après coup. L'interface affiche « Obtenue pendant l'événement » ou « Obtenue en rattrapage » sans jamais valoriser l'une plus que l'autre.
- Le défi ne doit jamais exiger de ne pas fumer ni un chiffre bas ; il porte sur le suivi et l'engagement. Un `all` de `days_followed_total` et `evening_reviews_total` est recommandé.
- Le calendrier (`from`, `to`) est en jours logiques. L'événement peut être déclaré récurrent côté catalogue (`recurrence: "yearly"`) : chaque année rouvre une fenêtre, sans retirer ce qui est acquis.

### 2.13 `evolution_of`

```json
{ "type": "evolution_of", "creatureId": "etincelle", "level": 3 }
```

Vrai si la créature `creatureId` est au niveau `level` (2 ou 3) ou plus. Feuille d'état.

### 2.14 `all` **[ext]** et `any` **[ext]**

```json
{ "type": "all", "of": [
    { "type": "days_followed_total", "n": 21 },
    { "type": "cigarettes_avoided_total", "n": 100 }
] }
```

```json
{ "type": "any", "of": [
    { "type": "streak_followed_days", "n": 7 },
    { "type": "cravings_resisted_total", "n": 10 }
] }
```

`all` est vrai si tous les enfants le sont, `any` si l'un d'eux l'est. Profondeur maximale : 3. Tableau `of` de 2 à 6 éléments. Les combinateurs transmettent la plage à leurs enfants.

### 2.15 `days_backfilled_total` **[ext]**

```json
{ "type": "days_backfilled_total", "n": 1 }
```

Nombre de jours remplis ou corrigés **au moins un jour logique après leur date** (rattrapage), dans la fenêtre de 30 jours. Un jour ne compte qu'une fois. Sert aux quêtes et à récompenser l'honnêteté après coup.

### 2.16 `outings_attempted_total` et `outings_done_total` **[ext]** (module « Sorties »)

```json
{ "type": "outings_attempted_total", "n": 3 }
{ "type": "outings_done_total", "n": 10 }
```

- `outings_attempted_total` : sorties **tentées ou faites**. Compte les issues `faite`, `partielle` (rentrée plus tôt) et `tentee`. On récompense l'essai, pas la performance : une sortie tentée vaut exactement une sortie réussie.
- `outings_done_total` : sorties **menées** (issues `faite` et `partielle`) ; une sortie seulement tentée n'y compte pas.
- Une sortie remise à plus tard (`reportee`), sans bilan ou supprimée ne compte pour rien, sans aucune pénalité.
- Plafond de **3 sorties créditées par jour** (anti-spam) ; la sortie du jour rapporte aussi 2 de chaleur d'œuf dans le plafond quotidien de 8 (voir ENGINE.md §9). Un jour mis de côté (off) crédite quand même l'essai.
- Date lue : le jour de la sortie (`dayKey`). Les jours futurs sont ignorés. Un ancien registre sans ces champs vaut 0.
- Usage dans le catalogue : deux quêtes (avec `"requires": "outings"`) et, depuis la version 1.2.0, quatre créatures de la collection Kawaii (Renardine et Loutrelle : sorties tentées ou faites ; Alpagnuage et Capybarou : sorties menées). Elles sont toujours écrites en `any` avec une autre voie (jours suivis, bilans, envies…), pour ne rien imposer à quelqu'un qui n'utilise pas le module, et la voie par les sorties porte un plancher de `days_followed_total` (pas de salve en quelques jours).

**Quêtes à module** : une quête peut porter `"requires": "outings"`. Elle n'est proposée (parmi les trois du jour ou comme quête de la semaine) que si le module Sorties est utilisé (ouvert au moins une fois ou alimenté, et carte non masquée) : aucune incitation à sortir pour quelqu'un qui a masqué le module. Le validateur exige assez de quêtes sans module pour tenir les trois propositions du jour. Quêtes livrées : « Une petite sortie, même courte » (jour, `outings_attempted_total 1`, +2) et « Trois sorties dans la semaine » (semaine, `outings_attempted_total 3`, +6, tentées et faites mélangées).

## 3. Feuilles de comptage et feuilles d'état

| Type | Nature | Respecte `range` |
|---|---|---|
| `days_followed_total`, `cravings_resisted_total`, `cravings_faced_total`, `evening_reviews_total`, `breathing_sessions_total`, `cigarettes_avoided_total`, `days_under_budget_total`, `days_backfilled_total`, `outings_attempted_total`, `outings_done_total` | Comptage | Oui |
| `streak_followed_days` | Comptage de série | Oui (seuls les jours de la plage comptent) |
| `goal_reached` | Événement | Oui (événement daté dans la plage) |
| `plan_step_reached`, `collection_count`, `evolution_of` | État | Non |
| `event_window` | Pose sa propre plage | Remplace la plage |
| `all`, `any` | Combinateur | Transmise |

## 4. Types ajoutés et justification

| Type ajouté | Pourquoi il est indispensable |
|---|---|
| `all`, `any` | Combiner un défi d'événement, ou associer un chiffre à un plancher de temps et d'engagement (anti-triche). |
| `cravings_faced_total` | Faire progresser aussi une envie qui finit par une cigarette notée honnêtement. Sans lui, on ne récompenserait que les « j'ai tenu » déclarés. |
| `days_backfilled_total` | Récompenser le rattrapage d'un jour oublié (honnêteté après coup) dans les quêtes. |

## 5. Évaluation : plages et ordre

- Un déblocage est évalué en tours successifs jusqu'à stabilité (3 tours au plus), pour que `collection_count` et `evolution_of` voient les déblocages du même passage.
- Plage d'une évolution : `since_discovery` = jours strictement postérieurs au jour de déblocage de la créature (par défaut), ou `all_time` si la donnée le précise.
- Plage d'une quête : le jour logique (`day`) ou la semaine du lundi au dimanche (`week`). Pour une quête, le seuil effectif est `min(n, nombre de jours non off de la plage)` : une semaine avec jours off ne rend pas la quête impossible.
- Aucun déblocage n'est testé sur un jour futur : un événement dont le `DayKey` dépasse le jour logique courant est ignoré.

## 6. Jours off et jour logique : récapitulatif

| Situation | Comportement |
|---|---|
| Jour marqué off | Aucun crédit, aucun effet sur les séries, le palier, les plafonds ni les quêtes (le seuil s'adapte). Les données saisies ce jour-là sont conservées. |
| Jour off repassé en suivi | Il crédite normalement. |
| Jour suivi repassé en off | Les crédits déjà accordés restent (registre monotone). |
| Jour `empty` | Neutre. Tolérance de 2 dans les séries. Rattrapable 30 jours. |
| Cigarette après la fin de journée | Rattachée à la veille (jour logique). |
| Changement d'heure de fin de journée | S'applique au prochain jour. Les `DayKey` passés ne changent pas. |
| Changement de fuseau ou d'heure d'été | Les `DayKey` passés sont figés. Un jour « répété » fusionne dans le même registre (pas de double crédit). Un jour « sauté » est `empty`. |

## 7. Exemple complet de condition de créature

```json
{
  "id": "etoilou",
  "acquisition": {
    "mode": "milestone",
    "unlockWhen": {
      "type": "all",
      "of": [
        { "type": "evening_reviews_total", "n": 40 },
        { "type": "days_followed_total", "n": 45 }
      ]
    }
  },
  "evolutions": [
    { "level": 2, "when": { "type": "evening_reviews_total", "n": 14 }, "scope": "since_discovery" },
    { "level": 3, "when": { "type": "evening_reviews_total", "n": 40 }, "scope": "since_discovery" }
  ]
}
```
