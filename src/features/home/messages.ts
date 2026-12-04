/**
 * Ce que Souffle dit sur l'accueil. Des phrases chaleureuses, jamais moralisatrices, rangées par situation.
 * `{,n}` devient « , Prénom » (ou rien sans prénom). Pas de promesse médicale, pas de reproche, pas de rouge.
 */

export type MessageContext =
  | "first"
  | "return"
  | "closed"
  | "evening"
  | "over"
  | "budget_reached"
  | "near_budget"
  | "window_open"
  | "window_soon"
  | "waiting"
  | "morning"
  | "quiet"
  | "afternoon"
  | "night"
  | "off"
  | "egg_ready"
  | "preparing"
  | "zero_budget"
  | "generic";

export const MESSAGES: Record<MessageContext, readonly string[]> = {
  first: [
    "Coucou{,n} ! C'est ton premier jour : on avance ensemble, à ton rythme.",
    "Bienvenue{,n} ! Pas besoin d'être irréprochable : noter, c'est déjà avancer.",
    "Premier jour, premier pas. Je suis avec toi, doucement.",
    "Ça commence ici{,n}. Une cigarette notée, un geste de plus pour toi.",
  ],
  return: [
    "Content de te revoir{,n} ! Ta place est restée au chaud.",
    "Te revoilà ! On repart d'ici, sans rien compter de ce qui s'est passé.",
    "Les jours passent, Souffle reste. On reprend tranquillement ?",
    "Bon retour{,n}. Rien ne s'est perdu en route, tout est là.",
    "Un nouveau départ, ça se prend n'importe quand. Celui-ci est le bon.",
  ],
  closed: [
    "Journée bouclée. Souffle est fier de toi, vraiment.",
    "Bilan fait{,n}. Dors bien, on se retrouve demain !",
    "Tout est noté, tu peux souffler. À demain !",
    "Belle manière de finir la journée. Repose-toi bien.",
  ],
  evening: [
    "La journée touche à sa fin. On fait le point quand tu veux ?",
    "Un petit bilan avant de te poser{,n} ? Deux minutes, pas plus.",
    "Quand tu veux, on referme la journée ensemble.",
    "Tout est noté ? On peut boucler la journée en douceur.",
  ],
  over: [
    "Une journée plus lourde ne retire rien à ce que tu as construit.",
    "Ça arrive à tout le monde{,n}. Noter quand même, c'est déjà du courage.",
    "Pas de reproche ici. Demain est une page toute neuve.",
    "Journée difficile ? Respire un coup. Je reste là.",
    "Tu as eu le courage de tout noter, c'est ça qui compte.",
  ],
  budget_reached: [
    "Ton budget du jour est atteint. Tu peux tenir jusqu'à demain, à ton rythme.",
    "Voilà, tu as vu le bout du budget. Un grand souffle ?",
    "Le budget est rempli{,n}. Ce qui reste de la journée est pour souffler.",
    "Bien joué d'avoir suivi ton rythme jusqu'ici.",
  ],
  near_budget: [
    "Il t'en reste peu aujourd'hui. Prends ton temps pour chacune.",
    "On approche de la fin du budget. Tu gères, je le vois.",
    "Plus que quelques-unes dans la journée : choisis celles qui comptent vraiment.",
    "Tu es dans le dernier tiers du budget. Respirer un peu avant d'en allumer une, ça peut aider.",
  ],
  window_open: [
    "La fenêtre est ouverte, mais rien ne t'y oblige. Tu peux attendre encore un peu.",
    "C'est ouvert{,n}. À toi de voir : maintenant, ou dans dix minutes ?",
    "Un repère s'est ouvert. Prends une minute pour sentir si tu en as vraiment envie.",
    "Quand tu veux. Et si tu patientes un peu, je suis là aussi.",
  ],
  window_soon: [
    "Plus que quelques minutes avant le prochain repère. Un grand verre d'eau ?",
    "Ça arrive bientôt. Tu peux en profiter pour respirer tranquillement.",
    "Le prochain repère approche. Tu fais déjà très bien.",
    "Encore un tout petit moment. On respire ensemble ?",
  ],
  waiting: [
    "Tu as de l'avance, c'est chouette. Souffle respire avec toi.",
    "Chaque minute gagnée est une petite victoire à toi.",
    "Tout va bien{,n}. Je reste là si l'envie monte.",
    "Un pas après l'autre : tu es exactement où tu dois être.",
    "Si une envie arrive, on la regarde ensemble. Elle finit toujours par passer.",
  ],
  morning: [
    "Bonjour{,n} ! Un nouveau jour, un petit pas de plus.",
    "Bien dormi ? La journée est devant toi, belle et calme.",
    "Coucou{,n} ! Ce matin, on commence doucement.",
    "Debout, petite étoile ! Souffle t'attendait.",
    "Le ciel est à toi aujourd'hui. On y va tranquillement ?",
  ],
  quiet: [
    "Rien de noté pour l'instant : une belle journée tranquille.",
    "Journée calme jusqu'ici. Garde ce rythme si tu le sens bien.",
    "Je suis là si tu as besoin{,n}. Sinon, on profite du calme.",
    "Tu fais déjà plus que tu ne crois.",
  ],
  afternoon: [
    "L'après-midi est lancé. Tu t'en sors très bien.",
    "Petit moment pour toi ? Souffle te propose trois grandes respirations.",
    "Tu avances à ton rythme, c'est le plus important.",
    "Mi-journée passée{,n} : bravo d'avoir gardé un œil sur toi.",
  ],
  night: [
    "Il se fait tard{,n}. Un dernier souffle avant de te reposer ?",
    "La nuit est douce. Tu peux fermer cette journée quand tu veux.",
    "Les étoiles sont sorties. Repose-toi bien, tu l'as mérité.",
    "Doucement, la journée se termine. Tu as fait de ton mieux.",
  ],
  off: [
    "Journée off : elle ne compte pas dans tes stats ni dans ton plan. Profites-en.",
    "Aujourd'hui, on met le suivi de côté. Reviens quand tu veux.",
    "Un jour off, c'est permis. Rien ne se casse, tout t'attend.",
  ],
  egg_ready: [
    "Quelque chose bouge dans l'œuf... Passe le voir quand tu veux !",
    "L'œuf frémit : il est prêt à éclore. Tu l'as bien couvé.",
    "Ton œuf t'attend. L'éclosion, c'est toi qui la déclenches.",
  ],
  preparing: [
    "Tu te prépares pour le grand jour. Noter, c'est déjà s'entraîner.",
    "Pas de budget pour l'instant : observe, note, respire. Le jour J arrive.",
    "Chaque cigarette notée aide à mieux te connaître avant l'arrêt.",
  ],
  zero_budget: [
    "Journée sans cigarette jusqu'ici. Souffle est fier de toi.",
    "Zéro pour l'instant : continue comme tu le sens.",
    "Tu y es. Une envie ? Je suis là, on la regarde passer.",
  ],
  generic: [
    "Je suis là si tu as besoin.",
    "Tu fais déjà plus que tu ne crois.",
    "Une journée à la fois, c'est la bonne façon d'avancer.",
    "Souffle croit en toi, simplement.",
    "Chaque geste de suivi réchauffe un peu ton œuf.",
  ],
};

/** Nombre total de phrases (utile aux tests et à la doc). */
export const MESSAGE_COUNT = Object.values(MESSAGES).reduce((n, list) => n + list.length, 0);

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Insère le prénom : « Bonjour{,n} ! » → « Bonjour, Camille ! » ou « Bonjour ! ». */
export function personalize(text: string, name: string): string {
  const n = name.trim();
  return text.replace(/\{,n\}/g, n ? `, ${n}` : "");
}

export interface PickedMessage {
  /** Identifiant stable (« over:3 ») pour éviter de répéter la même phrase deux fois de suite. */
  id: string;
  text: string;
}

/** Choisit une phrase de la situation, stable pour un même `seed`, jamais la même que `lastId`. */
export function pickMessage(ctx: MessageContext, name: string, seed: string, lastId?: string | null): PickedMessage {
  const pool = MESSAGES[ctx];
  let i = hash(`${ctx}|${seed}`) % pool.length;
  if (pool.length > 1 && lastId === `${ctx}:${i}`) i = (i + 1) % pool.length;
  return { id: `${ctx}:${i}`, text: personalize(pool[i], name) };
}
