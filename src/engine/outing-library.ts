/**
 * Bibliothèque de situations pour l'échelle de sorties : une trentaine de modèles classés par difficulté
 * « typique » (0 à 10). Ce ne sont que des points de départ : la personne choisit ceux qui la concernent,
 * ajuste la difficulté à sa manière (ce qui est facile pour l'une est énorme pour l'autre) et en ajoute d'autres.
 */
import type { LadderItem, LadderPlace } from './wellbeing';

export interface OutingTemplate {
  id: string;
  name: string;
  /** Difficulté typique proposée au départ (0 à 10), modifiable. */
  difficulty: number;
  /** Proposée accompagnée par défaut. */
  accompanied: boolean;
  place: LadderPlace;
  /** Durée ou distance indicative. */
  detail: string;
}

const t = (id: string, name: string, difficulty: number, place: LadderPlace, detail: string, accompanied = false): OutingTemplate => ({
  id,
  name,
  difficulty,
  accompanied,
  place,
  detail,
});

/** Les modèles, du plus doux au plus exigeant. */
const RAW: OutingTemplate[] = [
  t('seuil', 'Devant ma porte', 1, 'maison', "Ouvrir la porte et rester sur le seuil une minute"),
  t('palier', "Jusqu'au bas de l'immeuble", 2, 'maison', "Descendre et rester un instant dehors"),
  t('boite-lettres', 'Jusqu\'à la boîte aux lettres', 2, 'maison', "Aller chercher le courrier"),
  t('tour-immeuble', "Faire le tour de l'immeuble", 3, 'quartier', "5 minutes environ"),
  t('bout-rue', "Jusqu'au bout de la rue", 3, 'quartier', "Aller et revenir"),
  t('boulangerie', 'Jusqu\'à la boulangerie', 4, 'commerce', "Acheter un pain, un croissant"),
  t('marche-10', 'Marcher 10 minutes', 4, 'quartier', "10 minutes autour de chez moi"),
  t('marche-20', 'Marcher 20 minutes', 5, 'quartier', "Un peu plus loin que d'habitude"),
  t('pharmacie', 'Pharmacie', 4, 'commerce', "Entrer, demander, ressortir"),
  t('visite-proche', 'Rendre visite à un proche', 4, 'autre', "Chez quelqu'un que je connais bien", true),
  t('voiture-passagere', 'En voiture, côté passager', 4, 'route', "Un trajet court près de chez moi", true),
  t('parc', 'Au parc', 4, 'loisirs', "S'asseoir sur un banc 15 minutes"),
  t('cafe-terrasse', 'Café en terrasse', 4, 'loisirs', "Une boisson, au bord, avec une sortie visible"),
  t('poste', 'Poste ou banque', 5, 'commerce', "Une petite démarche, avec un peu d'attente"),
  t('supermarche-creux', 'Supermarché à heure creuse', 5, 'commerce', "Quelques articles, tôt le matin ou en fin de soirée"),
  t('bus-un-arret', 'Bus : un arrêt', 5, 'transport', "Monter et descendre à l'arrêt suivant"),
  t('cafe-interieur', 'Café à l\'intérieur', 5, 'loisirs', "Une boisson, à l'intérieur"),
  t('ascenseur', 'Ascenseur', 5, 'autre', "Quelques étages dans un ascenseur"),
  t('supermarche-journee', 'Supermarché en journée', 6, 'commerce', "Une petite liste de courses"),
  t('marche', 'Au marché', 6, 'commerce', "Se promener entre les étals"),
  t('bus-plusieurs', 'Bus : plusieurs arrêts', 6, 'transport', "Une dizaine de minutes de trajet"),
  t('coiffeur', 'Chez le coiffeur', 6, 'sante', "Un rendez-vous, avec le temps sur le fauteuil"),
  t('salle-attente', "Salle d'attente", 6, 'sante', "Un rendez-vous, avec l'attente"),
  t('voiture-volant', 'En voiture, au volant', 6, 'route', "Un trajet court que je connais"),
  t('restaurant', 'Restaurant', 7, 'loisirs', "Un repas entier, à table"),
  t('cinema', 'Cinéma', 7, 'loisirs', "Une séance, avec une place côté couloir"),
  t('metro-court', 'Métro ou train court', 7, 'transport', "Deux ou trois stations"),
  t('file-attente', "File d'attente", 7, 'commerce', "Une queue à la caisse ou au guichet"),
  t('sport', 'Cours ou salle de sport', 7, 'loisirs', "Une séance, en groupe"),
  t('centre-commercial', 'Centre commercial', 8, 'commerce', "Une heure à déambuler"),
  t('voiture-route', 'En voiture, sur route ou autoroute', 8, 'route', "Un trajet plus long, hors de ma zone"),
  t('marche-seule-loin', 'Marcher loin de chez moi', 8, 'quartier', "Une balade dans un endroit moins familier"),
  t('metro-pointe', 'Métro aux heures de pointe', 9, 'transport', "Un trajet quand il y a du monde"),
  t('grand-magasin-pointe', 'Grand magasin aux heures de pointe', 9, 'commerce', "Le samedi après-midi, par exemple"),
  t('concert', 'Concert ou grand rassemblement', 10, 'loisirs', "Une salle pleine, une foule"),
  t('avion', 'Voyage en train ou en avion', 10, 'transport', "Un long trajet loin de chez moi"),
];

/** Les modèles, classés par difficulté typique (à égalité, l'ordre d'écriture ci-dessus). */
export const OUTING_LIBRARY: ReadonlyArray<OutingTemplate> = [...RAW].sort((a, b) => a.difficulty - b.difficulty);

/** Modèles par identifiant. */
export const TEMPLATES_BY_ID: Readonly<Record<string, OutingTemplate>> = Object.fromEntries(OUTING_LIBRARY.map((x) => [x.id, x]));

/** Une situation de l'échelle à partir d'un modèle (l'ordre et l'identifiant sont posés par l'appelant). */
export function ladderItemFromTemplate(tpl: OutingTemplate, id: string, order: number, now: number): LadderItem {
  return {
    id,
    templateId: tpl.id,
    name: tpl.name,
    difficulty: tpl.difficulty,
    accompanied: tpl.accompanied,
    place: tpl.place,
    detail: tpl.detail,
    order,
    status: 'active',
    createdAt: now,
  };
}

/**
 * Position d'insertion d'une nouvelle situation : après la dernière dont la difficulté est inférieure ou égale
 * (l'échelle reste triée tant que la personne ne l'a pas réorganisée à la main).
 */
export function insertionIndex(ladder: readonly LadderItem[], difficulty: number): number {
  const sorted = sortLadder(ladder);
  let idx = 0;
  sorted.forEach((it, i) => {
    if (it.difficulty <= difficulty) idx = i + 1;
  });
  return idx;
}

/** L'échelle dans l'ordre choisi (à égalité d'ordre, la moins difficile d'abord, puis la plus ancienne). */
export function sortLadder<T extends LadderItem>(ladder: readonly T[]): T[] {
  return [...ladder].sort((a, b) => a.order - b.order || a.difficulty - b.difficulty || a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
}

/** Renumérote l'ordre 0, 1, 2… dans l'ordre donné. */
export function renumber<T extends LadderItem>(list: readonly T[]): T[] {
  return list.map((it, i) => (it.order === i ? it : { ...it, order: i }));
}
