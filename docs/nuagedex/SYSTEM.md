# Nuagédex — Spécification du système de collection

Statut : spécification v1, à valider par le fondateur. Documents liés : `UNLOCK-DSL.md` (référence du langage de conditions), `catalog.json` (catalogue des créatures, écrit à part), `prototype/` (planche de refonte, rendu des formes, garde-robe).

Les chiffres de cadence de ce document viennent d'une simulation jour par jour (400 parcours simulés par profil, utilisatrice honnête avec mauvaises semaines, jours off et oublis). Ils sont donnés comme cibles de réglage, à rejouer en test automatique (voir §11).

---

## 1. Vision et principes

**Vision.** Le Nuagédex est la collection des créatures-nuages de Souffle. Il transforme un parcours difficile en une histoire que l'on peut feuilleter : chaque créature est le souvenir d'un moment réel (la première envie traversée, la première semaine, le premier bilan fait un mauvais jour). Il doit donner envie de revenir demain, sans jamais donner envie de se cacher après un écart.

**Ce qu'on récompense.** L'honnêteté et la présence : noter ses cigarettes (même un mauvais jour), faire le bilan du soir, traverser une envie, respirer, rattraper un jour oublié. Les chiffres bas arrivent en bonus cumulé, jamais en passage obligé.

### Les dix principes

1. **Zéro culpabilité.** Rien ne se perd. Aucune créature ne disparaît, aucun déblocage n'est retiré, aucun compteur ne repart à zéro de façon punitive. Un mauvais jour peut au pire retarder une récompense.
2. **Pas de date limite, pas de FOMO.** Un œuf attend aussi longtemps qu'il faut. Un événement saisonnier reste obtenable après coup par un défi équivalent. Aucune récompense « disparaît à minuit ».
3. **L'indifférence au chiffre.** Plus de 80 % de la progression ne lit pas le nombre de cigarettes. Quelqu'un qui note 14 cigarettes honnêtement progresse exactement comme quelqu'un qui en note 4 (voir §2.5).
4. **Le temps est une porte, pas un piège.** Les plus belles récompenses demandent des cumuls honnêtes sur la durée (jours suivis, bilans, envies, objectif). On ne peut pas les « acheter » en trichant sur un jour, et mentir ne fait gagner que quelques jours.
5. **Désir de collection avant tout.** Silhouettes visibles, indices, barres de progression, numéros qui se remplissent. On sait toujours ce qu'on poursuit.
6. **Les deux profils gagnent.** Réduction progressive et arrêt total avec date suivent la même mécanique. L'objectif final atteint donne la créature Légendaire.
7. **Gratuit, sans pression sociale.** Aucun achat, aucune monnaie premium, aucun classement, aucun partage obligatoire. Tout reste sur l'appareil.
8. **Extensible par les données.** Ajouter une créature, une tenue, un événement ou une quête se fait dans le catalogue JSON. Aucun déploiement de logique.
9. **Un moteur pur et testé.** Les règles de déblocage sont une fonction sans interface, rejouable sur un historique entier (import, correction, mise à jour du catalogue).
10. **Ton chaleureux et concret.** Jamais moralisateur, aucune allégation médicale. Souffle parle de ce qu'elle a fait (« tu as fait ton bilan 14 fois »), jamais de ce qu'elle aurait dû faire.

### Exemples de ton

| Moment | Texte |
|---|---|
| Éclosion | « Quelque chose bouge dans l'œuf. Tu l'as bien couvé. » |
| Bilan fait un mauvais jour | « Dur, cette journée. Tu l'as notée quand même, c'est ça qui compte. » |
| Retour après 5 jours | « Souffle t'a gardé ta place. L'œuf est resté au chaud. » |
| Évolution | « Pousse a grandi, parce que tu as continué à noter, jour après jour. » |
| Écart | « Une journée plus lourde ne retire rien à ta collection. On avance. » |

---

## 2. Boucle de jeu

### 2.1 Les quatre rythmes

| Rythme | Durée | Ce qui se passe | Récompense |
|---|---|---|---|
| Jour | 2 à 3 minutes | Elle ouvre, note ou fait le bilan, voit le Souffle du jour. | Chaleur pour l'œuf, parfois une quête. |
| Quelques jours | 4 à 8 jours | L'œuf se remplit, silhouette à moitié, éclosion. | Une créature d'œuf (Commun ou Rare). |
| Semaine | 7 jours | Un jalon cumulé tombe (série, bilans, envies, palier). Quête de la semaine. | Une créature de jalon, une évolution. |
| Parcours | 8 à 12 semaines | Le dernier palier puis l'objectif atteint. | La créature Légendaire du parcours, puis évolution « de maintien ». |

### 2.2 Ressources : on garde ce qui sert, on supprime le reste

| Ressource | Décision | Justification |
|---|---|---|
| **Œuf de nuage** | Gardé. Moteur central. | Donne un rythme régulier (une éclosion tous les 4 à 8 jours), une attente positive, et un objet à regarder grandir. Voir §2.3. |
| **Chaleur** | Gardée. Remplace l'XP. | C'est la seule monnaie de progression : elle chauffe l'œuf. Elle est gagnée par des gestes (suivre, faire le bilan, traverser une envie, respirer). Visible, concrète, jamais perdue. |
| **XP** | Supprimée. | Doublon de la chaleur. Un deuxième compteur n'ajouterait que du bruit. Les niveaux d'évolution se lisent directement dans les compteurs du DSL. |
| **Gemmes** | Supprimées du Nuagédex. | Sans boutique ni achat, une monnaie n'a aucun endroit où se dépenser. Elle créerait un faux besoin d'économie et de la frustration (« j'ai assez de gemmes ? »). À trancher au niveau produit : la planche de refonte en promet encore pour l'envie tenue. |
| **Boucliers de série** | Supprimés. | Ils existent pour protéger une série fragile. Ici la série est « douce » : tolérance de 2 jours vides, jours off transparents, meilleure série conservée (voir DSL §2.2). Un bouclier à gérer serait une pression en plus. |
| **Niveau de joueuse** | Non créé. | Un niveau global jugerait la personne. Seules les créatures évoluent. |

### 2.3 Chaleur : comment elle se gagne

Chaleur gagnée par jour logique, plafonnée à **8 par jour** (hors quêtes et bonus uniques).

| Geste | Chaleur | Condition |
|---|---|---|
| Jour suivi | 3 | Au moins un geste de suivi : cigarette notée, bilan validé (même « zéro »), envie, respiration. |
| Bilan du soir | 2 | Une fois par jour logique. Identique quel que soit le nombre de cigarettes. |
| Envie affrontée | 1 | Session « J'ai envie » d'au moins 60 s, **tenue ou non**. Maximum 1 par jour pour la chaleur. |
| Cohérence cardiaque | 1 | Séance d'au moins 180 s actives. Maximum 1 par jour pour la chaleur. |
| Carnet remis à jour | 1 | Une fois par jour et au plus 3 par semaine : un jour passé est corrigé à la hausse (cigarettes oubliées ajoutées). L'honnêteté rapporte. |

Bonus hors plafond :

| Bonus | Chaleur | Règle |
|---|---|---|
| Premier jour | +12 | Une fois. Le premier œuf éclot le jour 1 (coût 12). |
| Quête du jour | +2 | Facultative, voir §7. |
| Quête de la semaine | +6 | Facultative. |
| Retrouvailles | +10 | Au retour après 3 jours vides ou plus, une fois, et au plus une fois tous les 14 jours. Pas de message de culpabilité : « Souffle est content de te revoir. » |

Règles :
- **Rattrapage.** Un jour rempli après coup crédite la chaleur de ce jour. Au-delà de 7 jours en arrière, la chaleur est réduite de moitié (le jour compte entièrement pour les compteurs). C'est un frein anti-farm, pas une sanction : elle ne retire rien.
- **Jamais en arrière.** Un jour ne rapporte jamais moins que ce qu'il a déjà rapporté (registre monotone).
- **Indifférence au chiffre.** Aucune ligne de ce tableau ne dépend du nombre de cigarettes.
- **Moyenne attendue.** Environ 6,3 de chaleur par jour (quêtes et bonus compris) pour une utilisatrice régulière, soit environ 10 œufs éclos en 12 semaines.

### 2.4 L'œuf de nuage : étude et choix

Trois mécaniques ont été comparées.

| Option | Principe | Avantages | Défauts | Verdict |
|---|---|---|---|---|
| A. Déblocage direct | Chaque créature a son seuil. | Clair, juste, aucune chance. | Longues périodes sans rien (de J14 à J30 dans nos simulations), pas de rituel quotidien. | Insuffisant seul. |
| B. Œuf seul | Tout vient d'œufs tirés au sort. | Rythme régulier, joie de l'éclosion. | Impression de loterie, créatures « mauvaises » non voulues, rien pour les moments forts (objectif atteint). | Rejeté : un Légendaire tiré au hasard dévalue l'objectif. |
| **C. Hybride (retenu)** | Œufs pour le rythme et les Communs/Rares, jalons visibles pour la fierté et les Épiques/Légendaires. | Les deux besoins sont servis. Aucun hasard sur les créatures que l'on poursuit. | Deux chemins à expliquer (un seul écran, « Nid » et « Bientôt »). | **Retenu.** |

**Règles de l'œuf**

1. **Un œuf actif à la fois.** Il est posé dans le Nid, chauffé par la chaleur. Chaleur en trop : reportée sur l'œuf suivant.
2. **Contenu décidé à l'avance, stable.** Au moment de choisir l'œuf, la créature est tirée par une graine (`hash(installSalt, indexOeuf, emplacement)`). Quitter l'app, la recharger ou réinstaller (avec sauvegarde) ne change rien. Pas de « reroll ».
3. **Choix du type, sans monnaie.** À chaque nouvel œuf, trois œufs sont proposés, chacun aux couleurs d'un type (Pluie, Plante, Nuit…). Elle en choisit un (ou « laisse Souffle choisir »). L'espèce exacte reste une surprise. Pour que tout soit atteignable : tout type absent des propositions depuis 4 œufs est imposé dans les prochaines.
4. **Tiers d'œuf.** Le cycle est : tacheté (Commun, coût 40), tacheté (Commun, coût 40), irisé (Rare, coût 80), puis on recommence. L'œuf de départ coûte 12. Les Épiques et Légendaires ne sortent jamais d'un œuf.
5. **Pas de doublon.** Un œuf ne contient jamais une créature déjà possédée. Si le tier demandé est épuisé, on passe au tier voisin. Si tous les œufs sont épuisés, l'œuf donne une tenue (voir §9, `Outfit`). Si tout est complet, le Nid se met au repos (voir §10.5).
6. **Silhouette à mi-chaleur.** À 50 %, une silhouette teintée apparaît sous la coquille (type visible). À 85 %, le nom devient partiellement lisible (« P_ _ _ _ »).
7. **Éclosion manuelle.** L'œuf plein attend. Elle le touche quand elle veut : l'éclosion est un moment qu'elle déclenche, jamais un événement qui passe.
8. **Pas de décroissance.** La chaleur ne baisse jamais et l'œuf ne refroidit pas.
9. **Le catalogue grandit.** Si de nouvelles créatures sont ajoutées, les œufs reprennent seuls. Une créature dont les conditions sont déjà remplies est donnée à la prochaine évaluation (file d'ouverture, voir §10.3).

### 2.5 Principe d'indifférence au chiffre et anti-triche

Les données sont auto-déclarées. On ne cherche pas à empêcher de mentir, on rend le mensonge sans intérêt.

**Trois verrous structurels**

1. **Les chemins rapides ne lisent pas le chiffre.** Chaleur, œufs, séries, bilans, envies, respiration, jours suivis et paliers ignorent le nombre de cigarettes. Le plan avance au nombre de jours suivis (jamais à la performance), donc sous-déclarer ne fait pas avancer plus vite. Dans la grille de référence (§4.3), 37 créatures sur 42 sont insensibles au chiffre.
2. **Les chiffres sont toujours doublés d'un plancher de temps et d'engagement.** `cigarettes_avoided_total` et `days_under_budget_total` n'apparaissent que dans des `all` avec `days_followed_total` ; `goal_reached` exige au moins 40 jours suivis et un cumul de jours à l'objectif (7 en réduction, 30 en arrêt total). Mentir fait gagner au mieux quelques jours.
3. **Les plus belles récompenses viennent de cumuls honnêtes.** Épiques et Légendaires reposent sur des totaux (bilans, envies, jours suivis, objectif), pas sur une valeur unique.

**Anti-farm**

| Triche possible | Gain | Pourquoi ça ne vaut pas le coup |
|---|---|---|
| Sous-déclarer ses cigarettes | `days_under_budget`, `avoided`, objectif plus tôt | Le plan, la chaleur et les séries ne bougent pas. Planchers de temps. Perte du vrai suivi (stats, économies). |
| Appuyer sur « J'ai envie » sans envie | Chaleur, `cravings_*` | 60 s actives minimum, 5 envies par jour comptées, 1 pour la chaleur. Le geste (respirer 1 minute) est utile quand même. |
| Séances de respiration à répétition | `breathing_sessions` | 180 s actives, 3 par jour comptées, 1 pour la chaleur. |
| Remplir 30 jours d'un coup | Jours suivis, bilans | Plafonds par jour, chaleur réduite de moitié au-delà de 7 jours, fenêtre de 30 jours. Les jours remplis comptent comme des jours suivis : si elle les a vécus, c'est du suivi légitime. |
| Mentir puis corriger | Crédit « sous budget » d'un jour | Gain borné à un jour par jour menti. Exploit résiduel connu et accepté (voir §8, cas 4). |
| Changer l'horloge de l'appareil | Jours futurs, rejeu | Événements à `DayKey` futur ignorés. Un jour ne crédite qu'une fois (registre idempotent). Aucun jour ne rapporte sans geste. |
| Gonfler `base` ou baisser l'objectif | `avoided`, `goal_reached` | La consommation de départ est verrouillée après 7 jours (plafond 60). L'objectif peut être abaissé à tout moment, relevé seulement par réinitialisation, qui ne redonne rien. |
| Modifier le JSON local ou une sauvegarde | Tout | Aucun intérêt externe : aucun classement, aucun gain réel. Pas de signature. |

**L'honnêteté rapporte, explicitement :** carnet remis à jour (+1 chaleur), rattrapage compté comme jour suivi, envie traversée sans l'avoir « tenue » (`cravings_faced_total`), bilan identique les bons et mauvais jours.

### 2.6 Contrat avec le moteur de plan

Le Nuagédex ne calcule pas le plan. Il lit des faits exposés par le moteur de jours et de plan (voir planche de refonte, §6).

| Fait | Définition |
|---|---|
| `status` du jour | `followed`, `off` ou `empty`. |
| `budget` du jour | Budget du palier en cours (`null` pendant la semaine d'observation). |
| `ladder` | Palier normalisé de 0 à 10. Réduction : `ceil(10 × paliersEntrés / paliersTotaux)`. Arrêt total : `floor(10 × (0,2 + 0,8 × min(1, joursSansCigaretteAprèsLaDate / 30)))`. |
| Pause de palier | État du plan : les jours suivis comptent partout sauf pour l'avancée du palier. |
| `goal` | Événement émis quand l'objectif est atteint : réduction = palier final et 7 jours (non consécutifs) à l'objectif ; arrêt total = 30 jours sans cigarette notée après la date ; dans les deux cas au moins 40 jours suivis. |
| Verrous | `base` figé après 7 jours. Objectif : baisse libre, hausse par réinitialisation uniquement. |

Le jour logique, les jours off, le rattrapage (30 jours) et les pauses sont détaillés dans `UNLOCK-DSL.md` §6 et dans le §8 ci-dessous.

### 2.7 Découverte des créatures : silhouette, indice, fiche qui se remplit

**Choix : silhouettes visibles avec indice, plus quelques cases secrètes.** Argument : le désir de collection vient de ce qu'on voit sans l'avoir. Une grille de « ??? » identiques ne donne envie de rien ; une silhouette teintée (type, rareté, numéro) avec une phrase d'indice (« Une série de 7 jours suivis ») donne un but concret. Le secret total est gardé pour une petite part (au plus 10 % du catalogue) afin de garder des surprises.

**Mode de révélation** (champ `reveal` du catalogue) :

| Mode | Ce qu'on voit avant le déblocage | Usage |
|---|---|---|
| `silhouette` | Silhouette teintée, type, rareté, indice et barre de progression dès le jour 1. | Légendaires de parcours (la créature de l'objectif est visible dès le début), Épiques de jalon. |
| `progress` | `#014 ???` jusqu'à 40 % de progression, puis silhouette, indice et barre. | La majorité des Rares de jalon. |
| `secret` | `#014 ???`, rien d'autre, jusqu'au déblocage. | Petits secrets (au plus 10 %), l'en-tête affiche « + 3 cachées ». |

Créatures d'œuf : visibles comme « Dans un œuf » (silhouette) dès 50 % de chaleur de leur œuf.

**Les états d'une créature** (détaillés au §10) : verrouillée, aperçue, découverte, évoluée.

**La fiche se remplit** avec l'usage, sans effort de sa part :

| Élément | Quand il apparaît |
|---|---|
| Portrait, nom, type, rareté, numéro, phrase de présentation | À la découverte. |
| « Comment elle est arrivée » (éclose le 12 nov, ou jalon atteint) | À la découverte. |
| Souvenir du jour (une phrase positive, par exemple « ce jour-là, tu as fait ton bilan ») | À la découverte. Jamais un chiffre de cigarettes. |
| Carnet de la créature (3 lignes d'anecdotes) | À 3, 10 et 30 jours en tant que Souffle du jour. |
| Évolution niveau 2 et 3 (portrait, nom, pourquoi) | À chaque évolution. |
| Compteur « Souffle du jour » | Dès le premier jour où elle est tirée. |

---

## 3. Vocabulaire fermé des conditions de déblocage

La référence complète (paramètres, sémantique exacte, exemples JSON, comportement avec jours off et jour logique) est dans `UNLOCK-DSL.md`. Résumé :

| Type | Paramètres | Nature | Note |
|---|---|---|---|
| `plan_step_reached` | `n` (1 à 10) | État | Palier normalisé, haute-eau, pauses retardent seulement. |
| `streak_followed_days` | `n` | Série | Série douce, tolérance 2 jours vides, jours off transparents. |
| `days_followed_total` | `n` | Comptage | Jours suivis, off exclus. |
| `cravings_resisted_total` | `n` | Comptage | Envies tenues (60 s, 5 par jour). |
| `evening_reviews_total` | `n` | Comptage | Un bilan par jour. |
| `breathing_sessions_total` | `n` | Comptage | 180 s, 3 par jour. |
| `cigarettes_avoided_total` | `n` | Comptage | Jours bilanés seulement, plafond par jour. |
| `days_under_budget_total` | `n` | Comptage | Budget respecté, lu au bilan. |
| `goal_reached` | aucun | Événement | Défini par le moteur de plan. |
| `event_window` | `from`, `to`, `challenge`, `catchUp?` | Événement | Défi dans la fenêtre ou en rattrapage sans date de fin. |
| `collection_count` | `n`, `rarity?`, `creatureType?` | État | Créatures possédées. |
| `evolution_of` | `creatureId`, `level` | État | Évolution atteinte. |

**Types ajoutés (justifiés dans `UNLOCK-DSL.md` §4) :** `all`, `any` (combinateurs), `cravings_faced_total` (envie affrontée quel que soit le résultat, pour l'honnêteté), `days_backfilled_total` (jours rattrapés, pour les quêtes).

---

## 4. Raretés et cadence cible

### 4.1 Raretés

| Rareté | Rôle | Obtention | Part du catalogue v1 |
|---|---|---|---|
| Commun | Habitude et surprise douce. | Œufs (tacheté) et premiers jalons. | 16 sur 42 |
| Rare | Premiers paliers de fierté. | Œufs irisés et jalons de 7 à 30 jours. | 14 sur 42 |
| Épique | Cumuls honnêtes et durables. | Jalons uniquement. | 9 sur 42 |
| Légendaire | Objectif et maîtrise. | Jalons uniquement. | 3 sur 42 |

Catalogue v1 recommandé : **42 créatures**. Si le catalogue livré est plus petit, la cadence ci-dessous reste vraie pour le début ; la fin de parcours se compresse (les œufs s'épuisent et donnent des tenues).

### 4.2 Cadence cible (créatures possédées, Souffle compris, moyenne simulée)

| Jalon temporel | Réduction, plan de 12 sem. | Réduction, plan de 8 sem. | Arrêt total (30 jours) |
|---|---|---|---|
| Jour 1 | 3 | 3 | 3 |
| Semaine 1 (J7) | 7 | 7 | 8 |
| Semaine 2 (J14) | 10 | 10 | 10 |
| Mois 1 (J30) | 13 | 13 | 14 |
| Mois 2 (J60) | 21 | 23 | 25 |
| Objectif final | 28 (J84 à J90) | 23 à 24 (J59) | 21 à 22 (J46) |
| Mois 3 (J90) | 30 | 30 | 30 |
| Mois 4 (J120) | 36 | 36 | 36 |
| Mois 5 (J140) | 39 | 39 | 40 |

Lecture :
- **Jour 1 : 3 créatures.** Souffle (départ), l'œuf de départ qui éclot, le jalon « premier bilan ». C'est le crochet d'habitude.
- **Semaine 1 : 7 créatures.** La semaine où l'on décroche le plus. Les rares jalons (série de 3 jours, 3 envies, 3 respirations) rapprochent les premières victoires.
- **À l'objectif : environ 70 % du catalogue.** Il reste toujours de quoi poursuivre après l'objectif (évolutions, jalons de maintien, événements).
- **Épuisement.** Dans aucun scénario la collection n'est complète avant J140. Le reste (3 à 4 créatures plus les évolutions de niveau 3) s'étale sur 6 à 10 mois.
- **Arrêt total.** Plus rapide au début (le palier avance par jours sans cigarette), mais le plancher anti-compression et les jalons de comptage empêchent une collection vidée en un mois.
- **Creux connu : semaines 3 et 4** (10 à 12 créatures). Compensé par les évolutions (2 à J28) et les quêtes de la semaine. À surveiller dans les métriques (§11).

### 4.3 Grille de jalons de référence

Chaque ligne est un emplacement de catalogue ; le catalogue peut choisir quelle créature l'occupe. Jours = médiane simulée (plan 12 semaines, utilisatrice honnête).

| # | Condition (DSL) | Rareté | Jour médian | Sensible au chiffre |
|---|---|---|---|---|
| Départ | `acquisition: starter` | Commun | J1 | Non |
| M1 | `evening_reviews_total 1` | Commun | J1 | Non |
| M2 | `streak_followed_days 3` | Commun | J3 | Non |
| M3 | `cravings_faced_total 3` | Commun | J2 | Non |
| M4 | `breathing_sessions_total 3` | Commun | J8 | Non |
| M5 | `streak_followed_days 7` | Rare | J7 | Non |
| M6 | `cravings_resisted_total 15` | Rare | J16 | Non |
| M7 | `plan_step_reached 3` | Rare | J14 | Non |
| M8 | `evening_reviews_total 20` | Rare | J30 | Non |
| M9 | `all[days_followed_total 25, cigarettes_avoided_total 150]` | Rare | J38 | Oui |
| M10 | `all[days_followed_total 25, days_under_budget_total 20]` | Rare | J50 | Oui |
| M11 | `breathing_sessions_total 15` | Rare | J49 | Non |
| M12 | `streak_followed_days 30` | Épique | J35 | Non |
| M13 | `plan_step_reached 5` | Épique | J31 | Non |
| M14 | `evening_reviews_total 50` | Épique | J73 | Non |
| M15 | `cravings_resisted_total 60` | Épique | J96 | Non |
| M16 | `plan_step_reached 8` | Épique | J63 | Non |
| M17 | `all[days_followed_total 45, cigarettes_avoided_total 600]` | Épique | J79 | Oui |
| M18 | `breathing_sessions_total 40` | Épique | J121 | Non |
| M19 | `event_window` « Mois sans tabac » (voir §7.3) | Épique | Selon le calendrier | Non |
| M20 | `days_followed_total 100` | Rare | J109 | Non |
| M21 | `days_followed_total 180` | Épique | Au-delà de J140 | Non |
| M22 | `goal_reached` | **Légendaire** | J84 à J90 | Oui (via le plan) |
| M23 | `collection_count 36` | Légendaire | J123 | Non |
| M24 | `all[goal_reached, evolution_of(<créature de l'objectif>, 3)]` | Légendaire | Objectif + 90 jours | Oui (via le plan) |

Œufs : 11 Communs (œuf tacheté) et 6 Rares (œuf irisé), 17 au total, éclos entre J1 et J140.

Exemples pour les dix créatures du prototype : Souffle (départ), Minouage (œuf, Commun), Lapinuage (œuf, Commun), Nounouage (œuf irisé, Rare), Gouttelette (M6), Pousse (M5), Étoilou (M14, « expert du bilan du soir »), Étincelle (M13, évolue à chaque palier), Solaris (M12, série de 30 jours), Aurore (M22).

**Part dépendante du plan : 5 créatures** (M7, M13, M16, M22, M24). Une pause de palier en retarde au plus 5 ; les 19 autres jalons ne bougent pas.

### 4.4 Simulation : utilisatrice qui passe de 20 à 0 cigarettes en 10 paliers

**Hypothèses du scénario.**
- Plan de réduction : 20 cigarettes par jour au départ, 10 paliers, budget de 18, 16 … 2, 0 ; un palier dure 7 jours suivis. L'objectif est 0.
- Deux mauvaises semaines : J22 à J28 et J43 à J49 (3 cigarettes au-dessus du budget). Elle prend une **pause de palier** de 7 jours suivis à J43.
- 3 jours off : J18, J19, J45. 2 jours oubliés non rattrapés : J33, J34 (le reste : 4 % d'oublis aléatoires).
- Bilan du soir : 80 % des jours normaux, 60 % des mauvais. Envies : 2 par jour (S1 à S4), 1,5 (S5 à S8), 1,2 (ensuite) ; elle en utilise le bouton 80 % du temps et en tient 60 % (40 % pendant les mauvaises semaines). Respiration autonome : 35 % des jours. Quêtes : 35 % du quotidien, 60 % de l'hebdomadaire.
- Chaleur moyenne observée : 6,3 par jour. Objectif atteint en moyenne au jour 85 (12e semaine).

**Résultats, semaine par semaine** (moyenne de 400 parcours, valeurs arrondies, cumuls) :

| Semaine | Jour | Palier | Jours suivis | Bilans | Envies tenues | Respirations | Chaleur cumulée | Créatures | dont œufs | dont jalons | Évolutions | Rares | Épiques | Légendaires |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 7 | 2 | 7 | 5 | 6 | 2 | 59 | 7 | 2 | 4 | 0 | 1 | 0 | 0 |
| 2 | 14 | 3 | 14 | 11 | 13 | 5 | 107 | 10 | 3 | 6 | 0 | 2 | 0 | 0 |
| 3 | 21 | 3 | 18 | 15 | 18 | 6 | 141 | 11 | 3 | 7 | 0 | 3 | 0 | 0 |
| 4 | 28 | 4 | 25 | 19 | 22 | 9 | 185 | 12 | 4 | 7 | 2 | 4 | 0 | 0 |
| 5 | 35 | 5 | 30 | 23 | 25 | 10 | 218 | 16 | 5 | 10 | 3 | 5 | 2 | 0 |
| 6 | 42 | 6 | 37 | 28 | 30 | 13 | 264 | 18 | 6 | 12 | 3 | 7 | 2 | 0 |
| 7 | 49 | 6 (pause) | 42 | 31 | 33 | 15 | 302 | 19 | 6 | 12 | 4 | 7 | 2 | 0 |
| 8 | 56 | 7 | 49 | 37 | 38 | 17 | 348 | 21 | 7 | 13 | 4 | 9 | 2 | 0 |
| 9 | 63 | 8 | 56 | 42 | 41 | 20 | 394 | 23 | 8 | 14 | 7 | 9 | 3 | 0 |
| 10 | 70 | 9 | 63 | 48 | 45 | 22 | 439 | 24 | 9 | 14 | 8 | 9 | 3 | 0 |
| 11 | 77 | 10 | 69 | 53 | 49 | 24 | 485 | 26 | 9 | 15 | 9 | 9 | 4 | 0 |
| 12 | 84 | 10 | 76 | 58 | 53 | 27 | 530 | 28 | 11 | 17 | 10 | 10 | 5 | 0 |
| 13 | 91 | 10 | 83 | 64 | 57 | 29 | 576 | 30 | 12 | 17 | 11 | 10 | 5 | 1 |
| 16 | 112 | 10 | 103 | 80 | 69 | 36 | 713 | 34 | 14 | 19 | 17 | 12 | 6 | 1 |
| 20 | 140 | 10 | 130 | 102 | 84 | 45 | 895 | 39 | 17 | 21 | 23 | 14 | 7 | 2 |

Colonne « Palier » : la pause de J43 la retient une semaine (palier 6 à J42 et J49) ; la semaine suivante repart. Les colonnes « Rares », « Épiques » et « Légendaires » comptent les créatures de ces raretés possédées ; l'écart avec le total est celui des Communs et de Souffle (« Légendaires » compte ici l'objectif ; la collection 36 de M23 tombe vers J123).

**Vérifications de la cadence.**
- **Semaine 1** : 7 créatures, pas de journée sans événement positif.
- **Mauvaises semaines (S4 et S7)** : la collection continue de grandir (12 à 19 créatures entre J28 et J49) car œufs, bilans, respirations et envies ne dépendent pas du chiffre. Ce qui est retardé : M10 (budget respecté), le palier (pause), M9 (moins d'évitées).
- **Jours off et oublis** : J18, J19, J45 ne coûtent rien (série conservée, tolérance utilisée pour J33 et J34 sans la casser).
- **Honnêteté** : à J28, 19 bilans validés ont généré 38 chaleur, soit 20 % de la chaleur totale, indépendamment de la réussite.
- **Pause de palier** : la progression passe de 12 à 19 créatures malgré une pause, parce que les jalons dépendant du plan ne sont que 5 sur 24.
- **Fin de parcours** : l'objectif tombe à J85 en moyenne (J84 à J90), la créature Légendaire arrive avec une collection à 70 % ; l'évolution de maintien (M24) donne un cap de 90 jours après.

**Plan court (8 semaines, palier de 5 jours).** Objectif moyen à J59. Collection : 7 (J7), 10 (J14), 13 (J30), 23 (J60). L'écart avec le plan de 12 semaines est faible, car seuls 5 jalons dépendent du palier et les œufs ne dépendent pas du plan.

**Arrêt total avec date (sans préparation, 30 jours sans cigarette cumulés, 2 mauvaises périodes, 3 jours off).** Objectif moyen à J46. Collection : 8 (J7), 14 (J30), 25 (J60), 30 (J90). Les jalons de palier tombent plus tôt (palier 5 vers J20) mais le plancher anti-compression (`DSL §2.1`) et les jalons de comptage maintiennent la cadence. Les 90 jours suivant l'objectif sont portés par l'évolution de maintien, les œufs et les jalons de bilans, d'envies et de respirations.

---

## 5. Évolutions

### 5.1 Principes

- **Trois niveaux.** Niveau 1 à la découverte. Niveau 2 « Éveil ». Niveau 3 « Éclat ». Le prototype montre la lignée Étincelle, Éclairon, Foudroyant.
- **Elles se méritent en continuant, pas en réussissant.** Une évolution se déclenche par un compteur d'affinité compté **depuis la découverte de la créature** (plage `since_discovery` : jours strictement après le jour de déblocage). Une créature découverte tard ne fait donc pas évoluer tout de suite, et une créature découverte tôt a le temps de grandir.
- **Pas toutes.** Les Épiques ont toutes leurs 3 niveaux. Environ 40 % des Rares et 15 % des Communs évoluent. Les Légendaires de parcours évoluent via le maintien. Cela donne environ une évolution par semaine entre J28 et J90 (2 à J28, 10 à J84, 23 à J140 dans la simulation), assez pour surprendre sans submerger.
- **Elles ne régressent jamais.** Une évolution acquise reste, quoi qu'il arrive ensuite.

### 5.2 Ce qui déclenche chaque niveau

| Niveau | Délai cible (depuis la découverte) | Forme de la condition |
|---|---|---|
| 2 « Éveil » | Environ 3 semaines (4 pour les Épiques) | Compteur d'affinité du type, seuil bas |
| 3 « Éclat » | Environ 8 semaines (10 pour les Épiques) | Même compteur, seuil plus élevé |

Compteur d'affinité par type (suggestion pour le catalogue ; seuil niveau 2 puis niveau 3, comptés depuis la découverte) :

| Type | Condition d'affinité | Niv. 2 | Niv. 3 |
|---|---|---|---|
| Air | `breathing_sessions_total` | 8 | 20 |
| Brume, Vent | `cravings_faced_total` | 15 | 40 |
| Câlin | `any[evening_reviews_total, days_backfilled_total]` | 14 bilans ou 3 jours rattrapés | 40 bilans |
| Pluie, Plante | `days_followed_total` | 20 | 55 |
| Nuit | `evening_reviews_total` | 14 | 40 |
| Éclair | `plan_step_reached` (état, absolu) | 5 | 9 |
| Soleil | `streak_followed_days` | 14 | 40 |
| Arc-en-ciel | `days_followed_total`, ou un nouvel objectif plus strict (`goal_reached`) | 30 | 90 |

Exemple (Pousse, type Plante, Rare) : niveau 2 = `days_followed_total 20` depuis la découverte ; niveau 3 = `days_followed_total 55`. Le catalogue peut toujours choisir une autre condition de la liste du DSL.

### 5.3 Ce qui se passe visuellement

| Niveau | Rendu | Nom |
|---|---|---|
| 1 | Forme de base, teinte du type. | Nom d'espèce. |
| 2 | Un peu plus grande, un signe propre au type (éclair sur le front, feuille qui s'ouvre, croissant), expression plus sûre. | Nom du niveau 2. |
| 3 | Aura animée et palette plus claire, petite particule en orbite. Aucune forme menaçante ni fumée. | Nom du niveau 3. |

Chaque niveau acquis devient une **variante tirable** pour le Souffle du jour (la collection de formes grandit sans nouvelle illustration).

### 5.4 Déroulé

1. L'évolution est enregistrée dès que la condition est vraie.
2. Un badge « Prête à évoluer » apparaît sur la fiche. L'écran d'évolution (§10.4) se lance quand elle le décide ou à la prochaine ouverture du Nuagédex.
3. Jamais pendant une envie, une respiration ou un bilan en cours.
4. Au plus 3 cérémonies d'affilée par session ; le reste attend la suivante, sans rien perdre.

---

## 6. Souffle du jour : tirage stable

**But.** Chaque jour logique, une forme et une tenue, identiques toute la journée, tirées parmi ce qu'elle possède. Même graine, même résultat.

### 6.1 Entrées

- `dayKey` du jour logique (la bascule suit son heure de fin de journée, pas minuit).
- `installSalt` (aléatoire, créé à l'installation, conservé dans la sauvegarde) : deux personnes n'ont pas le même calendrier.
- `pool.forms` : liste de `{creatureId, level}` pour chaque créature possédée et chaque niveau atteint (le niveau 1 est toujours présent).
- `pool.hats`, `pool.faces`, `pool.necks` : tenues possédées plus « aucune ».
- `history` : `{dayKey → look}` des 60 derniers jours.
- `prefs.favoriteLook` : look épinglé (forme et tenue), optionnel.

### 6.2 Algorithme

```ts
function souffleOfTheDay(dayKey: DayKey, pool: Pool, history: LookHistory, favorite?: SouffleLook): SouffleLook {
  if (history[dayKey]) return history[dayKey];            // figé : stable toute la journée
  const rnd = mulberry32(fnv1a(`${pool.salt}:souffle:${dayKey}`));
  const prev = history[prevDayKey(dayKey)]?.form.creatureId;   // seulement si la veille a été vue
  const forms = pool.forms.filter(f => pool.forms.length < 2 || f.creatureId !== prev);

  // 1. Look favori : environ 1 jour sur 4, jamais deux jours d'affilée
  if (favorite && rnd() < 0.25 && favorite.form.creatureId !== prev) return freeze(favorite);

  // 2. Forme : tirage pondéré
  const weight = (f: FormRef) =>
      (shownInLast6Days(f.creatureId, history) ? 0.35 : 1)   // rotation
    * (unlockedWithin3Days(f.creatureId) ? 2.5 : 1);           // fraîcheur
  const form = weightedPick(forms, weight, rnd);

  // 3. Niveau : le plus haut possédé 7 fois sur 10, sinon un niveau possédé au hasard
  // 4. Tenue : chapeau (aucun inclus, uniforme, ×2 si récent), visage et cou (1 fois sur 2 aucun)
  const look = { form: pickLevel(form, rnd), hat: pick(pool.hats, rnd), face: maybe(pool.faces, rnd), neck: maybe(pool.necks, rnd) };
  return freeze(look);                                      // écrit history[dayKey]
}
```

### 6.3 Règles

1. **Pas deux fois la même créature d'affilée**, quel que soit le niveau. Exception : une seule créature possédée (jour 1) ; avec deux, elles alternent.
2. **Look favori** : probabilité de base de 25 %, soit environ un jour sur quatre en pratique (un peu moins avec la règle d'enchaînement). L'épingler ne retire rien aux autres.
3. **Rotation douce** : une créature vue dans les 6 derniers jours pèse 0,35. Les créatures fraîches (débloquées depuis 3 jours) pèsent 2,5 : on revoit vite ce qu'on vient d'obtenir.
4. **Rien ne se perd** : le tirage ne pioche que dans ce qui est possédé, et une créature possédée est tirable pour toujours.
5. **Stabilité** : le look du jour est écrit dans `history` à la première ouverture. Un déblocage en cours de journée ne le change pas.
6. **Action explicite** : sur la fiche d'une créature, « La mettre aujourd'hui » remplace le look du jour (uniquement aujourd'hui). La mise à jour est stockée comme un tirage.
7. **Jour de l'objectif atteint** : la forme Légendaire est le Souffle du jour (cérémonie).
8. **Humeur indépendante** : l'expression (content, calme, réconfort…) vient de l'état du jour, pas du tirage. Après un jour lourd, Souffle est en « réconfort », jamais triste ni en reproche.
9. **Fuseau et heure de bascule** : le look est lié au `dayKey`. Un changement de fuseau en cours de journée ne le modifie pas (voir §8).
10. **Aperçu des jours à venir** : l'aperçu des 7 prochains jours du prototype devient un « aperçu » (non garanti) calculé avec le pool actuel ; il peut changer après un déblocage. Il ne montre que des créatures possédées.
11. **Tests** : déterminisme (même entrées, même sortie), pas de répétition, plausibilité (un look favori entre 15 % et 30 % sur 1000 jours), et un pool d'un seul élément ne plante pas.

---

## 7. Quêtes (défis du jour et de la semaine)

### 7.1 Principes

- **Facultatives et douces.** Aucune quête n'est obligatoire, aucune n'est « ratée » : une quête non faite disparaît sans trace. Pas de série de quêtes.
- **Trois propositions** pour la quête du jour (elle en choisit une, ou aucune). Une envie qui n'arrive pas ne bloque donc rien.
- **Jamais de chiffre bas.** Aucune quête ne récompense une consommation réduite, ni ne pousse à moins noter. Elles récompensent des gestes : noter, faire le bilan, respirer, regarder une envie en face, rattraper un jour oublié.
- **Jours off.** Le seuil d'une quête hebdomadaire s'adapte : `min(n, jours non off de la semaine)`.
- **Récompense** : chaleur (+2 quotidienne, +6 hebdomadaire), parfois une tenue pour la première réussite d'une quête hebdomadaire donnée.
- **Format** : une quête = une condition du DSL + une plage (`day` ou `week`). Aucun code nouveau.

### 7.2 Dix exemples

Les textes sont des exemples de ton, à relire et à ajuster.

| # | Rythme | Titre et texte | Condition (plage) |
|---|---|---|---|
| 1 | Jour | **Un bilan en douceur.** « Ce soir, prends une minute pour dire « tout est noté ». Peu importe le chiffre. » | `evening_reviews_total 1` (jour) |
| 2 | Jour | **Trois minutes pour toi.** « Une séance de cohérence cardiaque, quand tu veux : 5 secondes qui entrent, 5 qui sortent. » | `breathing_sessions_total 1` (jour) |
| 3 | Jour | **Envie ? Souffle d'abord.** « Si une envie arrive, lance « J'ai envie » et respire une minute avant de décider. Ce que tu fais ensuite, c'est toi qui vois. » | `cravings_faced_total 1` (jour) |
| 4 | Jour | **Une soirée douce.** « Un bilan et une respiration avant de te coucher. » | `all[evening_reviews_total 1, breathing_sessions_total 1]` (jour) |
| 5 | Jour | **Carnet plus juste.** « Une cigarette oubliée hier ? Ajoute-la : ton carnet devient plus juste, et c'est tout ce qu'on cherche. » | `days_backfilled_total 1` (jour) |
| 6 | Semaine | **Une semaine de notes.** « Note ta journée 5 jours cette semaine. Les jours off ne comptent pas contre toi. » | `days_followed_total 5` (semaine) |
| 7 | Semaine | **Trois bilans.** « Trois soirs où tu fais le point, bons ou mauvais jours. » | `evening_reviews_total 3` (semaine) |
| 8 | Semaine | **Trois respirations.** « Trois séances de cohérence cardiaque dans la semaine, au moment qui t'arrange. » | `breathing_sessions_total 3` (semaine) |
| 9 | Semaine | **Trois envies regardées en face.** « Lance « J'ai envie » trois fois, tenue ou non. Le but : apprendre à les repérer, pas à les gagner. » | `cravings_faced_total 3` (semaine) |
| 10 | Semaine | **Semaine complète.** « Six jours notés et quatre bilans : ton carnet est à jour. » | `all[days_followed_total 6, evening_reviews_total 4]` (semaine) |

Vérifié : aucune des dix ne rapporte moins de cigarettes, aucune ne dépend du nombre noté.

### 7.3 Événements saisonniers (rattrapables)

Un événement est une créature dont la condition est un `event_window`. Il n'expire jamais.

**Exemple : « Mois sans tabac » (campagne nationale de novembre).** Le défi ne demande pas d'arrêter (sinon il exclurait les personnes en réduction) : il demande du suivi et de l'engagement. Il se fait dans la fenêtre, ou en rattrapage ensuite, sans date de fin.

```json
{
  "id": "nuage-novembre",
  "number": 41,
  "rarity": "epic",
  "type": "brume",
  "reveal": "silhouette",
  "event": { "id": "mois-sans-tabac", "label": "Mois sans tabac", "recurrence": "yearly" },
  "acquisition": {
    "mode": "milestone",
    "unlockWhen": {
      "type": "event_window",
      "from": "2026-11-01",
      "to": "2026-11-30",
      "challenge": { "type": "all", "of": [
        { "type": "days_followed_total", "n": 20 },
        { "type": "evening_reviews_total", "n": 10 }
      ] },
      "catchUp": { "type": "all", "of": [
        { "type": "days_followed_total", "n": 20 },
        { "type": "evening_reviews_total", "n": 10 }
      ] }
    }
  }
}
```

Règles :
- Dans la fenêtre : les 20 jours suivis et 10 bilans comptent entre le 1er et le 30 novembre.
- Après coup (ou si elle arrive en décembre) : même défi, compté à partir du 1er décembre (ou du premier jour d'utilisation), sans date de fin. La difficulté est la même, donc personne n'est avantagé ni lésé.
- La fiche indique « Obtenue pendant le Mois sans tabac » ou « Obtenue en rattrapage », sans différence de valeur ni de rareté.
- La silhouette est visible en dehors de l'événement, avec l'indice « Un défi de novembre, toujours possible ensuite ».
- Les événements annuels (`recurrence`) rouvrent une fenêtre l'année suivante ; ce qui est acquis reste.

---

## 8. Cas limites

| # | Cas | Règle retenue | Pourquoi |
|---|---|---|---|
| 1 | **Rechute totale après un arrêt** (elle fume 15 cigarettes un jour de la série « zéro »). | Rien n'est perdu : collection, œufs, évolutions, compteurs restent. Le cumul de jours à l'objectif (30) ne repart pas à zéro, il avance seulement les jours suivants sans cigarette. L'objectif est retardé, pas annulé. Les séries (suivi, pas abstinence) ne cassent pas. Souffle propose, sans insister : « Continuer l'arrêt » ou « Passer à une réduction ». | Zéro culpabilité : la rechute est la situation où un système punitif ferait le plus de dégâts. |
| 2 | **5 jours sans ouvrir l'app.** | Les 5 jours sont `empty` (neutres). La série en cours se termine (3 jours vides ou plus) mais la meilleure série reste acquise. Au retour : « Retrouvailles » (+10 chaleur, une fois tous les 14 jours), proposition de remplir ces jours ou de les marquer off (30 jours de fenêtre). Les remplir raccorde la série. L'œuf est resté tel quel. | Rien ne se perd, le retour est une bonne nouvelle. |
| 3 | **Changement de fuseau horaire** (voyage, changement d'heure). | Les `DayKey` passés sont figés dans les événements. Les jours à venir suivent l'heure locale et l'heure de fin de journée. Un jour « répété » fusionne dans le même registre (aucun double crédit) ; un jour « sauté » est `empty`. Le Souffle du jour déjà tiré ne change pas. | Un déplacement ne doit ni gagner ni coûter. |
| 4 | **Modification des données d'hier après un déblocage.** | Les crédits et déblocages sont monotones : ils ne reculent jamais. Un crédit « sous budget » ou « évitées » se lit au bilan et ne baisse pas ensuite. Corriger à la hausse (cigarettes oubliées) rapporte +1 chaleur « Carnet remis à jour ». Corriger à la baisse ne crée un nouveau crédit que si le bilan est reconfirmé. **Exploit résiduel accepté** : mentir puis corriger conserve un crédit « sous budget » pour ce jour. Gain borné (un jour), derrière un plancher de temps. | Un oubli honnête ne doit jamais coûter. Le gain de la triche est de quelques jours au pire. |
| 5 | **Passage d'un plan de réduction à un arrêt total.** | Le palier normalisé repart sur la nouvelle échelle mais on lit `ladderMax` (jamais de recul). Collection, compteurs et œufs restent. Si l'objectif de réduction a déjà été atteint, la créature Légendaire est acquise ; l'arrêt total atteint plus tard émet un nouvel événement `goal_reached` qui peut déclencher l'évolution de la créature de l'objectif. | Le changement d'ambition est un progrès, pas un recommencement. |
| 6 | **Réinitialisation du plan.** | Tous les compteurs de collection sont à vie et restent. Le palier normalisé ne rapporte pas deux fois (`ladderMax`). Le jeu continue par les œufs, jalons de comptage et évolutions. Un message le dit clairement, sans minimiser : « Ta collection est à toi, quoi qu'il arrive au plan. » | Éviter qu'un mauvais plan donne envie de tout effacer. |
| 7 | **Jour off.** | `status: off`. Aucun crédit, aucune pénalité. Transparent pour les séries (ni compté ni trou), le palier, les quêtes (seuil adapté) et les plafonds. Les données saisies ce jour-là sont conservées. Off redevenu suivi : crédit normal. Suivi devenu off : les crédits déjà accordés restent. | Les jours off sont une fonction de confort, pas un sujet. |
| 8 | **Import / export de sauvegarde.** | L'export contient l'état Nuagédex (registre, créatures, œufs, historique des looks, `installSalt`, `schemaVersion`) et le journal. L'import propose **Fusionner** (par défaut : union des créatures avec la date la plus ancienne, maximum des crédits et des niveaux, œuf le plus avancé, union des looks) ou **Remplacer**. Après import, l'évaluation est rejouée sur tout l'historique : le résultat est idempotent. Identifiants inconnus du catalogue (plus récent) : conservés cachés jusqu'à la mise à jour. Identifiants retirés du catalogue : conservés. | La collection suit la personne d'un appareil à l'autre et ne se casse jamais. |
| 9 | **Heure de fin de journée modifiée.** | S'applique au prochain jour logique ; les jours passés ne sont pas redécoupés. Le Souffle du jour du jour en cours reste. | Changer son réglage ne doit rien réécrire. |
| 10 | **Pause de palier.** | Les jours suivis comptent pour tous les compteurs (jours, bilans, envies, respirations, œufs). Seul le palier est retenu. Les 5 jalons liés au plan sont retardés ; les 19 autres ne bougent pas. Souffle : « On reste ici un moment, c'est un choix. » | Une pause ne vide jamais la boucle de jeu. |
| 11 | **Mise à jour du catalogue.** | Les nouvelles créatures sont évaluées sur l'historique : celles dont la condition est déjà remplie sont données à l'ouverture suivante, dans la file (au plus 3 cérémonies par session). Les seuils ne sont jamais relevés pour des créatures déjà possédées. | La confiance : une mise à jour n'enlève rien et ne triche pas. |
| 12 | **Plusieurs déblocages en même temps.** | Ordre : rareté croissante puis ordre du catalogue ; la plus rare en dernier. Cérémonies en file, 3 au plus par session, les autres marqués « Nouveau » dans la liste. | Ne pas gâcher un moment. |
| 13 | **Horloge de l'appareil modifiée.** | Les événements à `DayKey` futur sont ignorés. Le registre est idempotent par jour. | Voir §2.5. |

---

## 9. Modèle de données

Deux mondes séparés :
- **Catalogue** : statique, versionné, livré avec l'app (`catalog.json`). Décrit ce qui existe et comment l'obtenir. Ne contient aucune donnée de personne.
- **État de collection** : dynamique, par personne, dans IndexedDB. Décrit ce qu'elle possède. Ne contient aucune règle.

Le **journal** (cigarettes, jours, envies, respirations, bilans) reste dans le magasin du moteur de jours. Le Nuagédex en reçoit une projection (`GameEvent`).

### 9.1 Catalogue (statique, extensible)

```ts
export type DayKey = string;            // "YYYY-MM-DD", jour logique
export type CreatureId = string;        // slug stable, jamais réutilisé : "souffle", "pousse"
export type OutfitId = string;
export type Rarity = "common" | "rare" | "epic" | "legendary";
export type CreatureType =
  | "air" | "brume" | "vent" | "calin" | "pluie"
  | "plante" | "nuit" | "eclair" | "soleil" | "arc_en_ciel";

// Toutes les conditions de comptage sont des seuils « valeur >= n » ; il n'existe aucun comparateur ni négation.

export type UnlockCondition =
  | { type: "plan_step_reached"; n: number }                     // 1..10 (palier normalisé)
  | { type: "streak_followed_days"; n: number }
  | { type: "days_followed_total"; n: number }
  | { type: "cravings_resisted_total"; n: number }
  | { type: "cravings_faced_total"; n: number }                  // extension
  | { type: "evening_reviews_total"; n: number }
  | { type: "breathing_sessions_total"; n: number }
  | { type: "cigarettes_avoided_total"; n: number }
  | { type: "days_under_budget_total"; n: number }
  | { type: "days_backfilled_total"; n: number }                 // extension
  | { type: "goal_reached" }
  | { type: "event_window"; from: DayKey; to: DayKey;
      challenge: UnlockCondition; catchUp?: UnlockCondition }
  | { type: "collection_count"; n: number; rarity?: Rarity; creatureType?: CreatureType }
  | { type: "evolution_of"; creatureId: CreatureId; level: 2 | 3 }
  | { type: "all"; of: UnlockCondition[] }                       // extension
  | { type: "any"; of: UnlockCondition[] };                      // extension

export type Acquisition =
  | { mode: "starter" }                                          // donnée à l'installation
  | { mode: "egg"; tier: "speckled" | "iridescent"; eligibleWhen?: UnlockCondition }
  | { mode: "milestone"; unlockWhen: UnlockCondition };          // inclut event_window

export interface EvolutionStep {
  level: 2 | 3;
  name: string;                                                  // "Éclairon"
  when: UnlockCondition;
  scope?: "since_discovery" | "all_time";                        // défaut : since_discovery
  art?: ArtRef;                                                  // sinon dérivé du niveau 1
}

export interface Creature {
  id: CreatureId;
  number: number;                                                // numéro Nuagédex, stable
  name: string;
  type: CreatureType;
  rarity: Rarity;
  flavor: string;                                                // phrase de fiche, ton chaleureux
  hint: string;                                                  // indice affiché en silhouette
  reveal: "silhouette" | "progress" | "secret";
  acquisition: Acquisition;
  evolutions?: EvolutionStep[];                                  // 0 à 2 éléments (niveaux 2 et 3)
  art: ArtRef;                                                   // clé de forme + teinte (cf. mascot-renderer)
  event?: { id: string; label: string; recurrence?: "yearly" };
  notes?: { day3?: string; day10?: string; day30?: string };     // carnet de la créature
  since: string;                                                 // version du catalogue ("1.0.0")
}

export interface ArtRef { form: string; tint?: [string, string]; level?: 1 | 2 | 3 }

export interface Outfit {
  id: OutfitId;
  slot: "hat" | "face" | "neck";
  name: string;
  rarity: Rarity;
  acquisition: Acquisition;                                      // starter, egg (pool de tenues) ou milestone
}

export interface Quest {
  id: string;
  cadence: "day" | "week";
  title: string;
  text: string;
  when: UnlockCondition;                                         // compté sur la plage du jour ou de la semaine
  reward: { heat: number; outfitId?: OutfitId };
}

export interface Catalog {
  version: string;                                               // "1.0.0"
  creatures: Creature[];
  outfits: Outfit[];
  quests: Quest[];
}
```

Le validateur de catalogue (outil de build, non UI) refuse : identifiant dupliqué, numéro dupliqué, cycle de dépendance (`collection_count`, `evolution_of`), `plan_step_reached.n` hors 1 à 10, `evolution_of.level` hors 2 à 3, `event_window` sans `challenge`, profondeur `all/any` supérieure à 3, créature d'œuf de rareté Épique ou Légendaire.

### 9.2 Événements du jeu (entrée du moteur)

```ts
export type GameEvent =
  | { type: "day"; dayKey: DayKey; status: "followed" | "off" | "empty";
      cigarettes: number | null; budget: number | null; baseline: number;
      reviewed: boolean; backfilledAt?: DayKey;      // jour de saisie si rempli après coup
      ladder: number;                                // 0..10, palier normalisé ce jour-là
      rev: number }                                  // révision : la dernière par dayKey gagne
  | { type: "craving"; id: string; dayKey: DayKey; activeSec: number; outcome: "resisted" | "smoked" }
  | { type: "breathing"; id: string; dayKey: DayKey; activeSec: number }
  | { type: "goal"; dayKey: DayKey; goalId: string }       // objectif atteint (réduction ou arrêt)
  | { type: "plan"; dayKey: DayKey; kind: "paused" | "resumed" | "profile_changed" | "reset" };
```

Une couche d'adaptation (`journalToGameEvents`) produit ces événements depuis le magasin du moteur de jours. Elle applique le jour logique et les plafonds de saisie (une envie compte si `activeSec >= 60`, une séance si `activeSec >= 180`).

### 9.3 État de collection (IndexedDB)

```ts
export interface DayCredit {
  followed: boolean;
  off: boolean;
  reviewed: boolean;
  underBudget: boolean;
  avoided: number;                 // 0..40, haute-eau
  cravingsFaced: number;           // 0..5, haute-eau
  cravingsResisted: number;        // 0..5, haute-eau
  breathing: number;               // 0..3, haute-eau
  backfilled: boolean;
  corrected: boolean;
  heat: number;                    // chaleur déjà créditée pour ce jour (0..8)
}

export interface OwnedCreature {
  id: CreatureId;
  unlockedOn: DayKey;
  via: "starter" | "egg" | "milestone" | "event" | "collection";
  eggId?: string;
  level: 1 | 2 | 3;
  levelOn: { 2?: DayKey; 3?: DayKey };
  revealedAt?: number;             // ms ; absent = « Nouveau », à ouvrir
  evolutionSeen: { 2?: boolean; 3?: boolean };
  companionDays: number;           // jours comme Souffle du jour
  souvenir?: string;               // phrase positive figée à la découverte
}

export interface OwnedOutfit { id: OutfitId; unlockedOn: DayKey; via: string }

export interface Egg {
  id: string;                      // "egg-0007"
  index: number;
  tier: "tutorial" | "speckled" | "iridescent";
  cost: number;                    // 12, 40 ou 80
  heat: number;                    // 0..cost
  creatureId: CreatureId | null;   // décidé au choix ; null = œuf de tenue
  outfitId?: OutfitId;
  startedOn: DayKey;
  status: "incubating" | "ready" | "hatched";
  hatchedOn?: DayKey;
}

export interface EggOffer { type: CreatureType; tier: "speckled" | "iridescent"; creatureId: CreatureId | null }

export interface SouffleLook {
  form: { creatureId: CreatureId; level: 1 | 2 | 3 };
  hat: OutfitId | "none"; face: OutfitId | "none"; neck: OutfitId | "none";
}

export interface CollectionState {
  schemaVersion: 1;
  installSalt: string;
  catalogVersionSeen: string;
  firstDay: DayKey;
  prefs: { cutoffMinutes: number };                   // heure de fin de journée
  days: Record<DayKey, DayCredit>;                    // registre monotone
  ladderMax: number;                                  // 0..10, haute-eau
  goalDays: DayKey[];                                 // événements d'objectif
  creatures: Record<CreatureId, OwnedCreature>;
  outfits: Record<OutfitId, OwnedOutfit>;
  egg: Egg | null;
  eggOffers: EggOffer[] | null;                       // proposition en cours (3 types)
  eggsHatched: number;
  typeNotOfferedStreak: Partial<Record<CreatureType, number>>;
  pendingReveals: CreatureId[];                       // file des cérémonies à jouer
  looks: Record<DayKey, SouffleLook>;                 // historique des 60 derniers jours
  favoriteLook?: SouffleLook;
  quests: { dayId?: string; dayKey?: DayKey; weekId?: string; weekStart?: DayKey;
            doneDay: boolean; doneWeek: boolean };
  welcome: { lastGrantedOn?: DayKey };
  correctionsThisWeek: { weekStart: DayKey; count: number };
  lastEvaluatedAt: number;                            // ms
}
```

Le registre `days` est la mémoire du Nuagédex : il survit même si le journal est purgé, et fait des compteurs une somme (`sum(days[k].reviewed)`, etc.). Toutes les mises à jour sont des `max` / `OR`.

### 9.4 Résultats d'évaluation et fonction pure

```ts
export type HeatReason = "followed" | "review" | "craving" | "breathing" | "correction"
  | "onboarding" | "quest_day" | "quest_week" | "welcome";

export type UnlockResult =
  | { kind: "credits"; dayKey: DayKey; credit: DayCredit }                    // fusion monotone
  | { kind: "ladder"; ladderMax: number }
  | { kind: "goal"; dayKey: DayKey }
  | { kind: "heat"; eggId: string; amount: number; reasons: HeatReason[]; dayKey: DayKey }
  | { kind: "egg_offers"; offers: EggOffer[] }                               // choix de type à faire
  | { kind: "egg_started"; egg: Egg }
  | { kind: "egg_ready"; eggId: string }
  | { kind: "creature_unlocked"; creatureId: CreatureId; via: OwnedCreature["via"];
      unlockedOn: DayKey; eggId?: string; souvenir: string }
  | { kind: "outfit_unlocked"; outfitId: OutfitId; unlockedOn: DayKey; via: string }
  | { kind: "evolved"; creatureId: CreatureId; level: 2 | 3; on: DayKey }
  | { kind: "quest_done"; questId: string; heat: number; outfitId?: OutfitId }
  | { kind: "progress"; targetId: string; ratio: number;                     // pour les barres de l'interface
      leaves: Array<{ type: UnlockCondition["type"]; current: number; target: number }> };

export type Evaluate = (
  state: CollectionState,
  events: readonly GameEvent[],
  now: Date,
) => UnlockResult[];

/** Fabrique l'évaluateur lié à un catalogue. Pur : aucune horloge, aucun accès disque, aucune interface. */
export function createEvaluator(catalog: Catalog): Evaluate;

/** Réducteur pur : applique des résultats à l'état. Idempotent. */
export function applyResults(state: CollectionState, results: readonly UnlockResult[]): CollectionState;
```

- **`events`** est l'historique complet projeté depuis le journal (le plus récent par `dayKey` pour `day`). Rejouer l'historique entier donne le même état ; c'est ce qui rend importation, correction et mise à jour du catalogue sûres.
- **`now`** sert uniquement à calculer le jour logique courant avec `state.prefs.cutoffMinutes`.
- Le catalogue n'est pas un argument de la fonction : il est capturé par `createEvaluator(catalog)`, ce qui garde la signature à trois arguments demandée et la fonction testable.

**Déroulé d'une évaluation (déterministe) :**

1. Projeter les événements en crédits par jour (fusion monotone avec `state.days`), ignorer les `dayKey` futurs.
2. Calculer chaleur du jour (plafond 8) et bonus (premier jour, retrouvailles, quêtes), puis remplir l'œuf actif.
3. Si l'œuf est plein : `egg_ready`. S'il n'y a pas d'œuf : proposer trois types (`egg_offers`).
4. Évaluer les créatures de jalon, en tours jusqu'à stabilité (3 au plus).
5. Évaluer les évolutions avec la plage `since_discovery`.
6. Évaluer les quêtes du jour et de la semaine.
7. Produire les `progress` des éléments non débloqués (barres).
8. Trier les résultats : rareté croissante puis ordre du catalogue.

**Propriétés testées (tests de propriété et exemples) :**
- Monotonie : `applyResults` ne retire jamais un crédit, un déblocage ni un niveau.
- Idempotence : `evaluate(applyResults(s, evaluate(s, e, n)), e, n)` ne renvoie aucun nouveau déblocage.
- Invariance à l'ordre des événements d'un même jour.
- Rejouabilité : évaluer l'historique d'un coup donne le même état qu'événement par événement.
- Correction honnête : ajouter une cigarette à un jour passé ne fait reculer aucun déblocage.
- Séries : `S S E E S` = 3, `S E E E S` = 1 et 1, `S off off S` = 2.
- Fenêtres d'événement : défi dans la fenêtre, rattrapage après, pas de double déblocage.
- Anti-spam : 6 envies le même jour comptent 5, 4 respirations comptent 3.
- Catalogue : refus d'un cycle, d'un Épique dans un œuf, d'un `n` invalide.
- Simulation de référence (§4.4) rejouée en test avec une graine fixe et des bornes (par exemple 6 à 8 créatures à J7, 26 à 30 à J84).

### 9.5 Structure de stockage

Magasins IndexedDB (Dexie) : `collection` (un document `CollectionState`), `catalogCache` (copie locale du catalogue, versionnée), `metrics` (compteurs locaux, voir §11). Le catalogue est servi par le service worker avec précache ; aucune requête réseau n'est nécessaire.

---

## 10. Écrans du Nuagédex

Tous les écrans respectent la direction artistique « Ciel & Menthe » (formes épaisses, boutons en relief, aucun rouge), le mode sombre, la préférence « réduire les animations », et une alternative textuelle pour chaque créature. Rien n'est décrit en couleur seule : le type et la rareté portent aussi un libellé.

### 10.1 États d'une créature

| État | Définition | Ce qu'on voit |
|---|---|---|
| **Verrouillée** | Non possédée, révélation `secret`, ou `progress` sous 40 %. | Case « #014 ??? », sans silhouette. |
| **Aperçue** | Non possédée, silhouette autorisée. | Silhouette teintée par le type, type, rareté, indice, barre de progression ou « Dans un œuf ». |
| **Découverte** | Possédée. | Portrait, nom, fiche, date et manière d'arrivée, souvenir. |
| **Évoluée** | Possédée avec niveau 2 ou 3. | Portrait du niveau le plus haut, étoiles ✦ ✦✦, frise d'évolution. |

Marqueurs : « Nouveau » (jusqu'à l'ouverture), « Prête à évoluer » (cérémonie en attente).

### 10.2 Liste (le Nuagédex)

- **En-tête** : « Nuagédex · 14 découvertes », suivi de « + 3 cachées » (jamais un pourcentage rouge ni un « il manque »).
- **Bandeau « Bientôt »** : les trois créatures les plus proches (par `progress`), avec barre et indice. C'est le moteur du désir.
- **Accès au Nid** : carte de l'œuf actif avec chaleur (ex. « Tiède · 22 sur 40 ») ou « Choisir un œuf ».
- **Grille** : cartes numérotées. Contenu par carte : numéro, portrait ou silhouette, nom (ou ???), type, rareté, marqueurs. Tri par numéro (défaut), par proximité, par type, par rareté. Filtres par état.
- **État vide du jour 1** : Souffle, un œuf à choisir, deux silhouettes « Bientôt », pas de grille vide intimidante.
- **Aucune** culpabilité : pas de compteur « manquantes », pas de rouge, pas de classement.

### 10.3 Fiche d'une créature

Contenu (selon l'état) :

| Zone | Verrouillée | Aperçue | Découverte | Évoluée |
|---|---|---|---|---|
| Portrait | Aucun | Silhouette | Portrait niveau 1 | Sélecteur de niveau (1, 2, 3), portrait choisi |
| Identité | « #014 ??? » | Numéro, type, rareté | Nom, numéro, type, rareté | Idem, nom du niveau |
| Phrase de présentation | Aucune | Indice (« Une série de 7 jours suivis ») | Phrase de présentation | Idem |
| Progression | Aucune | Barre et libellé (« 5 sur 7 jours »), « Pas de date limite » | Aucune | Barre vers le niveau suivant (« encore 6 jours suivis avec elle ») |
| Arrivée | Aucune | Aucune | « Éclose le 12 nov. » ou « Jalon atteint le 3 déc. », souvenir | Idem plus date des évolutions |
| Carnet | Aucun | Aucun | Lignes à 3, 10, 30 jours comme Souffle du jour | Idem |
| Actions | Aucune | Aucune | « La mettre aujourd'hui », « Épingler mon look favori », « Voir ses tenues » | Idem |

Règles : le texte d'indice ne culpabilise jamais (« Encore 4 jours suivis. Tu peux y aller à ton rythme »). Une file d'ouverture (« Nouveau ») conduit à l'animation de découverte.

### 10.4 Animation de découverte, d'éclosion et d'évolution

**Découverte (œuf).**
1. L'œuf vibre doucement ; elle le touche (ou maintient) 3 fois pour le fissurer. Bouton « Passer » toujours présent.
2. Flash doux, coquille qui s'ouvre, créature qui rebondit (ressort 180 / 14 du prototype).
3. Carte : nom, type, rareté, phrase de présentation, « Comment elle est arrivée ».
4. Actions : « Dire bonjour » (retour à la fiche), « La mettre aujourd'hui ».

Durée courte pour un Commun (3 s), plus soignée pour un Rare (4 s, éclats), Épique (5 s, le ciel change de couleur), Légendaire (7 s, arc-en-ciel plein écran, confettis, vibration si disponible). Sons optionnels, désactivés par défaut. Variante « réduire les animations » : fondu et image fixe.

**Découverte de jalon.** Même séquence, avec une coquille aux couleurs du type et le texte « Un œuf spécial est apparu : tu as tenu 15 envies ».

**Écran d'évolution.** Avant et après côte à côte, nom des deux niveaux, raison concrète (« Parce que tu as continué à noter, 20 jours avec elle »), phrase positive, bouton « Continuer ». Ne s'ouvre jamais pendant une envie, une respiration ou un bilan. Une évolution à la fois, au plus 3 de suite par session.

### 10.5 Le Nid (œuf)

- **Choix d'un nouvel œuf** : trois œufs aux couleurs de types, « Laisser Souffle choisir ».
- **Œuf en couvaison** : jauge de chaleur (« Tiède · 22 sur 40 »), liste des gestes qui le chauffent aujourd'hui, silhouette à 50 %, nom partiel à 85 %.
- **Œuf prêt** : « Il bouge ! » et bouton « Le toucher ». Il attend aussi longtemps que nécessaire.
- **Nid au repos** (tout est possédé) : « Le nid se repose. De nouvelles créatures arrivent bientôt. » Aucune chaleur ne s'accumule dans le vide.

### 10.6 Page « Collection complète »

- **Quand** : toutes les créatures du catalogue courant sont possédées. Deux niveaux : ★ « Toutes les créatures » et ★★ « Toutes évoluées au maximum ».
- **Contenu** : célébration (une fois), tampon daté et permanent (« Complète le 12 nov. 2027, catalogue 1.0 »), **frise des souvenirs** (chaque créature avec sa date et la manière dont elle est arrivée), statistiques douces (jours avec le Nuagédex, créature la plus tirée), message final.
- **Si le catalogue grandit** : le tampon reste (c'est l'historique) ; une bannière indique « 3 nouvelles créatures à découvrir » et le Nid reprend. Rien n'est retiré, on n'a pas « perdu » la complétion.
- **Accès avant la complétion** : la même page existe comme « Mon histoire en créatures » (frise des découvertes déjà faites), accessible à tout moment.

---

## 11. Métriques locales, tests de réglage et risques

### 11.1 Métriques (stockées en local, aucune collecte)

Magasin `metrics` : compteurs agrégés par jour, sans contenu sensible. Un écran « Diagnostic » masqué permet de les exporter en JSON pour les envoyer au fondateur, par un geste volontaire. Aujourd'hui l'app n'a qu'une utilisatrice : les métriques servent surtout à vérifier le réglage, avec un journal d'observations qualitatives en plus.

| Métrique | Définition | Cible indicative | Ce qu'elle valide |
|---|---|---|---|
| Retour à J+1 / J+7 | Au moins une ouverture le jour 2 / le jour 8 après l'installation | J+1 ≥ 70 %, J+7 ≥ 50 % | Le crochet de la semaine 1. |
| Premier œuf avant 24 h | Éclosion du premier œuf le jour 1 | ≥ 90 % | L'onboarding. |
| Jours avec au moins un geste | Jours actifs sur jours depuis l'installation | ≥ 70 % sur 30 jours | La régularité. |
| Taux de bilan du soir | Bilans validés sur jours suivis | ≥ 60 % | L'engagement honnête. |
| Bilan les mauvais jours | Bilans validés les jours au-dessus du budget, divisés par ceux des jours dans le budget | ≥ 0,8 | **La métrique clé** : si elle chute, la peur du chiffre revient. |
| Retour après un écart | Ouverture dans les 2 jours suivant un jour au-dessus du budget | ≥ 85 % | Le zéro culpabilité fonctionne. |
| Retour après absence | Reprise dans les 7 jours suivant 3 jours vides | ≥ 50 % | Les retrouvailles. |
| Temps médian entre découvertes | Jours entre deux découvertes | 4 à 8 jours entre J7 et J84 | La cadence. |
| Œufs prêts non ouverts | Œufs prêts depuis plus de 3 jours | < 15 % | Le désir de l'éclosion. |
| Ouvertures spontanées du Nuagédex | Ouvertures par semaine hors cérémonie | ≥ 3 | Le désir de collection. |
| Part de quêtes réussies | Quêtes terminées sur proposées | 25 à 50 % | Quêtes ni trop faciles ni lourdes. |
| Corrections de jours passés | Jours corrigés à la hausse par semaine | Suivre sans cible | L'honnêteté, et détecter un farm. |
| Écart par rapport à la cadence | Créatures possédées à J7, J30, J84 contre §4.2 | ±2 | Le réglage. |

Seuil d'alerte : si le bilan les mauvais jours passe sous 0,6, ou si le retour après un écart passe sous 70 %, revoir les textes et les récompenses de bilan avant tout autre réglage.

### 11.2 Cinq risques de conception et contre-mesures

| # | Risque | Contre-mesure |
|---|---|---|
| 1 | **Gonfler les compteurs** (spam de « J'ai envie » et de respiration, horloge, rattrapage massif), ce qui donne des créatures sans effort. | Durées minimales, plafonds par jour, registre idempotent, chaleur réduite de moitié au-delà de 7 jours de rattrapage, `DayKey` futurs ignorés (§2.5). Le gain réel d'une triche est de quelques jours et la boucle ne l'en rend pas plus gratifiante. |
| 2 | **La collection devient une source de pression** (« il m'en manque », « je dois ouvrir tous les jours »), surtout chez les complétionnistes. | Pas de pourcentage ni de « manquantes », « + N cachées » pour garder du mystère, œufs qui n'expirent pas, aucune quête « ratée », retrouvailles au retour, pas de classement. À mesurer : retour après absence et ouvertures spontanées. |
| 3 | **Mauvais rythme** : collection vide trop tôt (arrêt total compressé, catalogue petit) ou trop lente (creux semaines 3 et 4). | Grille de jalons chiffrée (§4), plancher anti-compression du palier, jalons de comptage indépendants du plan, évolutions pour remplir les creux, catalogue extensible. Comparer la cadence mesurée à §4.2. |
| 4 | **Fin de partie** : l'objectif atteint, plus aucune raison de revenir, au moment où la rechute est la plus probable. | Évolution de maintien du Légendaire (M24 à objectif + 90 jours), jalons longs (100 et 180 jours suivis, 36 créatures), œufs et évolutions qui continuent, événements annuels. Le ton passe de « parcours » à « compagnon ». |
| 5 | **Coût de production et dette de catalogue** : 42 créatures et 2 niveaux, soit plusieurs dizaines d'illustrations ; des seuils changés après coup casseraient la confiance. | Système de formes et teintes réutilisables (prototype), niveaux dérivés par transformation, catalogue en données, `since` par version. Règle : on ne relève jamais un seuil pour une créature déjà possédée. |

---

## 12. Décisions à trancher par le fondateur

1. **Définition de l'objectif final.** Réduction : palier final et 7 jours cumulés à l'objectif. Arrêt total : 30 jours sans cigarette notée cumulés, avec au moins 40 jours suivis. Ces durées sont-elles les bonnes, et accepte-t-on que l'objectif soit jugé sur des données auto-déclarées (compensé par le plancher de temps) ?
2. **Œuf avec choix du type, et suppression des gemmes et des boucliers.** Le choix du type donne de l'agence sans monnaie mais ajoute un écran. Alternative : tirage pur. Et la planche de refonte promet encore des gemmes et des boucliers : les retire-t-on de tout le produit ?
3. **Taille et cadence du catalogue.** 42 créatures, 7 créatures la première semaine et 70 % de la collection à l'objectif. Acceptez-vous ce rythme rapide au départ (pour l'habitude) et le budget d'illustrations (42 espèces, 2 niveaux pour environ la moitié) ?

Points secondaires : le défi « Mois sans tabac » est ouvert à toute personne qui suit son carnet (pas besoin d'arrêter) ; le ton des quêtes de l'exemple ; l'écran « Diagnostic » masqué pour les métriques.

