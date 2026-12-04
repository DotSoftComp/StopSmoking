# Nuagédex : catalogue de départ

Ce document décrit le catalogue de départ, issu de `docs/nuagedex/catalog.json` (48 créatures, 47 tenues), qui n'est plus qu'une source historique. **La source de vérité technique est désormais `src/data/catalog.json` (version 1.2.0 : 70 créatures, 55 tenues, 16 types), validée par `npm run validate:catalog`.**

**48 créatures** (dont les 10 du prototype), **47 tenues**, 12 lignées en 3 niveaux, 2 en 2 niveaux, 8 créatures sans évolution (dont 4 d'événement).

Répartition des raretés : Commun 19 (40 %), Rare 14 (29 %), Épique 10 (21 %), Légendaire 5 (10 %).

## Lire ce catalogue

- Tout est un nuage : même corps arrondi, mêmes grands yeux brillants, mêmes joues. La variété vient des appendices, des couleurs et des textures météo (givre, rosée, lueur de couchant, poussière d'étoiles).
- Rien ne parle de tabac, de feu qui brûle, de maladie ou d'alcool. Les phrases de caractère parlent de la créature.
- Les conditions utilisent uniquement le vocabulaire convenu (voir `meta.conditions` dans le JSON). « + » veut dire que toutes les conditions sont requises, « ou » qu'une seule suffit.
- `evolution_of` : la créature citée est celle dont on évolue (son `evolvesFrom`) et le niveau est le `stage` de la créature obtenue. Les évolutions demandent aussi une condition de progression pour que la courbe de découverte reste prévisible, quelle que soit la vitesse de montée en niveau du compagnon.
- Événements : la fenêtre revient chaque année (dates MM-JJ, la fenêtre du Nouvel An enjambe le 1er janvier). Le défi ne compte que dans la fenêtre. Le rattrapage est un défi équivalent mais un peu plus long, valable toute l'année.

## Types

| Type | Couleur |
|---|---|
| Air | `#8EC5F0` |
| Brume | `#B8B2DA` |
| Vent | `#7FD1E8` |
| Câlin | `#E8B79A` |
| Pluie | `#4DA3FF` |
| Plante | `#4CC38A` |
| Nuit | `#8E7CFF` |
| Éclair | `#FFC53D` |
| Soleil | `#FF9F43` |
| Arc-en-ciel | `#FF8FA6` |
| Givre | `#7FCBEA` |
| Étoile | `#C58BFF` |
| Océan | `#3FB8C9` |
| Crépuscule | `#F59E8B` |

## Les créatures par famille

### Cumulus (Air)

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 001 | **Souffle** | 1 | Air | Commun | Atteindre le palier 1 du plan |
| 011 | **Cumulet** | 2 | Air | Rare | Faire évoluer Souffle (niveau 2) + 33 jours suivis au total |
| 012 | **Cumulon** | 3 | Air | Légendaire | Faire évoluer Cumulet (niveau 3) + 40 créatures dans le Nuagédex |

Évolution visuelle : Souffle gagne des bosses de cumulus et un dessous bleuté (Cumulet), puis une couronne de trois lobes avec un halo doré, bras ouverts en V : le grand abri tranquille (Cumulon).

### Brume

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 002 | **Minouage** | 1 | Brume | Commun | 1 séance de respiration |
| 018 | **Matouage** | 2 | Brume | Commun | Faire évoluer Minouage (niveau 2) + 30 séances de respiration |
| 019 | **Sphinuage** | 3 | Brume | Épique | Faire évoluer Matouage (niveau 3) + 85 jours suivis au total |

Évolution visuelle : Oreilles de chaton et moustaches (Minouage), puis joues touffues et queue en panache (Matouage), puis posture couchée avec collerette de brume et croissant clair sur le front (Sphinuage).

### Vent

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 003 | **Lapinuage** | 1 | Vent | Commun | 3 envies résistées |
| 020 | **Lièvrage** | 2 | Vent | Commun | Faire évoluer Lapinuage (niveau 2) + 70 envies résistées |
| 021 | **Alizélan** | 3 | Vent | Épique | Faire évoluer Lièvrage (niveau 3) + 21 jours suivis d'affilée |

Évolution visuelle : Longues oreilles roses (Lapinuage), puis oreilles repliées, pattes arrière et traînées de vent (Lièvrage), puis oreilles terminées en rubans et écharpe de vent (Alizélan).

### Câlin

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 004 | **Nounouage** | 2 | Câlin | Rare | Faire évoluer Pelotou (niveau 2) + 65 envies résistées |
| 022 | **Pelotou** | 1 | Câlin | Commun | Atteindre le palier 2 du plan |
| 023 | **Édredon** | 3 | Câlin | Épique | Faire évoluer Nounouage (niveau 3) + 150 envies résistées |

Évolution visuelle : Bras croisés sur le ventre, petites oreilles (Pelotou), puis grandes oreilles rondes et museau (Nounouage), puis un édredon matelassé rose sur les épaules (Édredon).

### Pluie

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 005 | **Gouttelette** | 2 | Pluie | Rare | Faire évoluer Rosée (niveau 2) + 35 jours sous le budget |
| 024 | **Rosée** | 1 | Pluie | Commun | 12 séances de respiration |
| 025 | **Ondée** | 3 | Pluie | Épique | Faire évoluer Gouttelette (niveau 3) + 80 jours sous le budget |

Évolution visuelle : Trois perles de rosée sur la tête (Rosée), puis une seule grosse goutte brillante (Gouttelette), puis un trio de gouttes en éventail et des gouttes qui tombent sous les bras (Ondée).

### Plante

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 006 | **Pousse** | 2 | Plante | Rare | Faire évoluer Graine (niveau 2) + 35 jours suivis au total |
| 026 | **Graine** | 1 | Plante | Commun | 4 bilans du soir |
| 027 | **Canopée** | 3 | Plante | Épique | Faire évoluer Pousse (niveau 3) + 1300 cigarettes évitées |

Évolution visuelle : Une graine ailée sur la tête (Graine), puis deux feuilles sur une tige (Pousse), puis une couronne de cinq feuilles avec fleurs et liane (Canopée).

### Nuit

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 007 | **Étoilou** | 2 | Nuit | Rare | Faire évoluer Lunule (niveau 2) + 30 bilans du soir |
| 016 | **Lunule** | 1 | Nuit | Commun | 8 bilans du soir |
| 017 | **Constellou** | 3 | Étoile | Légendaire | 60 jours suivis d'affilée ou 100 bilans du soir |

Évolution visuelle : Un petit croissant de lune sur la tête (Lunule), puis quatre étoiles qui flottent autour (Étoilou), puis un arc de sept étoiles reliées en constellation avec queue de comète (Constellou).

### Étincelle (Éclair)

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 008 | **Étincelle** | 1 | Éclair | Rare | Atteindre le palier 4 du plan |
| 014 | **Éclairon** | 2 | Éclair | Épique | Faire évoluer Étincelle (niveau 2) + 85 jours suivis au total |
| 015 | **Foudroyant** | 3 | Éclair | Légendaire | 30 jours suivis d'affilée ou 250 envies résistées |

Évolution visuelle : Une queue en zigzag (Étincelle), puis un éclair doré sur le front (Éclairon), puis une aura ronde et des étoiles flottantes (Foudroyant).

### Aube (Soleil)

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 009 | **Solaris** | 2 | Soleil | Épique | Faire évoluer Rayonnet (niveau 2) + 60 jours suivis au total |
| 010 | **Aurore** | 3 | Arc-en-ciel | Légendaire | Faire évoluer Solaris (niveau 3) + atteindre son objectif |
| 013 | **Rayonnet** | 1 | Soleil | Commun | 3 jours suivis au total |

Évolution visuelle : Trois petits rayons au sommet (Rayonnet), puis une demi-couronne de rayons dorés derrière le corps (Solaris), puis ailes et triple arc-en-ciel avec halo (Aurore).

### Givre

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 028 | **Givrelet** | 1 | Givre | Commun | 16 jours sous le budget |
| 029 | **Frimas** | 2 | Givre | Commun | Faire évoluer Givrelet (niveau 2) + 40 jours sous le budget |
| 030 | **Banquise** | 3 | Givre | Épique | Faire évoluer Frimas (niveau 3) + 90 jours suivis au total |

Évolution visuelle : Deux petits cristaux et des franges de givre (Givrelet), puis un bonnet d'aiguilles de glace (Frimas), puis un socle de glace avec trois pics de cristal (Banquise).

### Mer de nuages (Océan)

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 031 | **Écumette** | 1 | Océan | Commun | 28 séances de respiration |
| 032 | **Embrun** | 2 | Océan | Rare | Faire évoluer Écumette (niveau 2) + 70 séances de respiration |
| 033 | **Baleinuage** | 3 | Océan | Légendaire | 120 séances de respiration ou 2000 cigarettes évitées |

Évolution visuelle : Une crête de trois bulles d'écume (Écumette), puis nageoire dorsale, queue en croissant et nageoires en gouttes (Embrun), puis silhouette de baleine allongée avec jet d'eau (Baleinuage).

### Couchant

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 034 | **Soirette** | 1 | Crépuscule | Commun | 15 bilans du soir |
| 035 | **Vespérine** | 2 | Crépuscule | Commun | Faire évoluer Soirette (niveau 2) + 58 bilans du soir |
| 036 | **Crépuscule** | 3 | Crépuscule | Rare | Faire évoluer Vespérine (niveau 3) + 70 bilans du soir |

Évolution visuelle : Dégradé pêche et étoile du soir (Soirette), puis écharpe de lueur rose (Vespérine), puis voile de nuit violet étoilé et croissant de lune (Crépuscule).

### Bulle (respiration)

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 037 | **Bullette** | 1 | Air | Commun | 20 séances de respiration |
| 038 | **Irisée** | 2 | Air | Rare | Faire évoluer Bullette (niveau 2) + 80 séances de respiration |

Évolution visuelle : une petite bulle au-dessus de la tête (Bullette), puis une grande bulle iridescente autour de tout le corps avec trois bulles satellites (Irisée).

### Plume

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|---|
| 039 | **Plumet** | 1 | Vent | Commun | 30 jours suivis au total |
| 040 | **Envol** | 2 | Vent | Rare | Faire évoluer Plumet (niveau 2) + 1300 cigarettes évitées |

Évolution visuelle : trois plumes en aigrette et de mini-ailes (Plumet), puis de grandes ailes déployées avec queue en éventail (Envol).

### Créatures sans évolution

| N° | Nom | Type | Rareté | Comment l'obtenir |
|---|---|---|---|---|
| 041 | **Moutonnet** | Câlin | Commun | 20 envies résistées |
| 042 | **Rainette** | Pluie | Commun | 45 envies résistées |
| 043 | **Tortinette** | Océan | Rare | 60 jours suivis au total |
| 044 | **Papillune** | Nuit | Rare | 70 bilans du soir |
| 045 | **Automnette** | Brume | Épique | Événement : 14 jours suivis au total entre le 1er novembre et le 30 novembre. Rattrapage toute l'année : 28 jours suivis d'affilée |
| 046 | **Cotillon** | Étoile | Rare | Événement : 5 bilans du soir entre le 26 décembre et le 8 janvier. Rattrapage toute l'année : 110 bilans du soir |
| 047 | **Primevère** | Plante | Rare | Événement : 10 envies résistées entre le 20 mars et le 20 mai. Rattrapage toute l'année : 200 envies résistées |
| 048 | **Sorbet** | Soleil | Épique | Événement : 10 séances de respiration entre le 21 juin et le 31 août. Rattrapage toute l'année : 100 séances de respiration |

Les quatre dernières (Automnette, Cotillon, Primevère, Sorbet) sont les créatures d'événement : Mois sans tabac (novembre, campagne nationale française), Nouvel An, Printemps, Été.

## Les tenues

### Tête (hat)

| Id | Nom | Rareté | Comment l'obtenir |
|---|---|---|---|
| cap | Casquette | Commun | Atteindre le palier 1 du plan |
| beanie | Bonnet | Commun | 7 jours suivis au total |
| party | Chapeau de fête | Commun | 3 bilans du soir |
| beret | Béret | Commun | 25 séances de respiration |
| raincap | Chapeau de pluie | Commun | 35 envies résistées |
| nightcap | Bonnet de nuit | Commun | 30 bilans du soir |
| flower | Fleur | Rare | 14 jours sous le budget |
| headband | Bandeau sport | Rare | Atteindre le palier 4 du plan |
| headphones | Casque audio | Rare | 45 séances de respiration |
| captain | Casquette de capitaine | Rare | 70 jours suivis au total |
| explorer | Chapeau d'explorateur | Rare | Atteindre le palier 5 du plan |
| wizard | Chapeau de magicien | Épique | 170 envies résistées |
| laurel | Couronne de laurier | Épique | 40 jours suivis d'affilée |
| halo | Halo d'étoiles | Épique | 25 créatures dans le Nuagédex |
| crown | Couronne | Légendaire | Atteindre son objectif |
| tophat | Haut-de-forme étoilé | Rare | Événement : 5 jours suivis au total entre le 26 décembre et le 8 janvier. Rattrapage toute l'année : 60 jours suivis au total |
| flowercrown | Couronne de fleurs | Rare | Événement : 7 jours suivis au total entre le 20 mars et le 20 mai. Rattrapage toute l'année : 80 jours suivis au total |
| straw | Chapeau de paille | Rare | Événement : 7 jours suivis au total entre le 21 juin et le 31 août. Rattrapage toute l'année : 85 jours suivis au total |

### Visage (face)

| Id | Nom | Rareté | Comment l'obtenir |
|---|---|---|---|
| round | Lunettes rondes | Commun | 1 bilan du soir |
| freckles | Taches de rousseur | Commun | 9 envies résistées |
| sleepmask | Masque de sommeil | Commun | 17 bilans du soir |
| sunglasses | Lunettes de soleil | Rare | 30 jours suivis au total |
| starglasses | Lunettes étoilées | Rare | 70 séances de respiration |
| monocle | Monocle | Rare | 55 jours sous le budget |
| snowgoggles | Lunettes de neige | Rare | Atteindre le palier 6 du plan |
| divemask | Masque de plongée | Épique | 1190 cigarettes évitées |

### Cou et dos (neck)

| Id | Nom | Rareté | Comment l'obtenir |
|---|---|---|---|
| bowtie | Nœud papillon | Commun | Atteindre le palier 2 du plan |
| bandana | Bandana | Commun | 17 envies résistées |
| bell | Clochette | Commun | 9 séances de respiration |
| scarf | Écharpe | Rare | 17 jours suivis au total |
| shells | Collier de coquillages | Rare | 60 séances de respiration |
| lei | Collier de fleurs | Rare | 35 jours sous le budget |
| medal | Médaille du courage | Rare | 12 jours suivis d'affilée |
| cape | Cape de héros | Épique | Atteindre le palier 7 du plan |
| rainbowscarf | Écharpe arc-en-ciel | Épique | 20 créatures dans le Nuagédex |
| starcape | Cape étoilée | Légendaire | 40 créatures dans le Nuagédex |
| plaid | Plaid d'automne | Rare | Événement : 7 jours suivis au total entre le 1er novembre et le 30 novembre. Rattrapage toute l'année : 60 jours suivis au total |

### Objet tenu (held, nouveau slot)

| Id | Nom | Rareté | Comment l'obtenir |
|---|---|---|---|
| balloon | Ballon | Commun | 1 jours suivis au total |
| pinwheel | Moulin à vent | Commun | 14 envies résistées |
| umbrella | Parapluie | Commun | 12 jours suivis au total |
| bubblewand | Baguette à bulles | Commun | 7 séances de respiration |
| teacup | Tasse de tisane | Commun | 14 bilans du soir |
| notebook | Carnet du soir | Commun | 35 bilans du soir |
| kite | Cerf-volant | Rare | 60 jours sous le budget |
| muguet | Brin de muguet | Rare | 105 envies résistées |
| starwand | Baguette étoilée | Rare | 12 créatures dans le Nuagédex |
| flag | Fanion du sommet | Épique | Atteindre le palier 8 du plan ou atteindre son objectif |

Les 13 tenues du prototype (casquette, bonnet, chapeau de fête, fleur, bandeau sport, casque audio, chapeau de magicien, couronne, lunettes rondes, lunettes de soleil, nœud papillon, écharpe, cape) gardent leurs ids et leurs raretés. Leurs conditions remplacent les règles provisoires de la planche.

## Justification des seuils (courbe de découverte)

Objectif : une personne qui suit un plan de 8 à 12 semaines (20 cigarettes par jour au départ, 0 à l'arrivée) découvre à peu près 4 à 6 créatures la première semaine, 12 à 15 le premier mois, 25 à 30 au bout de trois mois. Les légendaires restent pour l'objectif atteint, les très longues séries et les grandes collections.

### Profil de référence

Plan de 10 semaines, un palier par semaine (budget 20, 18, 16... jusqu'à 0 à la semaine 11), environ 85 % des jours suivis (7 jours ratés répartis sur 90 jours), 2 envies résistées par jour le premier mois puis 1,5 puis 1, 5 bilans du soir par semaine, une séance de respiration par jour pendant 2 semaines puis 5 par semaine, objectif atteint au jour 70.

| Jour | Palier | Meilleure série | Jours suivis | Jours sous budget | Envies résistées | Bilans du soir | Respirations | Cigarettes évitées |
|---|---|---|---|---|---|---|---|---|
| 7 | 1 | 7 | 7 | 7 | 14 | 5 | 7 | 14 |
| 14 | 2 | 8 | 13 | 12 | 28 | 10 | 14 | 38 |
| 30 | 5 | 9 | 27 | 24 | 60 | 22 | 26 | 138 |
| 60 | 9 | 11 | 54 | 48 | 105 | 43 | 48 | 509 |
| 90 | 13 | 17 | 83 | 74 | 135 | 64 | 68 | 1080 |

### Résultat de la simulation (créatures hors événements, tenues)

| Profil | J1 | J3 | J7 | J14 | J30 | J60 | J90 | J120 |
|---|---|---|---|---|---|---|---|---|
| Régulier (plan de 10 semaines, ~85 % des jours suivis) (créatures) | 2 | 4 | 5 | 9 | 14 | 24 | 28 | 43 |
| idem (tenues) | 3 | 3 | 8 | 12 | 21 | 31 | 41 | 46 |
| Plus lent (plan de 12 semaines, ~65 % des jours suivis, peu de saisies) (créatures) | 1 | 3 | 4 | 6 | 11 | 17 | 24 | 29 |
| idem (tenues) | 3 | 3 | 4 | 8 | 16 | 25 | 30 | 39 |
| Assidu (plan de 8 semaines, 100 % des jours suivis) (créatures) | 3 | 4 | 6 | 9 | 23 | 33 | 43 | 48 |
| idem (tenues) | 3 | 5 | 9 | 15 | 25 | 38 | 47 | 47 |

Le profil de référence donne 5 créatures à J7, 14 à J30, 28 à J90, c'est la cible. Un profil plus lent arrive à 11 au premier mois et 24 à trois mois, sans jamais être bloqué. Un profil très assidu va plus vite (23 à J30, 43 à J90) et finit la collection avant J120 : c'est voulu, la collection récompense la régularité. La simulation est jour par jour (script de génération conservé hors dépôt) ; les valeurs du tableau de référence permettent de la refaire à la main.

### Principes

1. **Jour 1 à 7 : une récompense tous les un ou deux jours.** Les premières créatures sont des « premières fois » (premier palier, première respiration, 3 envies résistées, 3 jours suivis, 4 bilans du soir). Souffle est offert au départ.
2. **Mois 1 : les créatures de niveau 1 arrivent sur des seuils variés** (respiration, envies, bilans, jours sous budget, paliers), pour que chaque habitude ouvre sa propre porte et qu'on n'ait pas à tout faire pour avancer.
3. **Mois 2 : les évolutions de niveau 2** demandent un cumul (35 à 60 jours, 55 à 80 séances...) en plus de l'évolution. La tendance se ralentit : on passe de 14 à 24 créatures entre J30 et J60.
4. **Mois 3 : le plan se termine** (objectif atteint vers J70 : Aurore). Les niveaux 3 épiques sont calés autour de J90 à J105 pour qu'elles tombent juste après la fin du plan, comme une récompense d'entretien.
5. **Légendaires (5 sur 48)** : Aurore (objectif atteint), Cumulon (40 créatures sur 48), Constellou (série de 60 jours ou 100 bilans du soir), Foudroyant (série de 30 jours ou 250 envies résistées) et Baleinuage (120 séances de respiration ou 2000 cigarettes évitées). Aucune n'est atteignable avant J70 à rythme normal.
6. **Aucun écart ne retire quoi que ce soit.** Tous les seuils sont des cumuls ou des meilleures séries : on ne perd jamais une créature (même règle que la planche). Les séries longues (21 jours et plus) ne sont demandées que pour les créatures épiques ou légendaires tardives, et toujours avec une alternative cumulative (Foudroyant, Constellou) ou une créature déjà rattrapable autrement, pour ne pas punir un jour raté.
7. **Événements** : le défi est volontairement léger (5 à 14 jours ou séances dans la fenêtre), le rattrapage est plus long (21 jours de série, 110 bilans...) pour que la fenêtre garde un intérêt sans exclure personne.

## Collection Kawaii (catalogue 1.2.0)

Ajoutée à la demande de la première utilisatrice (gourmandises, pastels, animaux) : **22 créatures** (n° 049 à 070) et **8 tenues gourmandes**, avec les types **Sucré** (`#FFB3C6`) et **Douceur** (`#FFD3E8`). Les concepts, palettes et consignes de dessin sont dans `KAWAII-BRIEF.md`. Aucune ne sort d'un œuf : toutes sont des jalons, répartis sur les mois 1 à 6.

- **Début inchangé** : une seule nouvelle créature la première semaine (Chantilly, 4 bilans du soir, vers J5), une deuxième vers J10 (Guimauvet), jamais plus de 2 la première semaine même en faisant tout au plafond.
- **Chemins variés** : bilans du soir, séances de respiration, envies tenues, jours suivis, séries, paliers du plan, sorties (module Sorties), collection et objectif atteint. Aucun comptage sensible au nombre de cigarettes.
- **Les quatre explorateurs** (Loutrelle, Renardine, Alpagnuage, Capybarou) s'obtiennent plus vite en utilisant le module Sorties (une sortie tentée compte autant qu'une sortie faite pour Renardine et Loutrelle ; Alpagnuage et Capybarou demandent des sorties menées), avec un plancher de jours suivis. Quelqu'un qui n'utilise pas le module les obtient quand même, plus tard, par une voie classique.
- **Licornuage** (légendaire) : objectif atteint **et** 60 autres créatures dans le Nuagédex.
- Les évolutions exigent leur parent (Fraisette, Framboisine, Fraisier ; Glacette, Triplette).

| N° | Nom | Niveau | Type | Rareté | Comment l'obtenir | Jour médian |
|---|---|---|---|---|---|---|
| 049 | **Chantilly** | 1 | Sucré | Commun | 4 bilans du soir | J5 |
| 050 | **Macaronet** | 1 | Sucré | Commun | 30 envies tenues | J40 |
| 051 | **Guimauvet** | 1 | Douceur | Commun | série de 10 jours suivis | J10 |
| 052 | **Mochinou** | 1 | Douceur | Commun | palier 8 du plan | J88 |
| 053 | **Fraisette** | 1 | Sucré | Commun | 54 jours suivis | J59 |
| 054 | **Framboisine** | 2 | Sucré | Rare | Après Fraisette + 85 jours suivis | J91 |
| 055 | **Fraisier** | 3 | Sucré | Épique | Après Framboisine + 125 bilans du soir + 140 jours suivis | J169 |
| 056 | **Glacette** | 1 | Sucré | Commun | 65 envies tenues | J105 |
| 057 | **Triplette** | 2 | Sucré | Rare | Après Glacette + 95 envies tenues | J158 |
| 058 | **Bobanuage** | 1 | Sucré | Rare | série de 50 jours suivis | J55 |
| 059 | **Donuage** | 1 | Sucré | Commun | 110 jours suivis + 80 bilans du soir | J118 |
| 060 | **Sucrette** | 1 | Douceur | Rare | 95 bilans du soir | J131 |
| 061 | **Pandanuage** | 1 | Câlin | Commun | 55 bilans du soir | J78 |
| 062 | **Loutrelle** | 1 | Océan | Rare | (15 sorties tentées ou faites + 45 jours suivis) ou 45 séances de respiration | J138 (50) |
| 063 | **Renardine** | 1 | Vent | Rare | (6 sorties tentées ou faites + 28 jours suivis) ou 100 envies tenues | J166 (31) |
| 064 | **Poussinet** | 1 | Air | Commun | 27 séances de respiration | J80 |
| 065 | **Hérissonge** | 1 | Plante | Commun | 36 séances de respiration | J108 |
| 066 | **Axolotlette** | 1 | Océan | Épique | 55 séances de respiration + 110 jours suivis | J166 |
| 067 | **Alpagnuage** | 1 | Câlin | Rare | (12 sorties menées + 60 jours suivis) ou 150 jours suivis | J161 (65) |
| 068 | **Capybarou** | 1 | Câlin | Rare | (30 sorties menées + 90 jours suivis) ou 130 bilans du soir | J175 (100) |
| 069 | **Licornuage** | 1 | Arc-en-ciel | Légendaire | objectif atteint + 60 créatures | J160 |
| 070 | **Canardeau** | 1 | Pluie | Commun | 72 bilans du soir | J101 |

Jour médian : plan de réduction de 12 semaines, utilisatrice régulière (simulation de `tests/kawaii.test.ts`) ; entre parenthèses, avec le module Sorties à 3 sorties par semaine.

Courbe de découverte (nouvelles créatures, moyenne simulée, réduction sur 12 semaines) : 1 à J7, 2 à J14, 2 à J30, 5 à J60, 8 à J90, 13 à J120, 21 à J180, les 22 avant J250. Collection totale (70 créatures, Souffle compris) : 7 à J7, 11 à J14, 14 à J30, 26 à J60, 36 à J90, 51 à J120, 64 à J180, 68 à J240. L'objectif tombe vers J95 (plan de 12 semaines), J69 (8 semaines) ou J55 (arrêt total). Les jalons « N créatures dans le Nuagédex » d'avant (Cumulon à 38, Halo, Cape étoilée…) arrivent environ 3 semaines plus tôt qu'avant, la collection étant plus grande : leurs seuils n'ont pas été relevés.

### Tenues

| Nom | Emplacement | Rareté | Comment l'obtenir |
|---|---|---|---|
| Nœud pastel | Chapeau | Commun | 8 bilans du soir |
| Chapeau fraise | Chapeau | Rare | Fraisette évoluée (niveau 2) |
| Cerises | Chapeau | Commun | 11 séances de respiration |
| Collier de bonbons | Cou | Commun | 2 créatures de type Sucré |
| Macaron | Objet tenu | Commun | 3 créatures de type Sucré |
| Cornet de glace | Objet tenu | Rare | Glacette évoluée (niveau 2) |
| Sucette | Objet tenu | Commun | 25 envies tenues |
| Bubble tea | Objet tenu | Rare | 35 séances de respiration |

Deux tenues s'offrent aussi à la première réussite d'une quête de la semaine : Cerises (« Trois respirations ») et Sucette (« Trois envies regardées en face »). Les tenues non épiques peuvent aussi sortir d'un œuf quand toutes les créatures d'œuf sont ouvertes.

## Dix idées pour les prochaines mises à jour

1. **Manchou** (Givre, sans évolution) : un nuage-manchot rond avec un petit plastron blanc, qui glisse sur le ventre sur la banquise.
2. **Hérissouage** (Plante, 3 niveaux) : un nuage couvert de petites feuilles en piquants doux, qui s'enroule en boule quand il pleut.
3. **Luciole** (Étoile, 2 niveaux) : un petit nuage dont le dessous brille d'une lueur dorée, pour les soirées d'été.
4. **Cerf-volantin** (Vent, sans évolution) : un nuage losange à longue queue de rubans, qui danse au bout d'un fil invisible.
5. **Mirabelle** (Soleil, 2 niveaux) : un nuage doré à joues orange pour la fin d'été, avec une petite feuille sur la tête.
6. **Aiguillette** (Montagne, 3 niveaux) : un nuage coiffé d'un pic enneigé, pour les sommets calmes ; nouveau type Montagne.
7. **Papotine** (Câlin, sans évolution) : un nuage bavard avec trois bulles de dialogue vides, à débloquer par les messages d'encouragement lus.
8. **Lanternule** (Nuit, 2 niveaux) : une petite lanterne de papier lumineuse tenue au bout d'un fil, jamais de vraie flamme, seulement une lueur douce.
9. **Aquarelle** (Arc-en-ciel, 3 niveaux) : un nuage qui change de couleur selon les jours de la semaine, avec des traînées de peinture.
10. **Marmotte-des-brumes** (Brume, sans évolution) : un nuage dodu qui s'endort au sommet des montagnes et se réveille au printemps (créature saisonnière d'hiver).

