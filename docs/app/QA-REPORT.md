# Nuageou : rapport de QA

Passage de bout en bout sur le build de production (`next build` + `next start`), piloté par Chrome (Playwright, émulation iPhone 390×844 et 375×667, clair et sombre), avec horloge de la page décalée pour simuler les heures et les jours. État final : `tsc --noEmit` propre, `npm run lint` propre, 166 tests Vitest verts (148 au départ, +18), `npm run build` sans erreur ni avertissement, console du navigateur vide sur tout le parcours, axe-core (WCAG A/AA et bonnes pratiques) sans violation en clair et en sombre sur les 8 écrans testés.

## Bugs trouvés et corrigés

| Gravité | Bug | Cause | Correctif |
|---|---|---|---|
| Haute | L'éclosion ne se jouait pas quand le quota de 3 célébrations par session était atteint : l'utilisatrice touchait l'œuf et il ne se passait rien (la créature apparaissait juste « Nouveau »). Probable origine de la « superposition coincée » signalée. | Le plafond de `CelebrationHost` s'appliquait aussi à l'éclosion, qui est pourtant déclenchée par un geste. | Une éclosion récente (moins de 10 min) échappe au plafond. L'acquittement par « Génial ! » a été vérifié, y compris en mouvement réduit. |
| Haute | Base illisible (profil abîmé) : écran d'erreur sans issue. | Seul « Réessayer » existait. | Nouvel écran de secours (`AppGate`) : réessayer, importer une sauvegarde (fonctionne avant l'ouverture complète), repartir de zéro avec confirmation. Lecture défensive : un profil illisible est détecté, des lignes de journal abîmées sont écartées (base intacte) avec avertissement. Tests dans `tests/qa-robust.test.ts`. |
| Haute | Service worker : `/dex/<id>` hors ligne renvoyait la page « pas de connexion » ; cache de pages qui pouvait chasser les pages précachées. | La route dynamique n'était pas préchargée ; le nettoyage retirait les plus anciennes entrées. | Une page statique par créature (`generateStaticParams`), liste précachée via `/precache.json`, nettoyage qui retire d'abord les anciennes données `?_rsc=`. |
| Moyenne | Double-toucher sur « J'ai fumé » : deux cigarettes pour un geste, une seule annulable. | Aucun garde. | Un second appui dans les 700 ms est ignoré (les vrais appuis suivants comptent). |
| Moyenne | « J'ai fumé » masqué derrière la barre d'onglets sur iPhone SE (667 px). | Hauteur de l'accueil. | Souffle et le compteur rétrécissent, les deux boutons passent côte à côte sur écran court. |
| Moyenne | Texte `egg-0001` lu par les lecteurs d'écran dans la célébration de l'œuf. | `<span class="sr-only">` de débogage. | Supprimé. |
| Moyenne | Erreur console : SVG invalide (`d="MM-1 …"`) sur une tenue (cadeau). | Chemin mal formé dans `src/art/outfits.ts`. | Corrigé (la régénération depuis `docs/nuagedex/art` donne le même résultat). Tous les dessins rendus sans erreur. |
| Moyenne | Erreur console Chrome « Blocked call to navigator.vibrate » avant le premier geste. | Vibration appelée par une célébration à l'ouverture. | Garde sur `navigator.userActivation`. |
| Basse | « 1 cigarettes sur 9 » (libellés d'accessibilité accueil, journal, graphique). | Pas de pluriel. | Helper `plural` / `cigarettes` partagé (`src/ui/plural.ts`) ; les trois doublons locaux le réutilisent. |
| Basse | Axe : `aria-label` sur des `<p>`/`<div>`, titres sautés sur la fiche créature, contraste 3,9:1 d'un sous-texte sur bouton lavande. | Balisage. | Texte masqué à la place, `h1`/`h2` cohérents, opacité retirée. |
| Basse | Durées coupées en fin de ligne (« 1 / h 13 », « 3 min 05 / s »). | Espaces simples. | Espaces insécables (`formatDuration`, durées d'envie et du matin). |
| Basse | Zoom automatique d'iOS au focus du champ de copie de sauvegarde. | Police 12 px. | 16 px. |

## Points connus traités

- **Thème** clair / sombre / auto dans « Moi » : mémorisé (`localStorage`), appliqué par un script du `<head>` avant le premier rendu (aucun flash), met à jour `theme-color` (Sky inclus).
- **Délai réveil → première cigarette** : champ `firstDelay` du profil (création, migration de schéma tolérante, export/import, modifiable dans « Moi », repère « Au départ » dans le graphique du matin). Plus aucun usage de `localStorage` pour cela.
- **Déclencheur d'une envie** modifiable après coup (`setCravingTrigger`, proposé sur l'écran « Tu as tenu »).
- **Date de dernière sauvegarde** en base (`meta.lastBackupAt`), conservée à l'import, effacée à la réinitialisation ; **rappel discret** sur l'accueil (plus de 7 jours d'usage et 14 jours sans sauvegarde, mise en veille 3 jours).
- **Stockage persistant** : `navigator.storage.persist()` après l'inscription, état affiché dans « Moi » avec bouton « Protéger mes données » ; **repli mémoire** annoncé en haut de l'inscription et sur l'accueil.
- **ESLint** : `eslint.config.mjs` (core-web-vitals + TypeScript), script `lint` ; trois règles « React Compiler » désactivées car bruyantes pour des motifs voulus (montage différé, dernière valeur en ref), ainsi que l'échappement d'apostrophes.
- **Hygiène** : `.gitignore` complété (`tsbuildinfo`, `.next-*/`, `.qa-tmp/`), adaptateurs `store-adapter` / `store-source` et composant `NumberPad` supprimés (inutilisés), `vitest.config.mts` (plus d'avertissement CJS), `package.json` nommé `nuageou`, balise `apple-mobile-web-app-capable` ajoutée, README racine, documents `docs/app` et `src/store/README.md` mis à jour. Aucune trace visible de « Stop Smoking » ou « No Smoke ».

## Vérifié sans défaut

Onboarding complet réduction et arrêt total (deux profils) ; accueil (cigarettes, annulation, déclencheur, fenêtre, bulles, frise, Souffle) et persistance après rechargement et fermeture du navigateur ; envie complète (« J'ai tenu », « J'ai fumé quand même », rechargement en cours d'envie, compte à rebours exact après +150 s simulées, cohérence cardiaque seule) ; journal (rattrapage, plage, off, clôture, réouverture, 01:30 compté pour la veille avec fin de journée à 02:00) ; bascule automatique à la fin de journée sans événement et retour après plusieurs jours ; stats avec 45 jours de données ; Nuagédex (œuf, éclosion, fiche, garde-robe, Souffle du jour, quêtes) ; export et import (fusion, remplacement, quatre types de fichiers invalides) ; réinitialisation ; fuseaux Paris, New York, Tokyo, Auckland sans erreur ; navigation au clavier (focus visible partout, ordre logique) ; aucun débordement horizontal ; aucun identifiant dupliqué ; manifeste sans erreur, installable selon Chrome, toutes les icônes et écrans de lancement en 200 ; aucune requête externe.

Hors ligne (serveur coupé) : les 8 écrans, toutes les fiches et la navigation entre onglets fonctionnent ; une route inconnue affiche la page « Souffle fait une petite sieste ». Mise à jour : une nouvelle version s'installe en attente, « Mise à jour disponible » apparaît, « Relancer » active et recharge, les anciens caches sont supprimés.

Performance (CPU ralenti 4×) : accueil prêt en 0,8 s, Nuagédex (2 600 nœuds) en 1,0 s, aucune mutation DOM au repos sur l'accueil, aucun timer qui fuit ; JavaScript de première charge d'environ 380 Ko compressés (1,25 Mo bruts).

## Ce qui reste, par gravité

1. **Moyenne : le stockage de Safari est séparé de celui de l'app installée.** Mitigé par le guide d'installation, l'import à l'inscription et le rappel de sauvegarde, mais une personne qui s'inscrit dans Safari avant d'installer perd ses données. À surveiller au premier usage.
2. **Moyenne : sauvegarde manuelle seulement.** Pas de synchronisation ; changer de téléphone sans fichier fait tout perdre.
3. **Basse : hors ligne, un changement d'écran peut passer par un chargement complet** et la console journalise l'échec réseau attendu (« Failed to fetch RSC payload »). Sans conséquence visible.
4. **Basse : poids du JavaScript** (catalogue et dessins dans le bundle). Acceptable une fois en cache ; réductible par découpage du Nuagédex si besoin.
5. **Basse : première cigarette du matin** : une journée où la première cigarette est tardive (ou après minuit) allonge fortement l'échelle du graphique et la moyenne. Comportement voulu, mais peu lisible.
6. **Basse : fusion de sauvegardes de deux personnes différentes** : le profil local est gardé, le premier jour recule. Cas d'usage non prévu.
7. **Info : les célébrations en attente** (plafond de 3 par session) s'accumulent si l'app reste longtemps ouverte sans acquitter ; elles sont rejouées aux ouvertures suivantes.

## Non testé (appareil réel requis)

Haptique iOS (tick du `<input switch>` iOS 17.4+), installation « Sur l'écran d'accueil » et barre d'état, comportement du clavier iOS (zoom, défilement), Wake Lock sur Safari, feuille de partage de fichier iOS (le repli téléchargement est testé), lecteur d'écran (VoiceOver, TalkBack), effacement du stockage par iOS après inactivité, vrai fuseau horaire en voyage, notifications (inexistantes), rendu des écrans de lancement iOS.

## Checklist manuelle pour la première utilisatrice (iPhone)

1. Ouvrir l'adresse dans Safari, suivre le guide : Partager → « Sur l'écran d'accueil » → Ajouter. **Ne rien saisir dans Safari.**
2. Ouvrir Nuageou depuis l'icône (plein écran, sans barre Safari), faire l'inscription, choisir un œuf.
3. Noter une cigarette, utiliser « Annuler », puis en noter une avec un déclencheur. Fermer complètement l'app (balayer vers le haut) et la rouvrir : tout est là.
4. Mettre l'iPhone en mode avion, rouvrir l'app, aller sur chaque onglet et sur une fiche du Nuagédex : tout s'affiche.
5. Lancer « J'ai envie », verrouiller l'écran 1 minute, le rouvrir : le compte à rebours a avancé. Terminer par « J'ai tenu ».
6. Régler « Je me lève vers » et « Ma journée se termine vers », ajouter une cigarette à 01:30 la veille depuis le journal : elle compte pour la veille.
7. « Moi » → Apparence : essayer Sombre, quitter et rouvrir (pas de flash clair).
8. « Moi » → Sauvegarde : exporter, enregistrer dans Fichiers, vérifier que le fichier existe ; essayer l'import en « Fusionner ».
9. Vérifier les vibrations (réglage activable dans « Moi ») et que rien ne se bloque si elles ne marchent pas.
10. Mettre l'iPhone en mode sombre puis clair : l'app suit (réglage Auto).
11. Une semaine plus tard, vérifier que le rappel de sauvegarde apparaît seulement si aucune sauvegarde récente.

Verdict : prête pour un premier déploiement à une seule utilisatrice, avec la checklist ci-dessus et une sauvegarde exportée dès la première semaine.

## Retours de la première utilisatrice

Premiers retours d'usage réel, traités en trois chantiers. État final : `tsc --noEmit`, `npm run lint`, `npm run build` propres, **261 tests Vitest verts** (166 avant, +95 : respiration 18, portions 40, « Pourquoi je fume » 37), console du navigateur vide sur tous les parcours ci-dessous.

| Retour | Réponse |
|---|---|
| « Il faut une pause entre l'inspiration et l'expiration. » | Cohérence cardiaque à phases **inspire → retiens → expire → (retiens)**. Rythmes 5-2-5 (défaut), 5-5, 4-6, 4-4-4-4 et personnalisé (quatre temps de 0 à 8 s), mémorisé dans le profil (donc dans la sauvegarde) et utilisé par « J'ai envie » comme par la séance seule. Le cercle reste plein et pulse doucement pendant la retenue (« Retiens… 2 »), haptique à chaque changement de phase, mouvement réduit respecté, temps par horodatages. |
| « Comment noter les demi-clopes ? » | Portion ¼ · ½ · ¾ · entière sur chaque cigarette. Le compte d'un jour est la somme des portions partout (budget, bulles, timer, stats, évitées, argent, séries, quêtes). « Seulement une moitié ? » dans la carte qui suit « J'ai fumé » (un toucher, entière par défaut), portion modifiable dans le journal, à l'ajout à l'heure et à l'ajout par plage. |
| « Pourquoi je fume telle cigarette à tel moment ? » | Contexte facultatif à chaque cigarette et chaque envie (déclencheur, émotion, lieu, avec qui, intensité 1 à 5, réflexe, note), choix fréquents en premier ; nouvelle section Stats « Pourquoi je fume » : constats prudents avec seuils de confiance, quatre graphiques SVG, idées d'alternatives ; lien « Comprendre mes cigarettes » sur l'accueil et récapitulatif du jour dans le journal. |

### Bugs trouvés et corrigés pendant ces chantiers

| Gravité | Bug | Cause | Correctif |
|---|---|---|---|
| Haute | La carte « Installe Nuageou » (navigateur, hors app installée) recouvrait « J'ai tenu » et « Terminer ici » sur l'écran d'envie et de respiration : impossible de terminer sans la fermer. Déjà présent avant ces chantiers. | `InstallHint` s'affichait sur toutes les routes sauf l'inscription. | Masquée aussi sur les écrans plein écran (`isFullscreenRoute`). |
| Moyenne | Deux phrases de l'interface perdaient une espace (« 5détaillées », « 5respirations »). | Quirk du compilateur SWC de Next 16.2 : dans un texte JSX multi-ligne qui contient une entité (`&apos;`), l'espace de tête après une expression `{…}` est supprimée (reproduit et mesuré hors build). | `{" "}` explicite. Recherche sur tout `src` : aucune autre occurrence. **À retenir** : pour un texte multi-ligne avec apostrophe après une expression, écrire `{" "}`, ou un gabarit. |
| Moyenne | Constats mal accordés (« surtout autour de le stress », « les pauses revient »). | Articles non contractés dans les phrases d'analyse. | `du / des / de l' / d'un`, `au / aux / à l'`, accord du verbe ; tests. |
| Moyenne | Valeurs tronquées dans la carte heure × motif (« 24,25 » dans une case de 30 px) et à droite des barres de motifs (« 23 % » coupé). | Largeurs fixes du SVG. | Valeur entière dès 10 dans la case (le détail exact reste dans le tableau « Voir les valeurs »), barres raccourcies. |
| Basse | « Le plus chargé : le matin, 5 sur 5 » affirmé avec 5 cigarettes à la même heure. | Seuil d'occurrences seul. | Au moins 8 cigarettes sur la plage pour parler du moment le plus chargé. |
| Basse | Une puce touchée sautait sous le doigt (le choix devenait « fréquent » et passait devant). | Classement recalculé à chaque rendu. | Ordre figé pour la durée de la carte. |
| Basse | Quête « 5 secondes qui entrent, 5 qui sortent » fausse pour 5-2-5. | Texte du catalogue. | Reformulée (« un souffle lent qui entre, un souffle lent qui sort, à ton rythme »). |

### Vérifié sur le build de production (Chrome headless 390×844, clair et sombre ; 375×667 en complément)

- **Base existante** : une base créée avec l'ancien schéma (IndexedDB version 10, tables sans `portion`, profil en 5-5, une envie, une séance, un bilan) est montée en version 20 à l'ouverture sans rien perdre : 15 cigarettes conservées, toutes à `portion: 1`, déclencheur d'origine intact, séance ancienne intacte, profil intact, rythme 5-5 devenu 5-2-5. Test unitaire équivalent avec `fake-indexeddb`.
- **Demi-cigarette depuis l'accueil** : « J'ai fumé » → ½ → « 6½ / 12 », bulle à demi remplie, phrase « Une moitié, c'est noté : 6½ sur 12. », annulation, carte qui se range seule ; le journal affiche « 6,5 cigarettes », le badge ½ et « Le pourquoi du jour » ; modification en ¾, ajout à l'heure en ¼, ajout par plage en ½ : 8,5 au total.
- **Contexte** : déclencheur, émotion, lieu, avec qui, intensité, réflexe et note saisis dans la carte, relus en base ; mêmes champs dans le journal, dans « J'ai fumé quand même » (avec la portion) et sur l'écran « Tu as tenu » (sans case « automatique »). Choix fréquents en premier.
- **Respiration** : ordre inspire > retiens > expire mesuré à 80 ms ; pendant la retenue le cercle est plein (niveau 1,000 sur 24 échantillons) et pulse de 0 à 1 ; rythme personnalisé 4-3-4-2 (seconde retenue = cercle vide) mémorisé après rechargement et repris dans « J'ai envie » ; séance enregistrée avec rythme et durée ; haptique : 30 ms (inspire), 8 (retiens), 18 (expire) à chaque changement de phase ; **mouvement réduit** : le cercle continue de guider.
- **« Pourquoi je fume »** : avec 1 cigarette détaillée, état d'attente encourageant et aucun constat ; avec 116 cigarettes et 24 envies sur 30 jours (sauvegarde de format 2 importée par « Moi »), 7 constats, 2 idées (stress, automatiques), 4 graphiques lisibles ; **aucun faux positif** : café 27 % contre stress 23 % ne désigne pas de « motif principal ». Lisible sans débordement à 375 px, en clair et en sombre.

### Reste à surveiller

1. **Rythme 5-5 devenu 5-2-5** pour le profil existant (choix volontaire : cette utilisatrice le demande, et l'ancien écran ne mémorisait jamais le rythme, donc 5-5 n'était qu'un défaut). Réversible en un toucher dans « Moi » → « Ma respiration ».
2. **Sauvegardes de format 2** : une ancienne version de l'app (par exemple un second appareil pas encore mis à jour) refuse l'import avec « version plus récente ». Le sens inverse (ancienne sauvegarde dans la nouvelle app) est couvert.
3. **Seuils des constats** (5 occurrences, écart net) : prudents par construction ; à ajuster avec de vraies données si l'écran paraît trop silencieux. Tout est dans `src/engine/insights.ts` (constantes en tête de fichier et fonction `clearLead`).
4. **iPhone réel** non testé : rendu des bulles en camembert (`conic-gradient`, bien pris en charge par Safari), haptique de chaque phase, clavier iOS pour la note (champ en 16 px, pas de zoom).
5. **Cigarettes évitées fractionnaires** : le registre garde des quarts (ex. 17,75) ; les seuils du catalogue sont entiers et les barres de progression arrondissent vers le bas.
6. **Lecture d'écran** : la carte après « J'ai fumé » n'annonce plus que sa phrase (les puces et détails ne sont pas relus en entier) ; à vérifier avec VoiceOver.


## Module « Sorties » (agoraphobie)

Livré : échelle de sorties (bibliothèque de 36 modèles), sorties réalisées (avant / pendant avec SOS / après), épisodes d'anxiété, carnet libre (20 invites, brouillon, recherche), check-in du matin, suggestion du jour, statistiques et liens avec le tabac, aide (15, 112, 3114, 39 89), carte d'accueil masquable, entrée dans « Moi », export/import (format 3), jeu (chaleur, 2 quêtes, 2 conditions DSL). Règles : `docs/app/ENGINE.md` §9.

### Vérifié sur le build de production (Chrome headless 390×844 clair et sombre, 375×667 en complément, `next start`, isolé dans `.next-out`)

- **Base existante** : une base IndexedDB telle qu'installée aujourd'hui (schéma v2 = version IndexedDB 20, 480 cigarettes, 56 envies, 32 bilans, 32 jours, 15 créatures, réglage technique) est montée en version 30 à l'ouverture : les cinq nouvelles tables existent et sont vides, toutes les lignes relues sont identiques (cigarettes comparées une à une), l'app s'ouvre sans passer par l'inscription. Test équivalent avec `fake-indexeddb` (`tests/outings-store.test.ts`).
- **Parcours** : première ouverture (carte d'accueil avec le texte « carnet, pas soin », puis accueil du module), construction de l'échelle (6 modèles, difficulté ajustée, situation sur mesure, réorganisation, retrait avec annulation), check-in, suggestions (« Autre idée » stable après rechargement, « Pas aujourd'hui » puis retour sur sa décision), sortie complète avec SOS (respiration guidée puis ancrage 5-4-3-2-1 jusqu'au bout), sortie interrompue (« Je rentre » sans reproche, issue pré-sélectionnée selon la durée), sortie remise à plus tard, sortie tentée sans partir, cigarette ajoutée depuis le bilan, épisode noté en moins de 20 secondes (avec exercice), carnet (invite, brouillon conservé après rechargement, mot-clé, recherche, modification, suppression avec annulation), statistiques avec peu puis beaucoup de données (import de sauvegardes de format 3 par « Moi » > Sauvegarde), aide avec liens `tel:`.
- **Rechargement pendant une sortie** : l'écran « Dehors » revient avec le minuteur au bon temps (horodatages).
- **Hors ligne** (serveur arrêté, service worker actif) : la sortie en cours s'ouvre à son adresse `/outings/go/<id>` (coquille précachée `/outings/go/_` servie par `public/sw.js`), le SOS respire, le bilan s'enregistre, le hub, les statistiques et l'aide s'ouvrent. La seule ligne de console est le message attendu « Failed to fetch RSC payload … Falling back to browser navigation ».
- **Crédits** : trois sorties tentées/faites dans la journée = `outingsAttempted: 3`, la remise à plus tard ne compte pas ; chaleur 2 pour les sorties (+3 pour le jour suivi).
- **Cadre** : aucun débordement horizontal, aucune cible tactile sous 43 px dans le module (la seule remarquée est le lien « Sauvegarder » de l'accueil, antérieur), console propre en clair et en sombre.

### Bugs trouvés et corrigés pendant ce chantier

| Gravité | Bug | Correctif |
|---|---|---|
| Moyenne | Une phrase de tendance cigarettes / anxiété (« il semble que ces moments comptent un peu ») s'affichait pour 2 % des cigarettes. | Seuil ajouté : au moins 5 cigarettes ET 15 % des cigarettes notées ; formulation neutre ; test. |
| Moyenne | La page `/outings/go/<id>` n'aurait pas été disponible hors ligne (identifiant créé sur l'appareil, donc jamais prégénéré). | Une page prégénérée (`_`) lue par l'identifiant de l'adresse côté client, servie par le service worker pour tout `/outings/go/<id>`. |
| Basse | Visage « très difficile » dessiné avec des sourcils en colère. | Sourcils inquiets (bout intérieur levé). |
| Basse | Phrase de Souffle « ce n'est pas échouer » : vocabulaire d'échec inutile. | Reformulée ; garde-fou de test sur les mots de reproche. |
| Basse | Cercle de respiration du SOS : arc d'avancement jaune isolé sur fond blanc. | Anneau retiré dans la feuille. |

### Non testé (iPhone réel requis)

- Safari / PWA installée : curseur 0-10 (`input range`, cible 44 px), clavier iOS dans le carnet (champ en 16 px, donc pas de zoom), retours haptiques du SOS, `env(safe-area-inset-*)` sur l'écran « Dehors » plein écran, rendu des visages SVG.
- Lecture d'écran (VoiceOver) : graphiques (titre + description + tableau de valeurs), cartes de suggestion, feuille SOS.
- Comportement réel du minuteur quand l'iPhone se verrouille longtemps (calcul par horodatages, donc juste au retour ; non mesuré sur appareil).
- Ressenti d'usage : textes à relire par la première utilisatrice (ton, longueur) ; tout le français est au tutoiement mais certaines tournures (« Seule », « accompagnée ») suivent le féminin déjà présent dans l'app.

### À faire valider par un professionnel de santé

- Les **règles de progression** (acquise après 2 sorties calmes avec un pic ≤ 5 ; sortie difficile = pic ≥ 8 ou retour anticipé ; pause 8 / 15 jours ; ressenti 1 à 5 ; épisodes ≥ 7 / ≥ 8) sont des choix de conception prudents inspirés de l'exposition graduée, **pas des seuils cliniques**. Un psychologue (TCC) devrait relire les seuils, la bibliothèque de situations et leurs difficultés typiques, les phrases de Souffle et le texte d'aide.
- Le rapprochement avec les cigarettes (1 h avant / pendant / après) est une simple coïncidence horaire, présentée comme un repère et jamais comme une cause.
