# Nuageou

Nuageou est une application web installable (PWA) qui aide à fumer moins ou à arrêter, sans pression ni culpabilité, avec **Souffle**, un petit nuage mascotte. Elle est en français, gratuite, **100 % locale** (aucun compte, aucun serveur, aucun appel réseau externe) et pensée pour un iPhone, installée sur l'écran d'accueil.

Ce que fait l'app : un budget quotidien de cigarettes qui baisse par paliers (ou un arrêt total à une date), un bouton « J'ai fumé » toujours disponible, un journal avec rattrapage des oublis, des stats, un écran « J'ai envie » avec cohérence cardiaque (inspire, retiens, expire : 5-2-5, 5-5, 4-6, carrée ou rythme perso), des demi-cigarettes (portions ¼ · ½ · ¾), une section « Pourquoi je fume » (contexte noté à chaque cigarette, constats prudents), le Nuagédex (œufs, créatures, tenues, quêtes) comme récompense douce, et un module « Sorties » pour avancer à son rythme vers l'extérieur (échelle de situations, sortie du jour, SOS respiration et ancrage, épisodes d'anxiété, carnet libre, repères prudents) : un carnet d'accompagnement qui ne remplace pas un suivi. Les règles de conception sont dans `docs/APP-SPEC.md`.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript strict
- Tailwind CSS 3, `motion` (animations), `lucide-react` (icônes), polices Fredoka et Nunito auto-hébergées (`next/font`)
- Zustand (état) et Dexie (IndexedDB) pour les données, sur l'appareil seulement
- Vitest et `fake-indexeddb` pour les tests, ESLint 9 (configuration « flat », `eslint-config-next`)
- Service worker écrit à la main (`public/sw.js`) pour le hors-ligne

## Commandes

```bash
npm install
npm run dev            # développement (le service worker est désactivé)
npm run build          # build de production
npm start              # sert le build (http://localhost:3000)
npm run lint           # ESLint
npm run typecheck      # tsc --noEmit
npm run test:run       # tests Vitest (une passe)
npm test               # tests en mode veille
npm run validate:catalog   # valide src/data/catalog.json (Nuagédex)
npm run gen:art        # régénère src/art/forms.ts et outfits.ts depuis docs/nuagedex/art
npm run gen:icons      # régénère les icônes et écrans de lancement (public/icons)
```

Pour tester le hors-ligne ou l'installation, il faut le build de production (`npm run build && npm start`) : le service worker n'est enregistré qu'en production. Pour isoler un build (plusieurs serveurs en parallèle), `NEXT_DIST_DIR=.next-xyz npm run build`.

## Structure

```
src/engine/    logique pure (jours logiques, plan, budget, timer, stats, collection, quêtes) : sans React ni navigateur
src/data/      catalogue du Nuagédex (catalog.json) et son validateur
src/db/        Dexie, migration de l'ancienne version, export/import JSON, lecture défensive
src/store/     store Zustand, actions et vues ; README.md = API à lire avant d'écrire un écran
src/art/       dessins de Souffle et des 70 créatures, tenues (fichiers générés)
src/ui/        système de design (boutons 3D, cartes, feuilles, ciel, thème, installation PWA…)
src/features/  un dossier par écran (home, journal, craving, stats, path, dex, me, onboarding, celebrations, outings)
src/app/       routes App Router, manifeste, layout, écran d'accueil de l'app
public/        service worker, page hors ligne, icônes
scripts/       génération des icônes et des dessins
tests/         tests Vitest (moteur, base, store, robustesse)
docs/          spécification, design, moteur, système du Nuagédex, rapport de QA (docs/app/QA-REPORT.md)
```

Décisions non négociables (voir `docs/APP-SPEC.md`) : « J'ai fumé » n'est jamais bloqué, aucun rouge dans l'interface, aucun message culpabilisant, le jour finit à l'heure choisie (02:00 par défaut) et non à minuit, les jours « off » sortent des stats et du plan, les données ne quittent jamais l'appareil.

## Déployer sur Vercel

1. Pousser le dépôt sur GitHub, puis « Add New Project » sur Vercel et choisir ce dépôt. Les réglages Next.js sont détectés automatiquement (commande de build `next build`, aucune variable d'environnement requise).
2. Chaque déploiement reçoit un identifiant de build (`VERCEL_GIT_COMMIT_SHA`) qui nomme les caches du service worker : les anciens caches sont supprimés à l'activation de la nouvelle version.
3. Après une mise à jour, l'utilisatrice voit « Mise à jour disponible » à la prochaine ouverture ; « Relancer » active la nouvelle version (rien ne se recharge sans son accord).
4. Le site doit être servi en HTTPS (Vercel le fait) : c'est obligatoire pour le service worker et l'installation.

Important : le stockage d'un site est lié à son adresse. Utiliser **une seule adresse stable** (domaine personnalisé de préférence) ; changer d'adresse revient à repartir de zéro, sauf à passer par une sauvegarde.

## Sauvegarde des données

Tout est enregistré dans le navigateur de l'appareil (IndexedDB). Sur iPhone, **Safari et l'app installée ont chacune leur stockage** : il faut s'inscrire dans l'app installée (l'inscription le rappelle et propose d'importer une sauvegarde).

- « Moi » → « Sauvegarde » : export en fichier `.json` (feuille de partage sur iPhone), import avec choix « Fusionner » (on garde l'existant et on ajoute) ou « Remplacer ». Un fichier invalide ne modifie rien.
- La date de la dernière sauvegarde est gardée en base ; un rappel discret apparaît sur l'accueil après plus de 7 jours d'usage et 14 jours sans sauvegarde.
- L'app demande au navigateur un stockage persistant après l'inscription ; l'état est affiché dans « Moi ».
- Sans IndexedDB (navigation privée), l'app fonctionne en mémoire et prévient clairement que rien n'est conservé.
- Base illisible : un écran de secours propose de réessayer, d'importer une sauvegarde ou de repartir de zéro.
- Les sauvegardes sont versionnées (format 3 depuis le module Sorties, format 2 depuis les portions et le contexte) : les fichiers de format 1 et 2 s'importent toujours (cigarettes entières, module vide). Une base d'une version précédente est mise à niveau toute seule à l'ouverture, sans perte (schéma Dexie v3, migration additive : cinq nouvelles tables, aucune ligne réécrite).
- Migration : si l'ancienne version de l'app (clé `localStorage` `stop-smoking-v1`) existe sur la même adresse, ses cigarettes sont reprises une seule fois, sans rien supprimer.

## Limites connues

- iOS peut effacer les données d'un site web non installé après une longue inactivité : installer l'app et exporter une sauvegarde de temps en temps.
- Aucune notification : il n'y a pas de serveur (Souffle parle à l'ouverture de l'app).
- Hors ligne, un changement d'écran peut déclencher un chargement complet de la page (invisible, mais la console du navigateur journalise l'échec réseau attendu).
- Le retour haptique, le verrouillage d'écran (Wake Lock) et le partage de fichier dépendent de la version d'iOS : l'app s'en passe proprement.
- Le poids du JavaScript de première charge est d'environ 380 Ko compressés (mis en cache ensuite par le service worker).
- Pas de lecteur d'écran testé sur appareil réel. Le rapport `docs/app/QA-REPORT.md` liste ce qui reste à vérifier à la main sur iPhone.

## Avertissement

Nuageou accompagne une démarche personnelle. Ce n'est pas un dispositif médical et il ne remplace pas un professionnel de santé. Aide en France : Tabac Info Service, **39 89**.
