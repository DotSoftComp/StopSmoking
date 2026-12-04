# Contrat de dessin du Nuagédex

Tous les dessins sont du SVG en chaîne de caractères, sans dépendance, dans le repère de la mascotte :
`viewBox="0 -8 200 178"`. Référence unique : `../prototype/mascot-renderer.js` (corps, yeux, bouches, humeurs, anciens accessoires). Lis-le en entier avant de dessiner.

## Le corps de nuage (fixe, ne pas redessiner)
- Cercles : (66,96,r28), (100,78,r38), (136,96,r30) et un rectangle x44 y100 w112 h48 rx24. Sommet du crâne y≈40, base y≈148, sol à y≈158.
- Yeux centrés en (80,108) et (120,108). Bouche autour de (100,125). Joues en (64,124) et (136,124).
- Bras : deux petites ellipses, gauche vers (40,126), droite vers (160,126). Main droite pour un objet tenu : ancre (160,124).
- Rendu du corps : le renderer dessine `part` deux fois (une fois en contour épais de la couleur `line`, une fois rempli de la couleur `fill`), ce qui fait un contour continu avec le corps.

## Format d'une forme (créature)
Un fichier `art/forms-<nom>.js` ne contient que des affectations de ce type :

```js
(window.NUAGE_FORMS = window.NUAGE_FORMS || {})["eclairon"] = {
  tint:  ["#FFF2B0", "#E8B92E"],  // [fill, line] du corps, obligatoire
  cheek: "#FFB347",               // optionnel, joues (défaut #FF9FB5)
  back:  "<svg fragments>",       // derrière le corps, non contouré (rayons, halo, arc-en-ciel, ailes lointaines)
  part:  "<svg shapes>",          // appendices du corps (oreilles, queue, ailes...). FORMES SEULES, sans fill ni stroke : le renderer les colore
  inner: "<svg fragments>",       // au-dessus du corps, sous le visage : intérieur d'oreille, museau, moustaches (fills explicites)
  top:   "<svg fragments>"        // au-dessus de tout sauf du chapeau : étoiles, goutte, pousse, marques sur le front (fills explicites)
};
```
- Une créature par entrée. La clé est l'`id` de `catalog.json`. Chaque niveau d'évolution est une créature distincte avec son propre dessin ; un niveau 2 ou 3 doit visiblement dériver du niveau précédent de sa lignée (mêmes couleurs de base, plus d'éléments, un peu plus de présence).
- Tout est un nuage : mêmes grands yeux, mêmes joues. Ne dessine jamais d'autre corps. Reste dans les limites `x -10..210`, `y -8..170`.
- Respecte le brief `visual` de chaque créature dans `catalog.json` (palette, appendices, signature, expression par défaut). Si le brief est irréalisable proprement en SVG, simplifie et note-le dans le compte rendu.

## Format d'une tenue
Un fichier `art/outfits-<nom>.js` :

```js
(window.NUAGE_OUTFITS = window.NUAGE_OUTFITS || {})["beret"] = {
  slot:  "hat",       // hat | face | neck | held
  back:  "",          // optionnel, derrière le corps (capes)
  front: "<svg fragments>" // au premier plan, couleurs explicites
};
```
- Ancres de tête : sommet du crâne (100,40), largeur utile x 66..134 à y 62 ; les chapeaux couvrent y -8..66.
- Visage : yeux en (80,108) et (120,108). Cou : bande y 130..150. Objet tenu : ancre (160,124), l'objet dépasse vers le haut et vers l'extérieur.
- Une tenue doit être lisible sur TOUS les corps (clairs, colorés, avec oreilles) : contours foncés `#1B2B4B` fins ou teintes saturées. Elle ne dépend pas de la créature.
- Les couleurs viennent de la palette de l'application : menthe `#2EC4A6` / `#1B9A82`, soleil `#FFC53D` / `#D99A00`, lavande `#8E7CFF` / `#6657D6`, encre `#1B2B4B`, rose `#FF8FA6`, corail `#FF6B8A`.

## Renderer et prévisualisation
- `art/renderer.js` expose `NuageArt.render(mood, { form, hat, face, neck, held })` qui renvoie la chaîne SVG. `mood` ∈ happy | cheer | calm | comfort | sleepy. Ordre de dessin : back de la forme, back du cou, corps contouré, bras, inner, joues, yeux, bouche, visage, front du cou, objet tenu, chapeau, top, extras d'humeur.
- `art/preview.html` : galerie de toutes les créatures et tenues, avec sélecteur d'humeur. Elle charge les scripts par chemin relatif (pas de fetch, elle doit marcher en ouvrant le fichier directement).
- `art/catalog-data.js` : `window.NUAGE_CATALOG = {...}` généré à partir de `../catalog.json`.
- `art/check-art.mjs` : script Node qui liste les créatures et tenues du catalogue sans dessin, et les dessins sans entrée au catalogue.

## Qualité attendue
Mignon et lisible à 60 px de large comme à 270 px. Silhouette reconnaissable sans la couleur. Pas de fumée, feu, flamme, ni imagerie de tabac. Pas d'imitation de personnage existant. SVG bien formé (balises fermées, attributs entre guillemets doubles).
