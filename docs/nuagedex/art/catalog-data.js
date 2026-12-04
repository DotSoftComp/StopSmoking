/* Fichier GÉNÉRÉ par build-catalog-data.mjs à partir de ../catalog.json. Ne pas modifier à la main. */
window.NUAGE_CATALOG = {
 "meta": {
  "schema": 1,
  "name": "Nuagédex",
  "note": "Catalogue de départ. Généré puis validé par validate-catalog.mjs. Les seuils d'obtention sont justifiés dans CATALOG.md.",
  "svg": {
   "viewBox": "0 -8 200 178",
   "anchors": "centre du corps (100,100) ; sommet du nuage y~40 ; yeux (80,108) et (120,108) ; joues (64,124) et (136,124) ; mains (40,126) et (160,126) ; sol (100,158)",
   "scale": "niveau 1 : 0.78, niveau 2 : 0.9, niveau 3 : 1 (comme le prototype), sauf mention contraire dans visual.appendages",
   "expressions": [
    "happy",
    "cheer",
    "calm",
    "comfort",
    "sleepy"
   ]
  },
  "conditions": {
   "plan_step_reached": "{n} palier du plan atteint (palier 1 = départ)",
   "streak_followed_days": "{n} jours suivis d'affilée (meilleure série)",
   "days_followed_total": "{n} jours suivis au total",
   "cravings_resisted_total": "{n} envies résistées au total",
   "evening_reviews_total": "{n} bilans du soir faits",
   "breathing_sessions_total": "{n} séances de respiration terminées",
   "cigarettes_avoided_total": "{n} cigarettes évitées par rapport au point de départ",
   "days_under_budget_total": "{n} jours sous le budget du jour",
   "goal_reached": "{} objectif atteint",
   "event_window": "{id, from, to, challenge} fenêtre annuelle MM-JJ (peut enjamber le 1er janvier) ; challenge = {type, n} compté seulement dans la fenêtre",
   "collection_count": "{n} créatures déjà dans le Nuagédex",
   "evolution_of": "{creature, level} la créature `creature` (= evolvesFrom) évolue vers le niveau `level` (= stage de la créature obtenue)"
  }
 },
 "types": [
  {
   "label": "Air",
   "color": "#8EC5F0"
  },
  {
   "label": "Brume",
   "color": "#B8B2DA"
  },
  {
   "label": "Vent",
   "color": "#7FD1E8"
  },
  {
   "label": "Câlin",
   "color": "#E8B79A"
  },
  {
   "label": "Pluie",
   "color": "#4DA3FF"
  },
  {
   "label": "Plante",
   "color": "#4CC38A"
  },
  {
   "label": "Nuit",
   "color": "#8E7CFF"
  },
  {
   "label": "Éclair",
   "color": "#FFC53D"
  },
  {
   "label": "Soleil",
   "color": "#FF9F43"
  },
  {
   "label": "Arc-en-ciel",
   "color": "#FF8FA6"
  },
  {
   "label": "Givre",
   "color": "#7FCBEA"
  },
  {
   "label": "Étoile",
   "color": "#C58BFF"
  },
  {
   "label": "Océan",
   "color": "#3FB8C9"
  },
  {
   "label": "Crépuscule",
   "color": "#F59E8B"
  }
 ],
 "rarities": [
  {
   "id": "commun",
   "label": "Commun",
   "color": "#2EC4A6"
  },
  {
   "id": "rare",
   "label": "Rare",
   "color": "#4DA3FF"
  },
  {
   "id": "epique",
   "label": "Épique",
   "color": "#8E7CFF"
  },
  {
   "id": "legendaire",
   "label": "Légendaire",
   "color": "#FFC53D"
  }
 ],
 "creatures": [
  {
   "id": "base",
   "num": "001",
   "name": "Souffle",
   "family": "cumulus",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Air",
   "rarity": "commun",
   "flavor": "Le petit nuage d'origine, toujours de bonne humeur.",
   "lore": "Souffle est né un matin où le ciel était juste assez calme pour qu'un nuage ait envie de sourire. Il ne sait pas faire grand-chose, sinon accompagner, et c'est ce qu'il fait le mieux. Toutes les autres créatures du ciel sont, d'une façon ou d'une autre, ses cousines.",
   "habitat": "plateau des cumulus",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 1
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#C9DAF0",
     "accent": "#FF9FB5"
    },
    "appendages": [
     "Aucun : le corps nuage standard seul (trois cercles et un rectangle arrondi), c'est la référence de toute la collection",
     "bras ovales qui bougent selon l'humeur"
    ],
    "signature": "Joues roses #FF9FB5, rien d'autre. Il reste le modèle neutre sur lequel on pose les tenues.",
    "expression": "happy"
   },
   "tags": [
    "mascotte",
    "départ",
    "air"
   ]
  },
  {
   "id": "cat",
   "num": "002",
   "name": "Minouage",
   "family": "brume",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Brume",
   "rarity": "commun",
   "flavor": "Ronronne doucement quand le ciel est calme.",
   "lore": "Minouage se faufile dans les brumes du matin et s'y roule en boule, les yeux mi-clos. Son ronron fait vibrer l'air tout autour, comme un petit moteur de nuage. On la retrouve toujours là où il fait doux et silencieux.",
   "habitat": "vallée de brume",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 1
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#E8E5F7",
     "line": "#B8B2DA",
     "accent": "#FF9FB5"
    },
    "appendages": [
     "deux oreilles triangulaires : M68 62 L72 30 L94 46 Z et M132 62 L128 30 L106 46 Z",
     "intérieur d'oreille rose #FF9FB5",
     "petit nez triangle rose en (100,118)",
     "trois moustaches fines de chaque côté, traits couleur line, de (60,118) à (44,114)"
    ],
    "signature": "Brume lavande très douce, moustaches et oreilles roses.",
    "expression": "calm"
   },
   "tags": [
    "félin",
    "brume",
    "calme",
    "départ"
   ]
  },
  {
   "id": "bunny",
   "num": "003",
   "name": "Lapinuage",
   "family": "vent",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Vent",
   "rarity": "commun",
   "flavor": "Bondit de joie dès que le vent se lève.",
   "lore": "Lapinuage ne tient jamais en place quand une brise passe : il saute, il rebondit, il retombe sur ses pattes de coton. Ses longues oreilles captent le moindre souffle d'air. Il adore les jours où le ciel sent le large.",
   "habitat": "pré des brises",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 3
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#C9DAF0",
     "accent": "#FF9FB5"
    },
    "appendages": [
     "deux longues oreilles : ellipses rx 10 ry 25 en (82,26) et (118,26), inclinées de -8° et +8°",
     "intérieur d'oreille rose #FF9FB5 (rx 4.5 ry 16)"
    ],
    "signature": "Silhouette toute en oreilles, très blanche.",
    "expression": "happy"
   },
   "tags": [
    "lapin",
    "vent",
    "bond",
    "départ"
   ]
  },
  {
   "id": "bear",
   "num": "004",
   "name": "Nounouage",
   "family": "calin",
   "stage": 2,
   "evolvesFrom": "pelotou",
   "type": "Câlin",
   "rarity": "rare",
   "flavor": "Offre un câlin moelleux à qui en a besoin.",
   "lore": "Nounouage a toujours les bras ouverts, même quand il dort. Son pelage de nuage est si doux que les étoiles filantes ralentissent pour s'y poser. Il ne dit presque rien, mais on repart toujours le cœur plus léger.",
   "habitat": "creux des cumulus",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "pelotou",
      "level": 2
     },
     {
      "type": "cravings_resisted_total",
      "n": 65
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#F8E6D2",
     "line": "#D3B08A",
     "accent": "#E8B79A",
     "accent2": "#B98A62"
    },
    "appendages": [
     "deux oreilles rondes r=13 en (68,54) et (132,54)",
     "intérieur d'oreille rose-beige #E8B79A (r=6.5)",
     "petit museau : ellipse #B98A62 rx 6 ry 4 en (100,118)"
    ],
    "signature": "Teinte caramel clair, ensemble très rond.",
    "expression": "comfort"
   },
   "tags": [
    "ours",
    "câlin",
    "doux"
   ]
  },
  {
   "id": "drop",
   "num": "005",
   "name": "Gouttelette",
   "family": "pluie",
   "stage": 2,
   "evolvesFrom": "rosee",
   "type": "Pluie",
   "rarity": "rare",
   "flavor": "Arrose ses progrès pour les voir grandir.",
   "lore": "Gouttelette porte une goutte d'eau pure sur la tête, qu'elle ne renverse jamais. Quand elle est contente, la goutte brille comme un petit cristal. Elle aime marcher doucement sur les feuilles mouillées.",
   "habitat": "lac de rosée",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "rosee",
      "level": 2
     },
     {
      "type": "days_under_budget_total",
      "n": 35
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#C4E5FF",
     "line": "#7DB8EA",
     "accent": "#4DA3FF",
     "accent2": "#2F7BD0"
    },
    "appendages": [
     "grosse goutte posée au sommet : M100 22 Q118 44 100 54 Q82 44 100 22Z, remplissage #4DA3FF, contour #2F7BD0 épaisseur 3",
     "reflet blanc courbe dans la goutte en (94,40)"
    ],
    "signature": "Bleu ciel tendre, une goutte brillante en guise de couronne.",
    "expression": "happy"
   },
   "tags": [
    "eau",
    "goutte",
    "pluie"
   ]
  },
  {
   "id": "leaf",
   "num": "006",
   "name": "Pousse",
   "family": "plante",
   "stage": 2,
   "evolvesFrom": "graine",
   "type": "Plante",
   "rarity": "rare",
   "flavor": "Pousse un peu plus chaque jour, à son rythme.",
   "lore": "Pousse a quitté sa graine pour montrer ses deux premières feuilles au monde. Elle tourne le visage vers la lumière dès que celle-ci apparaît. Chaque matin, elle est un tout petit peu plus grande que la veille.",
   "habitat": "jardin des nuées",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "graine",
      "level": 2
     },
     {
      "type": "days_followed_total",
      "n": 35
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#D6F6DC",
     "line": "#86D09A",
     "accent": "#4CC38A",
     "accent2": "#6FD9A4"
    },
    "appendages": [
     "fine tige verte #4CA86A de (100,42) à (102,22)",
     "deux feuilles : M102 24 Q114 12 126 22 Q114 32 102 24Z en #4CC38A et M100 28 Q88 14 76 24 Q88 34 100 28Z en #6FD9A4"
    ],
    "signature": "Vert menthe, une jeune pousse à deux feuilles au sommet.",
    "expression": "happy"
   },
   "tags": [
    "plante",
    "feuille",
    "croissance"
   ]
  },
  {
   "id": "night",
   "num": "007",
   "name": "Étoilou",
   "family": "nuit",
   "stage": 2,
   "evolvesFrom": "lunule",
   "type": "Nuit",
   "rarity": "rare",
   "flavor": "Veille sur les soirées calmes et compte les étoiles une à une.",
   "lore": "Étoilou apparaît quand le ciel passe au violet. Il fait le tour des fenêtres pour vérifier que tout est en ordre, puis s'assoit au bord d'un nuage. Il connaît le nom de toutes les étoiles, et en invente quand il manque d'idées.",
   "habitat": "col des étoiles",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "lunule",
      "level": 2
     },
     {
      "type": "evening_reviews_total",
      "n": 30
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#D3CCFF",
     "line": "#9A8BFF",
     "accent": "#FFC53D",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "quatre étoiles à huit branches qui flottent autour : jaune #FFC53D en (30,56) r7 et (172,48) r9 ; blanches en (160,86) r5 et (40,88) r4"
    ],
    "signature": "Violet doux, ciel de nuit en miniature.",
    "expression": "calm"
   },
   "tags": [
    "nuit",
    "étoiles",
    "soir"
   ]
  },
  {
   "id": "spark",
   "num": "008",
   "name": "Étincelle",
   "family": "eclair",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Éclair",
   "rarity": "rare",
   "flavor": "Pleine d'énergie, elle grandit à chaque étape.",
   "lore": "Étincelle est un petit nuage qui crépite d'électricité douce, comme un pull qu'on retire en hiver. Elle ne tient pas en place plus de trois secondes. Sa queue en zigzag trahit toujours sa bonne humeur.",
   "habitat": "col des orages tendres",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 4
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFF2B0",
     "line": "#E8B92E",
     "accent": "#FFB347",
     "accent2": "#FFC53D"
    },
    "appendages": [
     "queue en éclair sur la droite : M148 112 L178 96 L168 116 L192 112 L158 148 L166 124 Z",
     "taille réduite (échelle 0.78) au niveau 1"
    ],
    "signature": "Jaune beurre, joues orange #FFB347, queue en zigzag.",
    "expression": "happy"
   },
   "tags": [
    "énergie",
    "éclair",
    "vif"
   ]
  },
  {
   "id": "sun",
   "num": "009",
   "name": "Solaris",
   "family": "aube",
   "stage": 2,
   "evolvesFrom": "rayonnet",
   "type": "Soleil",
   "rarity": "epique",
   "flavor": "Réchauffe tout le ciel d'un seul sourire.",
   "lore": "Solaris est un nuage qui a décidé d'être un soleil, et le ciel lui a donné raison. Ses rayons dorés dessinent un demi-cercle chaleureux derrière lui. Là où il passe, les matins deviennent plus doux.",
   "habitat": "colline de l'aube",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "rayonnet",
      "level": 2
     },
     {
      "type": "days_followed_total",
      "n": 60
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFEDB8",
     "line": "#F2BE45",
     "accent": "#FFC53D",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "demi-couronne de rayons derrière le corps : traits arrondis #FFC53D épaisseur 7, de r=68 à r=86 autour de (100,98), angles -190° à 10° tous les 22°"
    ],
    "signature": "Dorure chaude, rayons en éventail uniquement derrière (jamais devant le visage).",
    "expression": "happy"
   },
   "tags": [
    "soleil",
    "chaleur",
    "aube"
   ]
  },
  {
   "id": "aurora",
   "num": "010",
   "name": "Aurore",
   "family": "aube",
   "stage": 3,
   "evolvesFrom": "sun",
   "type": "Arc-en-ciel",
   "rarity": "legendaire",
   "flavor": "Elle peint le ciel de toutes les couleurs quand le jour se lève.",
   "lore": "Aurore apparaît quand le chemin est accompli : son arc-en-ciel se déploie derrière elle comme un grand sourire. Ses ailes ne servent pas à voler mais à rappeler que le ciel entier est chez elle. Elle se pose rarement, et toujours pour féliciter quelqu'un.",
   "habitat": "arche des aurores",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "sun",
      "level": 3
     },
     {
      "type": "goal_reached"
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#F6D77A",
     "accent": "#FF8FA6",
     "accent2": "#7DE0C5"
    },
    "appendages": [
     "deux grandes ailes : ellipses rx 16 ry 27 en (28,102) et (172,102), inclinées de -25° et +25°",
     "triple arc-en-ciel derrière : #FF8FA6, #FFC53D, #7DE0C5, de (30,92) à (170,92), sommet vers y=-18",
     "halo doré #FFE9A8 (r=74, opacité .5) derrière le corps"
    ],
    "signature": "Corps blanc contour doré, arc-en-ciel plein cadre : c'est la seule créature à avoir les trois arcs.",
    "expression": "cheer"
   },
   "tags": [
    "légendaire",
    "arc-en-ciel",
    "objectif",
    "ailes"
   ]
  },
  {
   "id": "cumulet",
   "num": "011",
   "name": "Cumulet",
   "family": "cumulus",
   "stage": 2,
   "evolvesFrom": "base",
   "type": "Air",
   "rarity": "rare",
   "flavor": "Il a pris de la hauteur, mais il reste doux comme avant.",
   "lore": "Quand Souffle prend de l'assurance, il gonfle de deux ou trois bosses et devient Cumulet. Il aime se hisser sur la pointe de ses nuages pour voir plus loin. Les petits nuages du coin viennent s'asseoir sur ses épaules.",
   "habitat": "plateau des cumulus",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "base",
      "level": 2
     },
     {
      "type": "days_followed_total",
      "n": 33
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#B7CCE8",
     "accent": "#FF9FB5",
     "accent2": "#DDEBFA"
    },
    "appendages": [
     "deux bosses de cumulus supplémentaires sur le dessus : cercles r=18 en (76,50) et r=15 en (126,54)",
     "bras un peu plus longs (ellipses rx 12 ry 8)"
    ],
    "signature": "Dessous du corps teinté bleu pâle #DDEBFA, comme un ciel d'altitude.",
    "expression": "happy"
   },
   "tags": [
    "évolution",
    "air",
    "grandir"
   ]
  },
  {
   "id": "cumulon",
   "num": "012",
   "name": "Cumulon",
   "family": "cumulus",
   "stage": 3,
   "evolvesFrom": "cumulet",
   "type": "Air",
   "rarity": "legendaire",
   "flavor": "Un grand nuage tranquille qui abrite tous les autres.",
   "lore": "Cumulon est le grand cumulus des jours parfaits, celui qu'on voit de très loin et qui n'a jamais fait peur à personne. Sous son ombre fraîche, toutes les créatures du Nuagédex viennent se reposer. On dit qu'il remarque chacune d'elles, même la plus petite.",
   "habitat": "plateau des cumulus",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "cumulet",
      "level": 3
     },
     {
      "type": "collection_count",
      "n": 40
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#A9C4E6",
     "accent": "#FF9FB5",
     "accent2": "#FFE9A8"
    },
    "appendages": [
     "couronne de trois lobes empilés au-dessus de la tête : cercles r=22 en (100,34), r=16 en (72,42), r=16 en (128,42)",
     "halo doré #FFE9A8 (opacité .5, r=60) derrière le sommet",
     "bras ouverts en V, rotation ±55°, comme pour accueillir"
    ],
    "signature": "Une minuscule étoile de lumière (#FFE9A8) posée sur le lobe central ; c'est le plus grand gabarit de la collection.",
    "expression": "calm"
   },
   "tags": [
    "légendaire",
    "grand",
    "abri",
    "collection"
   ]
  },
  {
   "id": "rayonnet",
   "num": "013",
   "name": "Rayonnet",
   "family": "aube",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Soleil",
   "rarity": "commun",
   "flavor": "Le premier rayon du matin, encore un peu endormi.",
   "lore": "Rayonnet naît quand le ciel passe du gris au rose. Il est tout petit, mais il éclaire déjà son coin de ciel avec beaucoup de sérieux. Il rêve de devenir un vrai soleil.",
   "habitat": "colline de l'aube",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 3
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFF7E0",
     "line": "#F6D77A",
     "accent": "#FFC53D",
     "accent2": "#FFB7A8"
    },
    "appendages": [
     "trois petits rayons arrondis en éventail au sommet : traits #FFC53D épaisseur 6 de (84,44) à (78,30), (100,38) à (100,24), (116,44) à (122,30)",
     "échelle 0.78 au niveau 1"
    ],
    "signature": "Crème dorée, une pointe de rose abricot #FFB7A8 sur les joues.",
    "expression": "sleepy"
   },
   "tags": [
    "aube",
    "matin",
    "petit"
   ]
  },
  {
   "id": "eclairon",
   "num": "014",
   "name": "Éclairon",
   "family": "eclair",
   "stage": 2,
   "evolvesFrom": "spark",
   "type": "Éclair",
   "rarity": "epique",
   "flavor": "Un éclair sur le front, et l'air d'avoir tout compris.",
   "lore": "Quand Étincelle prend de l'assurance, un éclair doré apparaît sur son front : c'est Éclairon. Il carbure aux bonnes idées et aux petites victoires. Ses tourbillons d'énergie font frisotter les nuages voisins.",
   "habitat": "col des orages tendres",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "spark",
      "level": 2
     },
     {
      "type": "days_followed_total",
      "n": 85
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFF2B0",
     "line": "#E8B92E",
     "accent": "#FFC53D",
     "accent2": "#D99A00"
    },
    "appendages": [
     "queue en éclair identique à Étincelle",
     "éclair doré sur le front : M101 50 L92 66 L100 66 L96 80 L109 62 L101 62 Z, #FFC53D contour #D99A00 épaisseur 2",
     "échelle 0.9"
    ],
    "signature": "Le même jaune qu'Étincelle, avec un éclair sur le front.",
    "expression": "happy"
   },
   "tags": [
    "évolution",
    "énergie",
    "éclair"
   ]
  },
  {
   "id": "foudroyant",
   "num": "015",
   "name": "Foudroyant",
   "family": "eclair",
   "stage": 3,
   "evolvesFrom": "eclairon",
   "type": "Éclair",
   "rarity": "legendaire",
   "flavor": "Il porte la lumière d'un orage heureux.",
   "lore": "Foudroyant est l'orage tel qu'il devrait toujours être : lumineux, chaleureux, sans le moindre grondement. Son aura dorée éclaire le ciel jusqu'au soir. Les étoiles filantes viennent s'y mirer en passant.",
   "habitat": "col des orages tendres",
   "unlock": {
    "any": [
     {
      "type": "streak_followed_days",
      "n": 30
     },
     {
      "type": "cravings_resisted_total",
      "n": 250
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFF2B0",
     "line": "#E8B92E",
     "accent": "#FFC53D",
     "accent2": "#FFE27A"
    },
    "appendages": [
     "queue en éclair et éclair sur le front comme Éclairon",
     "aura ronde #FFE27A (r=76, opacité .45) derrière le corps",
     "trois étoiles flottantes : jaune #FFC53D en (26,60) r8 et (176,56) r6, blanche en (30,130) r5",
     "échelle 1.0"
    ],
    "signature": "Aura dorée pleine : le seul nuage de la lignée qui rayonne autour de lui.",
    "expression": "cheer"
   },
   "tags": [
    "légendaire",
    "aura",
    "énergie"
   ]
  },
  {
   "id": "lunule",
   "num": "016",
   "name": "Lunule",
   "family": "nuit",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Nuit",
   "rarity": "commun",
   "flavor": "Un croissant sur l'oreille, un bâillement toujours prêt.",
   "lore": "Lunule naît à l'heure où le ciel bleuit. Elle porte un petit croissant de lune comme on porte une barrette. Elle ne dort jamais vraiment : elle somnole en gardant un œil sur les étoiles.",
   "habitat": "col des étoiles",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 8
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#E3DEFF",
     "line": "#A99BFF",
     "accent": "#FFC53D",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "petit croissant de lune #FFC53D posé sur le côté droit de la tête : cercle r=12 en (132,48), évidé par un cercle décalé de (4,-3)",
     "une étoile blanche r=3 à (150,66)",
     "échelle 0.78"
    ],
    "signature": "Lavande très pâle, croissant doré, paupières lourdes.",
    "expression": "sleepy"
   },
   "tags": [
    "nuit",
    "lune",
    "sommeil"
   ]
  },
  {
   "id": "constellou",
   "num": "017",
   "name": "Constellou",
   "family": "nuit",
   "stage": 3,
   "evolvesFrom": "night",
   "type": "Étoile",
   "rarity": "legendaire",
   "flavor": "Il relie les étoiles entre elles pour faire de jolis dessins.",
   "lore": "Constellou trace des dessins dans le ciel en reliant les étoiles par des fils d'argent. Chaque soir, il en invente un nouveau : un lapin, un bateau, un sourire. On dit que les plus belles nuits sont celles où il a pris son temps.",
   "habitat": "col des étoiles",
   "unlock": {
    "any": [
     {
      "type": "streak_followed_days",
      "n": 60
     },
     {
      "type": "evening_reviews_total",
      "n": 100
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#CFC6FF",
     "line": "#8D7DFA",
     "accent": "#FFD76A",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "arc de sept étoiles reliées par des fils fins blancs qui dessine une constellation au-dessus de la tête (tailles 4 à 9, du (40,70) au (160,70) en passant par y=20)",
     "deux petites étoiles qui tournent comme des satellites autour des épaules",
     "queue de comète douce à gauche, dégradé blanc vers transparent"
    ],
    "signature": "Violet nuit profonde, étoiles dorées et blanches : le plus constellé de tous.",
    "expression": "calm"
   },
   "tags": [
    "légendaire",
    "étoiles",
    "nuit",
    "série"
   ]
  },
  {
   "id": "matouage",
   "num": "018",
   "name": "Matouage",
   "family": "brume",
   "stage": 2,
   "evolvesFrom": "cat",
   "type": "Brume",
   "rarity": "commun",
   "flavor": "Un gros matou de brume qui ronronne en grand.",
   "lore": "Matouage a grandi dans le brouillard du matin, et ça se voit : il est rond, moelleux, impossible à presser. Il ronronne si fort que les nuages alentour vibrent un peu. Il choisit toujours le coin le plus calme pour s'allonger.",
   "habitat": "vallée de brume",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "cat",
      "level": 2
     },
     {
      "type": "breathing_sessions_total",
      "n": 30
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#E8E5F7",
     "line": "#B8B2DA",
     "accent": "#FF9FB5",
     "accent2": "#CFC9EE"
    },
    "appendages": [
     "oreilles plus grandes que Minouage (+20 %), avec un petit pinceau de poils couleur line au bout",
     "grosses joues en touffes de brume : cercles r=10 en (50,118) et (150,118)",
     "queue en panache de brume enroulée à droite (arc épais r=14)"
    ],
    "signature": "Même lavande que Minouage mais plus rond, avec les joues touffues.",
    "expression": "calm"
   },
   "tags": [
    "félin",
    "brume",
    "évolution"
   ]
  },
  {
   "id": "sphinuage",
   "num": "019",
   "name": "Sphinuage",
   "family": "brume",
   "stage": 3,
   "evolvesFrom": "matouage",
   "type": "Brume",
   "rarity": "epique",
   "flavor": "Veille sur la vallée, immobile et paisible.",
   "lore": "Sphinuage se couche au bord de la vallée de brume et regarde le jour passer sans jamais s'impatienter. On croit qu'il garde un grand secret ; en vérité, il pense à une très bonne sieste. Les voyageurs fatigués le trouvent rassurant.",
   "habitat": "vallée de brume",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "matouage",
      "level": 3
     },
     {
      "type": "days_followed_total",
      "n": 85
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#DAD6F3",
     "line": "#A9A2D6",
     "accent": "#FF9FB5",
     "accent2": "#8E86C9"
    },
    "appendages": [
     "posture couchée : deux pattes avant tendues devant, ellipses rx 14 ry 9 en (84,150) et (116,150)",
     "collerette de brume : sept petits lobes (cercles r=11) autour de la tête",
     "oreilles dressées pointues (comme Minouage, +30 %)",
     "queue lovée contre le flanc droit"
    ],
    "signature": "Petit croissant clair #FFFFFF sur le front, comme un bijou de brume ; regard très serein.",
    "expression": "calm"
   },
   "tags": [
    "félin",
    "brume",
    "sage"
   ]
  },
  {
   "id": "lievrage",
   "num": "020",
   "name": "Lièvrage",
   "family": "vent",
   "stage": 2,
   "evolvesFrom": "bunny",
   "type": "Vent",
   "rarity": "commun",
   "flavor": "Si rapide qu'il laisse une brise derrière lui.",
   "lore": "Lièvrage ne marche jamais, il bondit de nuage en nuage en laissant une brise parfumée derrière lui. Les petits tourbillons qu'il crée font rire les feuilles. Il est toujours le premier à savoir d'où vient le vent.",
   "habitat": "pré des brises",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "bunny",
      "level": 2
     },
     {
      "type": "cravings_resisted_total",
      "n": 70
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#BFD3EC",
     "accent": "#FF9FB5",
     "accent2": "#A5D8FF"
    },
    "appendages": [
     "oreilles plus longues, un peu repliées vers l'arrière : ellipses rx 9 ry 30, rotation ±20°",
     "pattes arrière en arc : ellipses rx 14 ry 8 en (70,146) et (130,146)",
     "petite queue pompon blanche en (156,138)"
    ],
    "signature": "Deux traînées de vent bleu clair #A5D8FF derrière lui.",
    "expression": "cheer"
   },
   "tags": [
    "lièvre",
    "vent",
    "vitesse",
    "évolution"
   ]
  },
  {
   "id": "alizelan",
   "num": "021",
   "name": "Alizélan",
   "family": "vent",
   "stage": 3,
   "evolvesFrom": "lievrage",
   "type": "Vent",
   "rarity": "epique",
   "flavor": "Il file avec les alizés et ne fait jamais de bruit.",
   "lore": "Alizélan court sur les vents réguliers qui traversent l'océan du ciel. Ses longues oreilles se terminent en rubans qui dessinent des routes lumineuses. Les voyageurs disent qu'il connaît toujours le chemin le plus doux.",
   "habitat": "sommet des alizés",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "lievrage",
      "level": 3
     },
     {
      "type": "streak_followed_days",
      "n": 21
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#F4FAFF",
     "line": "#9FC4EA",
     "accent": "#A5D8FF",
     "accent2": "#7DE0C5"
    },
    "appendages": [
     "oreilles très longues qui se terminent en rubans de vent ondulants (traits courbes #A5D8FF, 40 px de long)",
     "écharpe de vent flottante autour du cou : trois spirales fines #7DE0C5",
     "pattes fines et allongées"
    ],
    "signature": "Corps presque blanc, tout en rubans bleus et menthe.",
    "expression": "happy"
   },
   "tags": [
    "vent",
    "rubans",
    "alizés",
    "évolution"
   ]
  },
  {
   "id": "pelotou",
   "num": "022",
   "name": "Pelotou",
   "family": "calin",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Câlin",
   "rarity": "commun",
   "flavor": "Une petite pelote qui se serre dans ses propres bras.",
   "lore": "Pelotou se roule en boule dès que le ciel se rafraîchit. Il n'est pas timide, il fait simplement des câlins à tout ce qui bouge, en commençant par lui-même. Une fois lové, il est presque impossible de le faire sortir de sa boule.",
   "habitat": "creux des cumulus",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 2
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FBEBDD",
     "line": "#E3C3A4",
     "accent": "#FF9FB5",
     "accent2": "#F3C9A6"
    },
    "appendages": [
     "deux minuscules oreilles rondes r=8 en (72,56) et (128,56)",
     "bras croisés sur le ventre : deux ellipses en X, rotation ±35°",
     "échelle 0.78"
    ],
    "signature": "Crème pêche, bras serrés : la seule créature dont les bras sont toujours croisés.",
    "expression": "comfort"
   },
   "tags": [
    "câlin",
    "petit",
    "boule"
   ]
  },
  {
   "id": "edredon",
   "num": "023",
   "name": "Édredon",
   "family": "calin",
   "stage": 3,
   "evolvesFrom": "bear",
   "type": "Câlin",
   "rarity": "epique",
   "flavor": "Chaud comme un édredon, doux comme un soupir.",
   "lore": "Édredon est le grand câlin du ciel, enveloppé dans un duvet matelassé qu'il partage volontiers. Quand il s'assoit, les nuages voisins s'appuient contre lui sans se poser de questions. On s'endort toujours mieux à côté d'Édredon.",
   "habitat": "creux des cumulus",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "bear",
      "level": 3
     },
     {
      "type": "cravings_resisted_total",
      "n": 150
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFF1E3",
     "line": "#DDB38A",
     "accent": "#F7C6D3",
     "accent2": "#E8B79A"
    },
    "appendages": [
     "grandes oreilles rondes r=15 en (66,54) et (134,54)",
     "édredon matelassé drapé sur le dos et les épaules : rectangle arrondi rose pâle #F7C6D3 avec six points de couture en croix",
     "museau #B98A62 comme Nounouage"
    ],
    "signature": "Couverture rose matelassée sur les épaules ; le plus enveloppant des câlins.",
    "expression": "comfort"
   },
   "tags": [
    "câlin",
    "douillet",
    "sommeil"
   ]
  },
  {
   "id": "rosee",
   "num": "024",
   "name": "Rosée",
   "family": "pluie",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Pluie",
   "rarity": "commun",
   "flavor": "Elle brille au petit matin comme si elle venait de naître.",
   "lore": "Rosée apparaît à l'aube, quand l'herbe est encore fraîche. Elle porte trois perles d'eau sur la tête et fait très attention de ne jamais les renverser. Quand le soleil monte, elle s'amuse à les faire briller.",
   "habitat": "lac de rosée",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 12
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#EAF7FF",
     "line": "#A9D6F2",
     "accent": "#7DB8EA",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "trois perles de rosée posées sur le dessus : cercles r=5, 6, 5 en (82,50), (102,44), (122,52), reflet blanc sur chacune",
     "échelle 0.78"
    ],
    "signature": "Bleu glacier très pâle, perles d'eau cristallines.",
    "expression": "happy"
   },
   "tags": [
    "eau",
    "rosée",
    "matin"
   ]
  },
  {
   "id": "ondee",
   "num": "025",
   "name": "Ondée",
   "family": "pluie",
   "stage": 3,
   "evolvesFrom": "drop",
   "type": "Pluie",
   "rarity": "epique",
   "flavor": "Elle fait tomber une pluie fine et chantante.",
   "lore": "Ondée ne fait jamais d'orage : ses averses sont régulières, parfumées, presque musicales. Là où elle passe, des jardins entiers se réveillent. Elle chante en tombant, un peu faux, mais de tout son cœur.",
   "habitat": "jardin des nuées",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "drop",
      "level": 3
     },
     {
      "type": "days_under_budget_total",
      "n": 80
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#B5DBFB",
     "line": "#6FA8E3",
     "accent": "#4DA3FF",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "trio de gouttes en éventail au sommet : grosse au centre (comme Gouttelette) et deux plus petites inclinées de ±25°",
     "deux gouttes qui tombent doucement sous les bras, en (40,150) et (160,150)",
     "reflets blancs en forme de virgule dans chaque goutte"
    ],
    "signature": "Bleu un peu plus profond que Gouttelette, trois gouttes au lieu d'une.",
    "expression": "cheer"
   },
   "tags": [
    "pluie",
    "chant",
    "jardin",
    "évolution"
   ]
  },
  {
   "id": "graine",
   "num": "026",
   "name": "Graine",
   "family": "plante",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Plante",
   "rarity": "commun",
   "flavor": "Elle attend le bon moment pour pousser, sans se presser.",
   "lore": "Graine dort sous un petit toit de mousse, au creux d'un nuage tiède. Elle écoute la pluie en rêvant à tout ce qu'elle deviendra. Quand elle se sent prête, elle se met doucement à germer.",
   "habitat": "jardin des nuées",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 4
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#EAF8E4",
     "line": "#A9D9A0",
     "accent": "#B98A62",
     "accent2": "#6FD9A4"
    },
    "appendages": [
     "petite graine ailée posée sur la tête : ellipse brune #B98A62 rx 7 ry 10 en (100,40), avec deux fines ailes vertes #6FD9A4",
     "échelle 0.78"
    ],
    "signature": "Vert amande très pâle, graine brune au sommet.",
    "expression": "sleepy"
   },
   "tags": [
    "plante",
    "graine",
    "patience"
   ]
  },
  {
   "id": "canopee",
   "num": "027",
   "name": "Canopée",
   "family": "plante",
   "stage": 3,
   "evolvesFrom": "leaf",
   "type": "Plante",
   "rarity": "epique",
   "flavor": "Un feuillage à elle toute seule, et des oiseaux invisibles qui chantent.",
   "lore": "Canopée est devenue un arbre de nuage : ses feuilles filtrent la lumière en petites taches dansantes. Les autres créatures aiment se mettre à son ombre, surtout les jours de grand soleil. Elle respire profondément, et tout le jardin respire avec elle.",
   "habitat": "forêt de brouillard",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "leaf",
      "level": 3
     },
     {
      "type": "cigarettes_avoided_total",
      "n": 1300
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#CFF2D3",
     "line": "#6FBF86",
     "accent": "#4CC38A",
     "accent2": "#FF9FB5"
    },
    "appendages": [
     "couronne de cinq grandes feuilles en éventail au sommet : ellipses rx 14 ry 26, rotations -50°, -25°, 0°, +25°, +50°, vert #4CC38A et #6FD9A4 en alternance",
     "petite liane enroulée autour du bras gauche",
     "deux fleurs minuscules roses #FF9FB5 (r=4) dans le feuillage"
    ],
    "signature": "Le plus fourni des feuillages : un vrai petit arbre.",
    "expression": "happy"
   },
   "tags": [
    "plante",
    "arbre",
    "ombre",
    "évolution"
   ]
  },
  {
   "id": "givrelet",
   "num": "028",
   "name": "Givrelet",
   "family": "givre",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Givre",
   "rarity": "commun",
   "flavor": "Elle scintille un peu quand on lui souhaite bonne journée.",
   "lore": "Givrelet naît sur les vitres des matins d'hiver, quand l'air est vif et clair. Elle est toute légère, toute pailletée, et elle ne fond jamais, même au soleil. Elle adore souffler de petits flocons sur les doigts qu'on lui tend.",
   "habitat": "falaise de givre",
   "unlock": {
    "all": [
     {
      "type": "days_under_budget_total",
      "n": 16
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#F0FAFF",
     "line": "#A9DDF2",
     "accent": "#FFFFFF",
     "accent2": "#7FCBEA"
    },
    "appendages": [
     "deux cristaux de givre en flocon stylisé (étoile à six branches r=7) sur le front et la joue gauche",
     "fines franges de givre sous le corps",
     "échelle 0.78"
    ],
    "signature": "Blanc bleuté pailleté, texture givre.",
    "expression": "happy"
   },
   "tags": [
    "givre",
    "hiver",
    "scintille"
   ]
  },
  {
   "id": "frimas",
   "num": "029",
   "name": "Frimas",
   "family": "givre",
   "stage": 2,
   "evolvesFrom": "givrelet",
   "type": "Givre",
   "rarity": "commun",
   "flavor": "Il dessine des fougères de glace sur toutes les vitres.",
   "lore": "Frimas passe les nuits d'hiver à dessiner des fougères de givre sur les fenêtres. Il le fait avec une application incroyable, la langue un peu sortie. Le matin, il regarde son œuvre avec fierté.",
   "habitat": "falaise de givre",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "givrelet",
      "level": 2
     },
     {
      "type": "days_under_budget_total",
      "n": 40
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#E4F5FF",
     "line": "#8FD0EC",
     "accent": "#FFFFFF",
     "accent2": "#B9E8FA"
    },
    "appendages": [
     "bonnet de givre : franges de petites aiguilles de glace (triangles étroits) bordant le haut du corps",
     "cristaux plus grands (étoile à six branches r=11) en (60,60) et (140,64)",
     "échelle 0.9"
    ],
    "signature": "Même bleu que Givrelet, mais plus saturé et couronné d'aiguilles de glace.",
    "expression": "happy"
   },
   "tags": [
    "givre",
    "hiver",
    "évolution"
   ]
  },
  {
   "id": "banquise",
   "num": "030",
   "name": "Banquise",
   "family": "givre",
   "stage": 3,
   "evolvesFrom": "frimas",
   "type": "Givre",
   "rarity": "epique",
   "flavor": "Large, calme et lumineuse comme un morceau de ciel gelé.",
   "lore": "Banquise flotte tranquillement sur les mers d'air froid, portant ses cristaux comme une couronne. Elle abrite sous sa glace plein de petits nuages qui jouent à cache-cache. Rien ne la presse, même pas la fonte des neiges.",
   "habitat": "falaise de givre",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "frimas",
      "level": 3
     },
     {
      "type": "days_followed_total",
      "n": 90
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#DDF2FF",
     "line": "#7BBEE0",
     "accent": "#FFFFFF",
     "accent2": "#A5E3F5"
    },
    "appendages": [
     "large socle de glace plat sous le corps : rectangle arrondi bleu pâle translucide de 130 px de large",
     "trois pics de cristal bleu clair au sommet : triangles arrondis de hauteurs 30, 40 et 30",
     "arcs fins turquoise #A5E3F5 derrière, comme une aurore froide"
    ],
    "signature": "Un socle de glace : c'est la seule créature posée sur un support plat.",
    "expression": "calm"
   },
   "tags": [
    "givre",
    "glace",
    "calme",
    "évolution"
   ]
  },
  {
   "id": "ecumette",
   "num": "031",
   "name": "Écumette",
   "family": "mer",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Océan",
   "rarity": "commun",
   "flavor": "Elle sent le grand large, même au fond d'un jardin.",
   "lore": "Écumette est un nuage de crêtes de vagues, né quand le vent de mer rencontre l'air tiède. Elle sautille en faisant des bulles qui éclatent en petits rires. Elle garde toujours un grain de sel sur le bout du nez.",
   "habitat": "mer de nuages",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 28
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#E4F8FA",
     "line": "#8FD6DB",
     "accent": "#3FB8C9",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "petite crête d'écume sur la tête : trois bulles r=7, 9 et 6 en (88,42), (102,36), (116,44)",
     "deux petits arcs turquoise #3FB8C9 sur le corps, comme des reflets d'eau",
     "échelle 0.78"
    ],
    "signature": "Turquoise très clair, bulles d'écume.",
    "expression": "happy"
   },
   "tags": [
    "mer",
    "écume",
    "bulles"
   ]
  },
  {
   "id": "embrun",
   "num": "032",
   "name": "Embrun",
   "family": "mer",
   "stage": 2,
   "evolvesFrom": "ecumette",
   "type": "Océan",
   "rarity": "rare",
   "flavor": "Il rebondit sur les vagues d'air comme sur un trampoline.",
   "lore": "Embrun saute d'une crête de nuage à l'autre en dessinant de jolis arcs. Il laisse derrière lui une fine bruine qui sent la mer. On l'entend rire avant de le voir.",
   "habitat": "mer de nuages",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "ecumette",
      "level": 2
     },
     {
      "type": "breathing_sessions_total",
      "n": 70
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#D4F1F5",
     "line": "#6CC3CF",
     "accent": "#3FB8C9",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "nageoire dorsale arrondie au sommet : courbe de 24 px de haut",
     "queue en croissant à deux lobes vers la droite",
     "nageoires pectorales en forme de gouttes à la place des bras"
    ],
    "signature": "Silhouette de dauphin joueur, sourire un peu plus large que les autres.",
    "expression": "cheer"
   },
   "tags": [
    "mer",
    "dauphin",
    "saut",
    "évolution"
   ]
  },
  {
   "id": "baleinuage",
   "num": "033",
   "name": "Baleinuage",
   "family": "mer",
   "stage": 3,
   "evolvesFrom": "embrun",
   "type": "Océan",
   "rarity": "legendaire",
   "flavor": "Elle respire lentement, et tout le ciel respire avec elle.",
   "lore": "Baleinuage traverse les mers de nuages en prenant tout son temps. Sa respiration profonde et régulière berce les petits nuages qui la suivent. Quand elle chante, on jurerait entendre la mer elle-même.",
   "habitat": "mer de nuages",
   "unlock": {
    "any": [
     {
      "type": "breathing_sessions_total",
      "n": 120
     },
     {
      "type": "cigarettes_avoided_total",
      "n": 2000
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#C6EAF0",
     "line": "#5FB4C6",
     "accent": "#3FB8C9",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "silhouette allongée de baleine : queue relevée à gauche (deux lobes de 36 px), grande nageoire pectorale à droite",
     "jet en éventail au sommet : arc de trois gouttes #FFFFFF",
     "ventre rayé de trois sillons clairs en arcs"
    ],
    "signature": "La seule créature allongée horizontalement : un nuage qui nage.",
    "expression": "calm"
   },
   "tags": [
    "légendaire",
    "mer",
    "baleine",
    "respiration"
   ]
  },
  {
   "id": "soirette",
   "num": "034",
   "name": "Soirette",
   "family": "couchant",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Crépuscule",
   "rarity": "commun",
   "flavor": "Elle rosit doucement quand la journée se termine.",
   "lore": "Soirette apparaît juste après le goûter du ciel, quand tout devient rose et orangé. Elle aime les fins de journée calmes et les chuchotements. Elle est certaine que le soir est la meilleure heure.",
   "habitat": "colline du couchant",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 15
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFEBE3",
     "line": "#F5B9A2",
     "accent": "#FF9FB5",
     "accent2": "#FFC9A8"
    },
    "appendages": [
     "bas du corps teinté pêche #FFC9A8 en dégradé vertical",
     "petite étoile du soir blanche r=5 sur le front",
     "échelle 0.78"
    ],
    "signature": "Dégradé rose-pêche : lueur de couchant, jamais de rouge vif.",
    "expression": "calm"
   },
   "tags": [
    "soir",
    "rose",
    "couchant"
   ]
  },
  {
   "id": "vesperine",
   "num": "035",
   "name": "Vespérine",
   "family": "couchant",
   "stage": 2,
   "evolvesFrom": "soirette",
   "type": "Crépuscule",
   "rarity": "commun",
   "flavor": "Elle pose une lueur rose sur toutes les fenêtres du soir.",
   "lore": "Vespérine passe de nuage en nuage à la tombée du jour pour y poser une lueur rose, comme on pose une petite lampe. Elle chantonne en le faisant. Quand elle a fini, le ciel entier ressemble à un bonbon.",
   "habitat": "colline du couchant",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "soirette",
      "level": 2
     },
     {
      "type": "evening_reviews_total",
      "n": 58
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFD9D0",
     "line": "#EFA59A",
     "accent": "#E58FB0",
     "accent2": "#FFC9A8"
    },
    "appendages": [
     "longue écharpe de lueur : bande dégradé rose-orangé enroulée autour du cou, un bout flottant à droite (40 px)",
     "deux petites étoiles blanches r=4 sur la joue gauche",
     "échelle 0.9"
    ],
    "signature": "Rose plus soutenu que Soirette, écharpe de lueur.",
    "expression": "happy"
   },
   "tags": [
    "soir",
    "évolution",
    "lumière douce"
   ]
  },
  {
   "id": "crepuscule",
   "num": "036",
   "name": "Crépuscule",
   "family": "couchant",
   "stage": 3,
   "evolvesFrom": "vesperine",
   "type": "Crépuscule",
   "rarity": "rare",
   "flavor": "Elle tire le rideau du jour avec beaucoup de tendresse.",
   "lore": "Crépuscule tisse la frontière entre le jour et la nuit avec des fils de rose, d'orange et de violet. Elle prend son temps, car aucune journée ne mérite de finir trop vite. À son passage, les bruits s'adoucissent.",
   "habitat": "colline du couchant",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "vesperine",
      "level": 3
     },
     {
      "type": "evening_reviews_total",
      "n": 70
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#F8CBD8",
     "line": "#C98DB8",
     "accent": "#8E7CFF",
     "accent2": "#FFC53D"
    },
    "appendages": [
     "voile de nuit violet #8E7CFF (opacité .7) qui descend des épaules, parsemé de petites étoiles jaunes",
     "dégradé sur le corps : violet pâle en haut, pêche en bas",
     "croissant de lune #FFC53D (r=10) sur le côté droit"
    ],
    "signature": "Le jour qui devient nuit : moitié pêche, moitié violet.",
    "expression": "calm"
   },
   "tags": [
    "soir",
    "nuit",
    "transition",
    "évolution"
   ]
  },
  {
   "id": "bullette",
   "num": "037",
   "name": "Bullette",
   "family": "bulle",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Air",
   "rarity": "commun",
   "flavor": "Elle gonfle, elle dégonfle, et elle adore ça.",
   "lore": "Bullette respire comme on joue : en prenant de grandes inspirations qui la font gonfler, puis un long soupir qui la fait redescendre. Autour d'elle, de petites bulles dansent, chacune enfermant un instant de calme. Elle apprend à tous ceux qu'elle croise à respirer au même rythme.",
   "habitat": "pré des brises",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 20
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#F2FBFF",
     "line": "#B9DDF2",
     "accent": "#BFE8FF",
     "accent2": "#FFC9E6"
    },
    "appendages": [
     "petite bulle de savon flottante au-dessus de la tête : cercle r=10, contour fin #BFE8FF, reflet blanc",
     "corps légèrement plus rond et plus gonflé",
     "échelle 0.78"
    ],
    "signature": "Blanc nacré, une bulle iridescente qui monte et descend avec la respiration.",
    "expression": "calm"
   },
   "tags": [
    "respiration",
    "bulle",
    "calme"
   ]
  },
  {
   "id": "irisee",
   "num": "038",
   "name": "Irisée",
   "family": "bulle",
   "stage": 2,
   "evolvesFrom": "bullette",
   "type": "Air",
   "rarity": "rare",
   "flavor": "Elle change de couleur selon sa respiration.",
   "lore": "Irisée vit à l'intérieur d'une grande bulle qui reflète tout l'arc-en-ciel. Quand elle inspire, la bulle s'agrandit ; quand elle expire, elle se teinte de rose. Les nuages qui la regardent respirent plus lentement sans s'en rendre compte.",
   "habitat": "pré des brises",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "bullette",
      "level": 2
     },
     {
      "type": "breathing_sessions_total",
      "n": 80
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#F6F2FF",
     "line": "#C4B8F0",
     "accent": "#BFE8FF",
     "accent2": "#FFC9E6"
    },
    "appendages": [
     "bulle iridescente translucide qui entoure tout le corps : cercle r=84, dégradé #BFE8FF vers #FFC9E6 à opacité .25, contour fin",
     "trois petites bulles satellites r=6, 8 et 5 autour",
     "échelle 0.9"
    ],
    "signature": "Reflets nacrés rose et bleu : la seule créature entourée d'une bulle.",
    "expression": "calm"
   },
   "tags": [
    "respiration",
    "bulle",
    "arc-en-ciel",
    "évolution"
   ]
  },
  {
   "id": "plumet",
   "num": "039",
   "name": "Plumet",
   "family": "plume",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Vent",
   "rarity": "commun",
   "flavor": "Plus léger qu'une plume, plus joyeux qu'un moineau.",
   "lore": "Plumet n'est pas tout à fait un oiseau, pas tout à fait un nuage, et ça lui va très bien. Il se laisse porter par les courants tièdes et fait des cabrioles sans raison. Ses plumes s'envolent parfois, et on en retrouve dans les rêves.",
   "habitat": "sommet des alizés",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 30
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#CBD9EE",
     "accent": "#A5D8FF",
     "accent2": "#FFC53D"
    },
    "appendages": [
     "aigrette de trois plumes au sommet de la tête : ellipses rx 5 ry 16, rotations -20°, 0° et +20°, bleu clair #A5D8FF",
     "deux mini-ailes à la place des bras : ellipses rx 12 ry 7",
     "pas de bec : le visage reste celui d'un nuage",
     "échelle 0.78"
    ],
    "signature": "Petit éventail de plumes bleues sur le crâne.",
    "expression": "happy"
   },
   "tags": [
    "plume",
    "oiseau",
    "vent",
    "léger"
   ]
  },
  {
   "id": "envol",
   "num": "040",
   "name": "Envol",
   "family": "plume",
   "stage": 2,
   "evolvesFrom": "plumet",
   "type": "Vent",
   "rarity": "rare",
   "flavor": "Il a enfin déployé ses ailes, et il en est très fier.",
   "lore": "Envol, c'est le jour où l'on découvre qu'on sait voler. Il décrit de grands cercles au-dessus des vallées pour le plaisir de sentir l'air frais sur ses ailes. Il revient toujours poser une plume sur ceux qui ont besoin d'un petit coup de courage.",
   "habitat": "sommet des alizés",
   "unlock": {
    "all": [
     {
      "type": "evolution_of",
      "creature": "plumet",
      "level": 2
     },
     {
      "type": "cigarettes_avoided_total",
      "n": 1300
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#B3CDEA",
     "accent": "#A5D8FF",
     "accent2": "#FFC53D"
    },
    "appendages": [
     "grandes ailes déployées : ellipses rx 20 ry 34 en (34,104) et (166,104), inclinées de ±30°, trois plumes terminales chacune",
     "queue en éventail de trois plumes à droite",
     "aigrette de plumes plus fournie (cinq plumes)"
    ],
    "signature": "Ailes bien plus grandes que celles d'Aurore, à plumes nettes.",
    "expression": "cheer"
   },
   "tags": [
    "plume",
    "vol",
    "courage",
    "évolution"
   ]
  },
  {
   "id": "moutonnet",
   "num": "041",
   "name": "Moutonnet",
   "family": "moutonnet",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Câlin",
   "rarity": "commun",
   "flavor": "On le compte pour s'endormir, et il adore ça.",
   "lore": "Moutonnet est le plus doux de tous les nuages moutonneux. Il se laisse compter par ceux qui cherchent le sommeil, et il fait semblant d'être surpris à chaque fois. Sa laine sent l'herbe fraîche.",
   "habitat": "prairie d'azur",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 20
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFFFFF",
     "line": "#D7DAEE",
     "accent": "#FF9FB5",
     "accent2": "#F7E3CF"
    },
    "appendages": [
     "toison bouclée : sept petits cercles r=9 en frange sur le front et les flancs",
     "deux oreilles tombantes : ellipses rx 10 ry 16, rotation ±70°, en (58,92) et (142,92)",
     "visage ovale crème #F7E3CF devant la toison"
    ],
    "signature": "Laine blanche très bouclée, visage crème.",
    "expression": "sleepy"
   },
   "tags": [
    "mouton",
    "doux",
    "sommeil",
    "laine"
   ]
  },
  {
   "id": "rainette",
   "num": "042",
   "name": "Rainette",
   "family": "rainette",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Pluie",
   "rarity": "commun",
   "flavor": "Elle chante dès que la première goutte tombe.",
   "lore": "Rainette annonce la pluie bien avant les nuages : elle chante trois petites notes, puis attend. Elle saute de flaque en flaque sans jamais se salir. Les soirs d'été, sa chanson est la plus jolie du jardin.",
   "habitat": "lac de rosée",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 45
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#DDF7E8",
     "line": "#8FD3AE",
     "accent": "#4CC38A",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "deux petites bosses vertes au sommet : cercles r=11 en (84,52) et (116,52), reflet blanc",
     "mains palmées : bras avec trois petits doigts ronds",
     "ventre blanc crème en ovale"
    ],
    "signature": "Vert menthe, bosses en haut de la tête.",
    "expression": "happy"
   },
   "tags": [
    "grenouille",
    "pluie",
    "chant"
   ]
  },
  {
   "id": "tortinette",
   "num": "043",
   "name": "Tortinette",
   "family": "tortinette",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Océan",
   "rarity": "rare",
   "flavor": "Elle arrive toujours à destination, à son rythme.",
   "lore": "Tortinette ne se presse jamais, et pourtant elle n'est jamais en retard. Elle porte sa maison de nuage sur le dos, avec un fauteuil et une lampe à l'intérieur. Elle a compris depuis longtemps qu'un pas après l'autre, c'est déjà beaucoup.",
   "habitat": "mer de nuages",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 60
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#E6F3E1",
     "line": "#9CC79A",
     "accent": "#B7D9A8",
     "accent2": "#7FB77E"
    },
    "appendages": [
     "carapace en dôme de nuage sur le dos : demi-cercle r=34 #B7D9A8 à motifs hexagonaux fins, posé derrière le corps à droite",
     "petites pattes courtes : ellipses rx 12 ry 8 en (60,150) et (140,150)"
    ],
    "signature": "Dôme de carapace vert tendre ; allure placide.",
    "expression": "calm"
   },
   "tags": [
    "tortue",
    "patience",
    "persévérance"
   ]
  },
  {
   "id": "papillune",
   "num": "044",
   "name": "Papillune",
   "family": "papillune",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Nuit",
   "rarity": "rare",
   "flavor": "Elle suit la lueur de la lune comme un fil d'argent.",
   "lore": "Papillune ne sort qu'à la nuit tombée, quand les premières étoiles clignent des yeux. Elle fait la tournée des fenêtres pour déposer de la poussière de lune sur les rêves. Elle se pose rarement, mais toujours sur quelque chose de doux.",
   "habitat": "col des étoiles",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 70
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#EFE8FF",
     "line": "#B4A5F0",
     "accent": "#FFC53D",
     "accent2": "#FFFFFF"
    },
    "appendages": [
     "deux ailes de papillon de nuit semi-translucides : ellipses rx 22 ry 30, rotations ±35°, en (36,92) et (164,92), ornées d'un croissant doré",
     "deux antennes fines recourbées de 16 px terminées par une petite étoile",
     "six points blancs de poussière d'étoiles"
    ],
    "signature": "Ailes lunaires à croissant doré, poussière d'étoiles.",
    "expression": "calm"
   },
   "tags": [
    "papillon",
    "nuit",
    "lune"
   ]
  },
  {
   "id": "automnette",
   "num": "045",
   "name": "Automnette",
   "family": "automnette",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Brume",
   "rarity": "epique",
   "flavor": "Elle collectionne les feuilles et les matins frais.",
   "lore": "Automnette arrive avec les premières brumes de novembre, une feuille d'érable posée de travers sur la tête. Elle ramasse les jours un à un, comme on ramasse des châtaignes, et les range dans sa poche. Elle est fière de ceux qui avancent à pas tranquilles pendant tout le mois.",
   "habitat": "forêt de brouillard",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "mois-sans-tabac",
      "from": "11-01",
      "to": "11-30",
      "challenge": {
       "type": "days_followed_total",
       "n": 14
      }
     },
     {
      "type": "streak_followed_days",
      "n": 28
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FCE7D3",
     "line": "#E2AE86",
     "accent": "#E8934F",
     "accent2": "#C96F3B"
    },
    "appendages": [
     "feuille d'érable à cinq pointes posée de travers sur la tête, #E8934F",
     "trois feuilles qui tourbillonnent autour : r=8 en (36,70), (168,88) et (150,40)",
     "petite écharpe de brume crème (voir tenue « Plaid d'automne »)"
    ],
    "signature": "Tons cuivrés et miel, mais jamais de rouge vif ni de lueur de flamme : c'est un automne de brume.",
    "expression": "happy"
   },
   "tags": [
    "événement",
    "novembre",
    "automne"
   ]
  },
  {
   "id": "cotillon",
   "num": "046",
   "name": "Cotillon",
   "family": "cotillon",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Étoile",
   "rarity": "rare",
   "flavor": "Il lance des confettis dès qu'une année recommence.",
   "lore": "Cotillon n'apparaît qu'aux premiers jours de l'année, quand le ciel est encore plein de confettis. Il lance des serpentins en riant et souhaite à chacun une année douce et légère. Il garde toujours une poignée d'étoiles dans sa poche, pour plus tard.",
   "habitat": "toit du ciel",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "nouvel-an",
      "from": "12-26",
      "to": "01-08",
      "challenge": {
       "type": "evening_reviews_total",
       "n": 5
      }
     },
     {
      "type": "evening_reviews_total",
      "n": 110
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFF3FA",
     "line": "#F2B6D6",
     "accent": "#FFC53D",
     "accent2": "#8E7CFF"
    },
    "appendages": [
     "deux serpentins ondulés enroulés autour du corps : #FF8FA6 et #7DE0C5",
     "dix confettis (ronds et carrés r=3) autour : jaune, violet, rose, menthe",
     "petite étoile dorée r=6 au sommet"
    ],
    "signature": "Rose très clair, serpentins et confettis ; pas de feu d'artifice.",
    "expression": "cheer"
   },
   "tags": [
    "événement",
    "nouvel an",
    "fête"
   ]
  },
  {
   "id": "primevere",
   "num": "047",
   "name": "Primevère",
   "family": "primevere",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Plante",
   "rarity": "rare",
   "flavor": "Elle est la première à dire que le printemps est là.",
   "lore": "Primevère se réveille dès que la terre dégèle et que l'air sent bon la mousse. Elle fait éclore des fleurs sur les nuages qu'elle traverse. On l'entend fredonner, quelque part au-dessus des jardins.",
   "habitat": "prairie d'azur",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "printemps",
      "from": "03-20",
      "to": "05-20",
      "challenge": {
       "type": "cravings_resisted_total",
       "n": 10
      }
     },
     {
      "type": "cravings_resisted_total",
      "n": 200
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFF1F5",
     "line": "#F5B6C8",
     "accent": "#FF9FB5",
     "accent2": "#FFE27A"
    },
    "appendages": [
     "couronne de cinq pétales de primevère (cercles r=9, rose #FF9FB5) autour d'un cœur jaune #FFE27A, posée au sommet",
     "deux petites feuilles vert tendre #9BE0A8 sous la couronne"
    ],
    "signature": "Rose pâle, une grande fleur sur la tête.",
    "expression": "happy"
   },
   "tags": [
    "événement",
    "printemps",
    "fleur"
   ]
  },
  {
   "id": "sorbet",
   "num": "048",
   "name": "Sorbet",
   "family": "sorbet",
   "stage": 1,
   "evolvesFrom": null,
   "type": "Soleil",
   "rarity": "epique",
   "flavor": "Il rafraîchit les après-midi les plus chauds.",
   "lore": "Sorbet est le nuage de l'été : il glisse au-dessus des plages et des prairies en faisant tomber un peu de fraîcheur. Il se parfume à la menthe et à la pêche, et il sait toujours quand il faut une pause à l'ombre. Son panache pastel change à chaque minute.",
   "habitat": "îles flottantes",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "ete",
      "from": "06-21",
      "to": "08-31",
      "challenge": {
       "type": "breathing_sessions_total",
       "n": 10
      }
     },
     {
      "type": "breathing_sessions_total",
      "n": 100
     }
    ]
   },
   "visual": {
    "palette": {
     "fill": "#FFE8D6",
     "line": "#F7B58E",
     "accent": "#FFB3C6",
     "accent2": "#BFF0DD"
    },
    "appendages": [
     "trois lobes en spirale au sommet comme une glace : cercles r=14, 11 et 7 empilés en (100,44), (100,32) et (100,24), pêche #FFC9A8, rose #FFB3C6, menthe #BFF0DD",
     "quelques gouttes de rafraîchissement bleutées autour"
    ],
    "signature": "Dégradé pastel pêche-rose-menthe, panache en spirale.",
    "expression": "cheer"
   },
   "tags": [
    "événement",
    "été",
    "fraîcheur"
   ]
  }
 ],
 "outfits": [
  {
   "id": "cap",
   "name": "Casquette",
   "slot": "hat",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 1
     }
    ]
   },
   "visual": {
    "palette": [
     "#2EC4A6",
     "#1B9A82",
     "#FFC53D"
    ],
    "description": "Casquette menthe : calotte M68 64 Q68 30 100 30 Q132 30 132 64 Z, visière à droite, bouton sur le dessus, pastille jaune sur le front."
   }
  },
  {
   "id": "beanie",
   "name": "Bonnet",
   "slot": "hat",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 7
     }
    ]
   },
   "visual": {
    "palette": [
     "#8E7CFF",
     "#6657D6",
     "#FFFFFF"
    ],
    "description": "Bonnet lavande à revers côtelé, gros pompon blanc au sommet."
   }
  },
  {
   "id": "party",
   "name": "Chapeau de fête",
   "slot": "hat",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 3
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF8FA6",
     "#E05F7C",
     "#FFC53D"
    ],
    "description": "Cône rose penché de 12°, rayures blanches, pompon jaune."
   }
  },
  {
   "id": "beret",
   "name": "Béret",
   "slot": "hat",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 25
     }
    ]
   },
   "visual": {
    "palette": [
     "#4A5FA8",
     "#34457F"
    ],
    "description": "Béret bleu marine aplati, posé de travers, petite queue au centre."
   }
  },
  {
   "id": "raincap",
   "name": "Chapeau de pluie",
   "slot": "hat",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 35
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFD84D",
     "#E0AE1E",
     "#FFFFFF"
    ],
    "description": "Chapeau de pluie jaune à large bord arrondi, ruban blanc, deux petites gouttes qui glissent dessus."
   }
  },
  {
   "id": "nightcap",
   "name": "Bonnet de nuit",
   "slot": "hat",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 30
     }
    ]
   },
   "visual": {
    "palette": [
     "#B9B0FF",
     "#8A7FE0",
     "#FFC53D"
    ],
    "description": "Long bonnet pointu qui retombe sur le côté, une étoile jaune brodée, pompon au bout."
   }
  },
  {
   "id": "flower",
   "name": "Fleur",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "days_under_budget_total",
      "n": 14
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF9FB5",
     "#FFC53D"
    ],
    "description": "Fleur à cinq pétales roses r=6 autour d'un cœur jaune r=5, posée à droite en (122,44)."
   }
  },
  {
   "id": "headband",
   "name": "Bandeau sport",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 4
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF8A3D",
     "#FFFFFF"
    ],
    "description": "Bandeau orange qui ceint le front de (58,84) à (142,93), points de couture blancs."
   }
  },
  {
   "id": "headphones",
   "name": "Casque audio",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 45
     }
    ]
   },
   "visual": {
    "palette": [
     "#8E7CFF",
     "#1B2B4B"
    ],
    "description": "Arceau bleu nuit sur le crâne, deux coques lavande r~16 aux oreilles."
   }
  },
  {
   "id": "captain",
   "name": "Casquette de capitaine",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 70
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFFFFF",
     "#1B2B4B",
     "#FFC53D"
    ],
    "description": "Casquette blanche à visière noire, galon bleu nuit, ancre dorée sur le devant."
   }
  },
  {
   "id": "explorer",
   "name": "Chapeau d'explorateur",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 5
     }
    ]
   },
   "visual": {
    "palette": [
     "#D9B27C",
     "#A87D45",
     "#7FB77E"
    ],
    "description": "Chapeau de toile beige à large bord, ruban vert, petite boussole cousue sur le côté."
   }
  },
  {
   "id": "wizard",
   "name": "Chapeau de magicien",
   "slot": "hat",
   "rarity": "epique",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 170
     }
    ]
   },
   "visual": {
    "palette": [
     "#5B4BDB",
     "#4636B8",
     "#FFC53D"
    ],
    "description": "Grand cône violet de (74,58) à la pointe (102,-4), large bord ovale, étoiles jaunes brodées."
   }
  },
  {
   "id": "laurel",
   "name": "Couronne de laurier",
   "slot": "hat",
   "rarity": "epique",
   "unlock": {
    "all": [
     {
      "type": "streak_followed_days",
      "n": 40
     }
    ]
   },
   "visual": {
    "palette": [
     "#7FC98B",
     "#4F9E62",
     "#FFC53D"
    ],
    "description": "Couronne de feuilles vertes ouverte à l'arrière, deux petites baies dorées sur le devant."
   }
  },
  {
   "id": "halo",
   "name": "Halo d'étoiles",
   "slot": "hat",
   "rarity": "epique",
   "unlock": {
    "all": [
     {
      "type": "collection_count",
      "n": 25
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFE27A",
     "#FFC53D",
     "#FFFFFF"
    ],
    "description": "Anneau de sept petites étoiles flottant à 14 px au-dessus de la tête, léger scintillement."
   }
  },
  {
   "id": "crown",
   "name": "Couronne",
   "slot": "hat",
   "rarity": "legendaire",
   "unlock": {
    "all": [
     {
      "type": "goal_reached"
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFC53D",
     "#D99A00",
     "#FF8FA6",
     "#7DE0C5"
    ],
    "description": "Couronne dorée à cinq pointes, joyau rose au centre, deux pierres menthe sur les côtés."
   }
  },
  {
   "id": "tophat",
   "name": "Haut-de-forme étoilé",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "nouvel-an",
      "from": "12-26",
      "to": "01-08",
      "challenge": {
       "type": "days_followed_total",
       "n": 5
      }
     },
     {
      "type": "days_followed_total",
      "n": 60
     }
    ]
   },
   "visual": {
    "palette": [
     "#2B2F6B",
     "#1B1E4A",
     "#FFC53D"
    ],
    "description": "Haut-de-forme bleu nuit, ruban doré, quelques étoiles et confettis brodés."
   }
  },
  {
   "id": "flowercrown",
   "name": "Couronne de fleurs",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "printemps",
      "from": "03-20",
      "to": "05-20",
      "challenge": {
       "type": "days_followed_total",
       "n": 7
      }
     },
     {
      "type": "days_followed_total",
      "n": 80
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF9FB5",
     "#FFE27A",
     "#9BE0A8",
     "#FFFFFF"
    ],
    "description": "Couronne tressée de petites fleurs rose, blanches et jaunes avec des feuilles tendres, posée en arc sur le front."
   }
  },
  {
   "id": "straw",
   "name": "Chapeau de paille",
   "slot": "hat",
   "rarity": "rare",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "ete",
      "from": "06-21",
      "to": "08-31",
      "challenge": {
       "type": "days_followed_total",
       "n": 7
      }
     },
     {
      "type": "days_followed_total",
      "n": 85
     }
    ]
   },
   "visual": {
    "palette": [
     "#F2D08A",
     "#D2A94E",
     "#FF8FA6"
    ],
    "description": "Chapeau de paille à large bord, ruban rose, petit trou d'aération en tresse."
   }
  },
  {
   "id": "round",
   "name": "Lunettes rondes",
   "slot": "face",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 1
     }
    ]
   },
   "visual": {
    "palette": [
     "#1B2B4B",
     "#FFFFFF"
    ],
    "description": "Deux cercles r=14 autour des yeux, verres légèrement blancs, pont courbe."
   }
  },
  {
   "id": "freckles",
   "name": "Taches de rousseur",
   "slot": "face",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 9
     }
    ]
   },
   "visual": {
    "palette": [
     "#E8A98A"
    ],
    "description": "Trois petits points chaud sous chaque œil, sur les joues."
   }
  },
  {
   "id": "sleepmask",
   "name": "Masque de sommeil",
   "slot": "face",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 17
     }
    ]
   },
   "visual": {
    "palette": [
     "#8E7CFF",
     "#FFFFFF"
    ],
    "description": "Masque lavande relevé sur le front, élastique discret, deux yeux fermés brodés."
   }
  },
  {
   "id": "sunglasses",
   "name": "Lunettes de soleil",
   "slot": "face",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 30
     }
    ]
   },
   "visual": {
    "palette": [
     "#1B2B4B",
     "#FFFFFF"
    ],
    "description": "Deux ellipses bleu nuit rx 15 ry 11, reflet blanc incliné, pont courbe."
   }
  },
  {
   "id": "starglasses",
   "name": "Lunettes étoilées",
   "slot": "face",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 70
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF8FA6",
     "#FFFFFF",
     "#FFC53D"
    ],
    "description": "Montures en forme d'étoile rose, verres blancs translucides, paillettes jaunes."
   }
  },
  {
   "id": "monocle",
   "name": "Monocle",
   "slot": "face",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "days_under_budget_total",
      "n": 55
     }
    ]
   },
   "visual": {
    "palette": [
     "#D99A00",
     "#FFFFFF"
    ],
    "description": "Un seul cercle doré sur l'œil droit, petite chaîne qui tombe vers la joue."
   }
  },
  {
   "id": "snowgoggles",
   "name": "Lunettes de neige",
   "slot": "face",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 6
     }
    ]
   },
   "visual": {
    "palette": [
     "#7FCBEA",
     "#FFFFFF",
     "#1B2B4B"
    ],
    "description": "Large masque bleu clair sur les deux yeux, sangle blanche, reflets de glace."
   }
  },
  {
   "id": "divemask",
   "name": "Masque de plongée",
   "slot": "face",
   "rarity": "epique",
   "unlock": {
    "all": [
     {
      "type": "cigarettes_avoided_total",
      "n": 1190
     }
    ]
   },
   "visual": {
    "palette": [
     "#3FB8C9",
     "#1B2B4B",
     "#FFFFFF"
    ],
    "description": "Masque turquoise avec joint bleu nuit, verre transparent, petite bulle à droite."
   }
  },
  {
   "id": "bowtie",
   "name": "Nœud papillon",
   "slot": "neck",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 2
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF6B8A",
     "#E0456A"
    ],
    "description": "Deux triangles roses face à face autour d'un petit nœud rond en (100,142)."
   }
  },
  {
   "id": "bandana",
   "name": "Bandana",
   "slot": "neck",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 17
     }
    ]
   },
   "visual": {
    "palette": [
     "#4DA3FF",
     "#FFFFFF"
    ],
    "description": "Triangle bleu noué autour du cou, petits motifs blancs en pois."
   }
  },
  {
   "id": "bell",
   "name": "Clochette",
   "slot": "neck",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 9
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFC53D",
     "#D99A00",
     "#FF8FA6"
    ],
    "description": "Ruban rose étroit avec une clochette dorée r=7 au centre."
   }
  },
  {
   "id": "scarf",
   "name": "Écharpe",
   "slot": "neck",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 17
     }
    ]
   },
   "visual": {
    "palette": [
     "#8E7CFF",
     "#6657D6"
    ],
    "description": "Écharpe lavande à franges, un bout qui retombe à droite jusqu'à y=166."
   }
  },
  {
   "id": "shells",
   "name": "Collier de coquillages",
   "slot": "neck",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 60
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFE3D3",
     "#F5B9A2",
     "#3FB8C9"
    ],
    "description": "Fil turquoise orné de cinq petits coquillages rose pâle, en arc sur le torse."
   }
  },
  {
   "id": "lei",
   "name": "Collier de fleurs",
   "slot": "neck",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "days_under_budget_total",
      "n": 35
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF9FB5",
     "#FFE27A",
     "#9BE0A8"
    ],
    "description": "Guirlande de fleurs roses et jaunes avec des feuilles, qui retombe en V."
   }
  },
  {
   "id": "medal",
   "name": "Médaille du courage",
   "slot": "neck",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "streak_followed_days",
      "n": 12
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFC53D",
     "#D99A00",
     "#FF6B8A"
    ],
    "description": "Ruban rose en V qui porte une médaille ronde dorée r=11 gravée d'une étoile."
   }
  },
  {
   "id": "cape",
   "name": "Cape de héros",
   "slot": "neck",
   "rarity": "epique",
   "unlock": {
    "all": [
     {
      "type": "plan_step_reached",
      "n": 7
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF6B8A",
     "#E0456A",
     "#FFC53D"
    ],
    "description": "Cape rose derrière le corps : M46 112 L26 162 Q100 174 174 162 L154 112 Z, deux boutons dorés aux épaules."
   }
  },
  {
   "id": "rainbowscarf",
   "name": "Écharpe arc-en-ciel",
   "slot": "neck",
   "rarity": "epique",
   "unlock": {
    "all": [
     {
      "type": "collection_count",
      "n": 20
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF8FA6",
     "#FFC53D",
     "#7DE0C5",
     "#8E7CFF"
    ],
    "description": "Écharpe rayée dans les quatre couleurs, un bout flottant à droite."
   }
  },
  {
   "id": "starcape",
   "name": "Cape étoilée",
   "slot": "neck",
   "rarity": "legendaire",
   "unlock": {
    "all": [
     {
      "type": "collection_count",
      "n": 40
     }
    ]
   },
   "visual": {
    "palette": [
     "#3A2E8F",
     "#8E7CFF",
     "#FFC53D"
    ],
    "description": "Longue cape bleu nuit qui touche presque le sol, parsemée d'étoiles dorées, col lavande."
   }
  },
  {
   "id": "plaid",
   "name": "Plaid d'automne",
   "slot": "neck",
   "rarity": "rare",
   "unlock": {
    "any": [
     {
      "type": "event_window",
      "id": "mois-sans-tabac",
      "from": "11-01",
      "to": "11-30",
      "challenge": {
       "type": "days_followed_total",
       "n": 7
      }
     },
     {
      "type": "days_followed_total",
      "n": 60
     }
    ]
   },
   "visual": {
    "palette": [
     "#E2AE86",
     "#C96F3B",
     "#FFF1E3"
    ],
    "description": "Petit plaid à carreaux miel et crème posé sur les épaules, frange en bas."
   }
  },
  {
   "id": "balloon",
   "name": "Ballon",
   "slot": "held",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 1
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF8FA6",
     "#FFFFFF"
    ],
    "description": "Ballon rose ovale r=14 au bout d'un fil qui descend vers la main, petit reflet blanc."
   }
  },
  {
   "id": "pinwheel",
   "name": "Moulin à vent",
   "slot": "held",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 14
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF8FA6",
     "#FFC53D",
     "#4DA3FF"
    ],
    "description": "Petit moulin à quatre pales rose, jaune et bleue sur un bâtonnet, qui tourne dans le vent."
   }
  },
  {
   "id": "umbrella",
   "name": "Parapluie",
   "slot": "held",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "days_followed_total",
      "n": 12
     }
    ]
   },
   "visual": {
    "palette": [
     "#4DA3FF",
     "#2F7BD0",
     "#FFFFFF"
    ],
    "description": "Parapluie bleu à bord festonné, manche courbé tenu à droite."
   }
  },
  {
   "id": "bubblewand",
   "name": "Baguette à bulles",
   "slot": "held",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "breathing_sessions_total",
      "n": 7
     }
    ]
   },
   "visual": {
    "palette": [
     "#BFE8FF",
     "#FFC9E6",
     "#FFFFFF"
    ],
    "description": "Baguette avec un anneau de savon, trois bulles irisées qui s'envolent."
   }
  },
  {
   "id": "teacup",
   "name": "Tasse de tisane",
   "slot": "held",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 14
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFFFFF",
     "#8E7CFF",
     "#9BE0A8"
    ],
    "description": "Tasse blanche à anse, liseré lavande, étiquette de tisane qui pend ; aucune vapeur dessinée."
   }
  },
  {
   "id": "notebook",
   "name": "Carnet du soir",
   "slot": "held",
   "rarity": "commun",
   "unlock": {
    "all": [
     {
      "type": "evening_reviews_total",
      "n": 35
     }
    ]
   },
   "visual": {
    "palette": [
     "#8E7CFF",
     "#FFFFFF",
     "#FFC53D"
    ],
    "description": "Petit carnet lavande fermé par un élastique, marque-page jaune qui dépasse."
   }
  },
  {
   "id": "kite",
   "name": "Cerf-volant",
   "slot": "held",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "days_under_budget_total",
      "n": 60
     }
    ]
   },
   "visual": {
    "palette": [
     "#FF8A3D",
     "#4DA3FF",
     "#FFC53D"
    ],
    "description": "Cerf-volant en losange orange et bleu, longue queue de petits nœuds jaunes qui flotte."
   }
  },
  {
   "id": "muguet",
   "name": "Brin de muguet",
   "slot": "held",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "cravings_resisted_total",
      "n": 105
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFFFFF",
     "#6FD9A4",
     "#4CC38A"
    ],
    "description": "Tige verte courbe portant cinq clochettes blanches, une feuille large à la base."
   }
  },
  {
   "id": "starwand",
   "name": "Baguette étoilée",
   "slot": "held",
   "rarity": "rare",
   "unlock": {
    "all": [
     {
      "type": "collection_count",
      "n": 12
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFC53D",
     "#FF8FA6",
     "#FFFFFF"
    ],
    "description": "Baguette rose avec une étoile dorée à huit branches au bout, trois paillettes autour."
   }
  },
  {
   "id": "flag",
   "name": "Fanion du sommet",
   "slot": "held",
   "rarity": "epique",
   "unlock": {
    "any": [
     {
      "type": "plan_step_reached",
      "n": 8
     },
     {
      "type": "goal_reached"
     }
    ]
   },
   "visual": {
    "palette": [
     "#FFC53D",
     "#FF8FA6",
     "#8E7CFF"
    ],
    "description": "Petit mât brun avec un fanion triangulaire jaune orné d'un soleil rose, planté comme au sommet d'une montagne."
   }
  }
 ]
};
