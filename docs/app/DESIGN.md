# Nuageou : design system et coquille de l'app

À lire avant d'écrire un écran. Tout ce qui est visuel vit dans `src/ui/` (composants), `src/art/` (Souffle et créatures) et `src/app/globals.css` + `tailwind.config.ts` (tokens). Les écrans importent depuis `@/ui` et `@/art`, jamais depuis un fichier interne.

```tsx
import { Button3D, Card, Screen, Sky, SpeechBubble, ProgressDots, Counter, Sheet, toast, haptics } from "@/ui";
import { Souffle } from "@/art";
```

## Les 5 composants à connaître d'abord

1. **`<Screen title="…">`** : conteneur de TOUT écran (marges 16 px, zone de sécurité du haut, titre h1). `tone="paper"` pour un fond opaque clair (journal, stats).
2. **`<Button3D variant size loading block icon>`** : le bouton en relief. Un seul bouton principal par écran.
3. **`<Souffle mood form hat face neck held size animated locked>`** : la mascotte et les 70 créatures, tenues comprises.
4. **`<Sky>`** : le ciel qui suit l'heure de la journée. Déjà posé par le layout ; à ne reposer que pour figer une phase (écran d'envie : `<Sky phase="dusk">`).
5. **`<Sheet>` / `toast()`** : feuille du bas modale (ajouter une cigarette, détails) et retour discret après une action.

## Mise en page : ce que le layout te donne

- `src/app/(app)/layout.tsx` : `AppGate` (appelle `useApp.getState().init()`, écran de chargement, redirection `/onboarding` si `profile` est nul) + `AppShell` (ciel plein écran, **zone de défilement `.app-scroll`**, barre d'onglets) + transition d'entrée à ressort (`template.tsx`).
- Le **document ne défile pas** : c'est `<main class="app-scroll">`. Donc ne mets jamais `100vh` ; utilise `min-h-full` dans un écran, `dvh` si tu dois.
- La barre d'onglets est **masquée sur `/craving` et `/onboarding`** (liste dans `src/ui/nav.ts`, `FULLSCREEN_ROUTES`). Sur ces écrans, prévois ta propre sortie (bouton fermer).
- Hauteur de la barre : `--tabbar-h` (CSS, 0 quand elle est masquée). Un élément flottant se place à `bottom: calc(max(var(--tabbar-h), env(safe-area-inset-bottom)) + 12px)`.
- Zones de sécurité iPhone : `Screen` s'en charge. Hors `Screen` : utilitaires `pt-safe`, `pb-safe`, `px-safe`.
- Les écrans sont des composants client (`"use client"`) : `src/app/(app)/<route>/page.tsx` est le seul fichier de la route. Le titre du navigateur reste « Nuageou » (pas de `metadata` possible dans un composant client ; ajoute un `layout.tsx` de route si tu veux un titre).
- Le texte posé **directement sur le ciel** prend `text-onsky` / `text-onsky-2` (sombre le jour, clair la nuit et en mode sombre) ; il est déjà hérité par défaut dans `Screen`. Sur une `Card` : `text-ink` / `text-ink-2`.

## Tokens

### Couleurs (variables CSS « R G B », clair / sombre automatiques)

| Classe Tailwind | Usage | Clair | Sombre |
|---|---|---|---|
| `bg-mint` `border-mint-d` `text-mint-text` `bg-mint-soft` | action, succès | `#2EC4A6` / `#1B9A82` | identique ; texte `#4FDBBE` |
| `bg-sun` `text-sun-text` `bg-sun-soft` | récompense, œuf | `#FFC53D` / `#D99A00` | identique |
| `bg-lav` `text-lav-text` `bg-lav-soft` | envie, écart (jamais de rouge) | `#8E7CFF` / `#6657D6` | identique |
| `text-ink` `text-ink-2` | texte, texte secondaire | `#1B2B4B`, `#4B5E80` | `#EAF1FF`, `#A5B6D6` |
| `bg-surface` `bg-surface-2` | cartes, papier | `#FFFFFF`, `#F4F9FF` | `#172545`, `#101D3A` |
| `bg-mist` `border-line` | brume, filets | `#E3ECF7`, `#D3E2F5` | `#263A66` |
| `bg-sky-1/2/3` | stops du ciel de jour | `#8CD3FF`, `#D9F1FF`, `#FFF4DA` | (le `Sky` gère la nuit) |
| `text-onsky` `text-onsky-2` | texte sur le ciel | suit le ciel | clair |

Modificateurs d'opacité autorisés : `bg-mint/20`. Variantes `-ink` (`text-mint-ink`, `text-sun-ink`, `text-lav-ink`) : texte lisible posé sur la couleur pleine. Le blanc sur menthe ne passe pas le contraste (2,2:1) : un bouton menthe porte un texte vert très foncé. **Aucun rouge** nulle part : le dépassement est lavande.

Thème : suit `prefers-color-scheme` par défaut ; le réglage « Apparence » de « Moi » (Auto / Clair / Sombre) force `<html data-theme="light|dark">`. Le choix est mémorisé dans `localStorage` (`nuageou:theme`) et appliqué avant le premier affichage par un petit script du `<head>` (`THEME_BOOT_SCRIPT` dans `src/ui/theme.ts`), qui aligne aussi `theme-color` : aucun flash. Variante Tailwind `dark:` disponible et cohérente avec ces deux mécanismes.

### Typographie
`font-display` (Fredoka : titres, chiffres, boutons) et `font-body` (Nunito, défaut). Échelle : `text-xs 12`, `sm 14`, `base 16`, `lg 18`, `xl 20`, `2xl 24`, `3xl 30`, `4xl 38`, `5xl 48`, `hero 64`. Gros chiffres : `font-display text-5xl font-bold` + `<Counter/>` (chiffres tabulaires).

### Formes, ombres, mouvement
- Rayons : `rounded-chip 12`, `rounded-btn 18`, `rounded-card 24`, `rounded-sheet 28`, `rounded-full`.
- Ombres : `shadow-card`, `shadow-float`, `shadow-sheet`, arêtes de bouton `shadow-edge-mint|sun|lav|mist` (5 px pleins).
- Cibles tactiles ≥ 44 px : `min-h-tap`, `min-w-tap`. Focus visible : outline global (3 px, `--focus`), ne le supprime pas.
- Ressorts `motion` : `springBouncy` (180/14, victoires), `springSnappy` (420/32, feuilles et onglets), `springSoft` (140/18, entrées). `riseIn` : variante d'apparition de liste (`custom={index}`). CSS : `ease-spring`, `animate-pop`, `animate-slide-up`, `animate-float`, `animate-wiggle`.
- **Mouvement réduit** : `MotionConfig reducedMotion="user"` (racine) coupe les transformations `motion` ; une règle CSS globale écourte toute animation CSS ; ajoute la classe `keep-motion` sur ce qui est le contenu même (le cercle de cohérence cardiaque) pour le garder.

## Composants

Chaque exemple est complet ; les props sont typées (autocomplétion).

**`Button3D`** : bouton en relief (ombre 5 px qui s'enfonce de 4 px). Variantes `mint` (action), `lavender` (envie), `sun` (récompense), `ghost` (secondaire) ; tailles `sm | md | lg` ; `loading`, `block`, `icon`, `haptic` (`"tap"` par défaut, `"soft"`, `"success"`, `false`).
```tsx
<Button3D variant="lavender" size="lg" block icon={<Wind size={22} />} onClick={startCraving}>J'ai envie</Button3D>
<Button3D variant="ghost" onClick={addSmoke}>J'ai fumé</Button3D>
```

**`Card`** : carte 24 px. `tone`: `solid | glass | mist | mint | lavender | sun`; `padding`: `none | sm | md | lg`; `as`, `interactive`.
```tsx
<Card tone="glass" padding="lg"><h2 className="font-display text-xl">Ta journée</h2>…</Card>
```

**`Pill`** : gélule d'info non interactive. `tone`: `neutral | mint | sun | lavender | ink | glass`, `icon`.
```tsx
<Pill tone="sun" icon={<Flame />}>Série de 4 jours</Pill>
```

**`Chip`, `RarityChip`, `TypeChip`** : `Chip` = puce sélectionnable (`selected` → `aria-pressed`), `RarityChip rarity="epique"`, `TypeChip type="Brume"` (libellé du catalogue). `RARITIES` et `TYPE_COLORS` exportés.
```tsx
<RarityChip rarity="rare" /> <TypeChip type="Pluie" /> <Chip selected={f === "hat"} onClick={() => setF("hat")}>Chapeaux</Chip>
```

**`Sheet`** : feuille du bas modale. Piège de focus, Échap, glisser vers le bas (par la poignée et le titre), `inert` sur l'app derrière, safe-area. `open`, `onClose`, `title` (ou `ariaLabel`), `dismissible={false}` pour une étape obligatoire.
```tsx
<Sheet open={open} onClose={() => setOpen(false)} title="Ajouter une cigarette">…<Button3D block>Ajouter</Button3D></Sheet>
```

**`Dialog`** : confirmation centrée. `role="alertdialog"` pour les actions graves.
```tsx
<Dialog open={open} onClose={close} role="alertdialog" title="Tout effacer ?" description="Cette action est définitive."
  actions={<><Button3D variant="lavender" onClick={reset}>Oui, effacer</Button3D><Button3D variant="ghost" onClick={close}>Annuler</Button3D></>} />
```

**`TabBar`** : posée par le layout. 5 onglets (`src/ui/nav.ts` : `TABS`, `isTabActive`) ; `/` s'allume aussi sur `/journal` et `/dex`.

**`Sky`** : fond de ciel selon l'heure de la journée de l'utilisatrice : aube, jour, crépuscule, nuit, avec fondu continu, nuages et étoiles. Props : `now` (Date ou ms, sinon l'heure réelle), `wake` et `dayEnd` (minutes ou `"HH:MM"`, sinon 08:00 et 02:00), `phase` (fige), `decor`, `syncThemeColor`. Le layout l'alimente avec `profile.wakeMin` et `profile.cutoffMin`. Fonctions pures : `skyAt(minutes, {wake, dayEnd})`.
```tsx
<Sky phase="dusk" className="min-h-full">…écran d'envie…</Sky>   // il enveloppe ses enfants
```

**`SpeechBubble`** : bulle de Souffle. `tail`: `bottom | top | left | right | none`, `tailAlign`, `tone`: `white | lavender`, `live` (annonce aux lecteurs d'écran).
```tsx
<SpeechBubble>Bonjour ! Prête pour une belle journée ?</SpeechBubble><Souffle mood="happy" size={150} />
```

**`Confetti` / `useConfetti`** : pluie de victoire (rien en mouvement réduit).
```tsx
const [confetti, fire] = useConfetti();   // {confetti} dans le JSX, fire() à la victoire
<Button3D onClick={() => { fire(); haptics.success(); }}>Récupérer</Button3D>
```

**`toast()` / `useToast()`** : `toast("Cigarette ajoutée")` ou `toast({ message, tone: "success" | "info" | "lavender", action: { label: "Annuler", onAction }, duration })`. Appelable hors React. `ToastHost` est déjà dans le layout racine.

**`ProgressDots`** : budget en bulles. `total`, `used` (au-delà de `total` : bulles lavande ; `used` va par quarts, une portion entamée se lit comme un camembert : ¼, ½ ou ¾ de la bulle), `size`, `label`.
```tsx
<ProgressDots total={budget} used={smoked} label={`${smoked} cigarettes sur ${budget}`} />
```

**`Counter`** : nombre animé à ressort (valeur finale lue par les lecteurs d'écran). `decimals`, `prefix`, `suffix` (« € »), format français ; `format` pour une mise en forme libre (fractions : `format={(v) => glyph(Math.round(v * 4) / 4)}` → « 6½ »). Helpers de `@/ui` : `cigarettes(n)` (« 1,5 cigarette », « 2,5 cigarettes »), `plural`, `glyph`.
```tsx
<Counter value={saved} decimals={2} suffix=" €" className="font-display text-5xl font-bold" />
```

**`TimeField` / `TimeWheel`** : champ d'heure mobile. `TimeField` = ligne qui ouvre une feuille avec deux roues (heures, minutes à crans) ; `TimeWheel` = les roues seules, en ligne. Valeur `"HH:MM"`, `minuteStep` (1 par défaut ; 5 pour les réglages). Helpers : `parseHHMM`, `formatHHMM`, `spokenHHMM`, `minutesOfDay`.
```tsx
<TimeField label="Ma journée se termine vers" value={cutoff} onChange={setCutoff} minuteStep={15} hint="Après minuit, c'est encore la même journée." />
```

**`EmptyState`** : Souffle + titre + phrase + action. `art` remplace l'illustration (`null` : aucune).
**`Skeleton`** : `shape="line | block | circle"` pendant un chargement.
**`Screen`** : voir plus haut ; `title`, `eyebrow`, `right`, `tone`.
**`AppGate`** : voir « Mise en page » ; `mode="onboarding"` pour l'onboarding (initialise sans rediriger).
**`PageTransition`** : entrée à ressort, déjà branchée par `template.tsx`.

### Retour haptique et son
`haptics.tap() | select() | soft() | success() | breath()` et `vibrate([30, 60, 30])`. Android : `navigator.vibrate`. iPhone (iOS 17.4+) : astuce du `<input type="checkbox" switch>` : **à appeler dans un gestionnaire de toucher ou de clic**, sinon iOS refuse. Ne lève jamais d'erreur. `setHapticsEnabled(false)` coupe tout (mémorisé). Sons (`playSound("pop")`, synthétisés WebAudio) : **désactivés par défaut**, `setSoundEnabled(true)` pour les activer.

## Souffle et les dessins (`@/art`)

```tsx
<Souffle mood="cheer" form="cumulon" hat="crown" neck="scarf" size={160} />      // créature habillée
<Souffle form={creature.id} locked size={96} animated={false} />                 // silhouette (verrouillée)
<Souffle mood="happy" bounceKey={smokesAvoided} />                                // rebond de joie à chaque changement
```
- `mood` : `happy | cheer | calm | comfort | sleepy`. `form` : un `FormId` (70 créatures, ids de `catalog.json`) ; inconnu ou absent = Souffle de base. `hat`, `face`, `neck`, `held` : `OutfitId` (55 tenues). Les props acceptent une `string` (ids du catalogue) : l'id inconnu est ignoré sans erreur.
- `size` en px (nombre) ou longueur CSS ; sans `size`, 100 % du parent, hauteur automatique (rapport 200:178).
- `animated` (défaut `true`) : flottement et clignement CSS, coupés en mouvement réduit. **Mets `animated={false}` dans les grilles** (Nuagédex).
- `label` : description lue par les lecteurs d'écran (défaut « Souffle, content »). `label={false}` : décoratif (`aria-hidden`). Plusieurs instances cohabitent sans collision d'identifiants (préfixe unique par instance).
- Hors React : `renderSouffleSvg(mood, opts)`, `renderSouffleInner(…)`, `hasForm(id)`, `hasOutfit(id)`, `formIds`, `outfitIds`, `FORMS`, `OUTFITS`, types `Mood`, `FormId`, `OutfitId`.
- Les fichiers `src/art/forms.ts` et `outfits.ts` sont **générés** par `npm run gen:art` à partir de `docs/nuagedex/art/*.js` : ne pas les modifier à la main ; corriger l'original puis régénérer.

## PWA

- `manifest.ts` (standalone, portrait, `lang: fr`, icônes 192 / 512 / maskable), icônes et écrans de lancement iOS dans `public/icons/` (régénérer : `npm run gen:icons`).
- `public/sw.js` : cache versionné (par build), cache d'abord pour `/_next/static/*`, polices et icônes, réseau d'abord avec repli pour les pages, page `offline.html` en dernier recours ; routes principales préchargées à l'installation ; jamais de réponse en erreur en cache ; `skipWaiting` seulement sur clic dans `UpdateToast`. Enregistré en production uniquement (en `next dev`, il est désinstallé).
- `InstallHint` : invite d'installation (Android natif, guide iPhone « Partager → Sur l'écran d'accueil »), jamais en mode installé ni sur `/onboarding`, refus mémorisé 21 jours. Pour l'onboarding : `useInstall()` (`platform`, `standalone`, `canPrompt`, `promptInstall()`) et `<InstallGuide />` (les étapes, prêtes à afficher).

## Règles de style

Un seul bouton principal par écran. Zéro culpabilité : l'écart est lavande, la copie est chaleureuse et tutoie. Cibles ≥ 44 px, `aria-label` sur toute icône seule, un `h1` par écran (déjà fourni par `Screen`). Pas de `100vh`. Pas de couleur codée en dur : les tokens ci-dessus.
