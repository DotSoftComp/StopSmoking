/**
 * Textes du module « Sorties » : invites du carnet, ancrage 5-4-3-2-1, phrases de Souffle.
 * Tutoiement, ton doux, jamais de reproche ni de promesse. Les phrases qui valorisent parlent de l'essai
 * (ce que la personne a tenté), pas de la performance.
 */
import { fnv1a } from './rng';
import type { OutingOutcome } from './wellbeing';

// ───────────── Carnet : 20 invites de Souffle ─────────────

export interface CarnetPrompt {
  id: string;
  text: string;
}

export const CARNET_PROMPTS: ReadonlyArray<CarnetPrompt> = [
  { id: 'pese', text: "Qu'est-ce qui t'a le plus pesé aujourd'hui ?" },
  { id: 'corps', text: "Qu'est-ce que ton corps t'a dit aujourd'hui ?" },
  { id: 'victoire', text: 'Une petite victoire, même minuscule ?' },
  { id: 'demain', text: "Qu'est-ce qui t'aiderait demain ?" },
  { id: 'doux', text: "Qu'est-ce qui t'a fait du bien, même un instant ?" },
  { id: 'peur', text: "Si ta peur pouvait parler, qu'est-ce qu'elle dirait ?" },
  { id: 'ami', text: "Qu'est-ce que tu dirais à une amie qui vivrait la même chose ?" },
  { id: 'surprise', text: "Qu'est-ce qui s'est passé de moins difficile que prévu ?" },
  { id: 'lieu', text: "Y a-t-il un endroit où tu te sens bien en ce moment ? Décris-le." },
  { id: 'fierte', text: "Qu'est-ce qui mérite un petit coup de chapeau cette semaine, même si ça paraît minuscule ?" },
  { id: 'pensee', text: "Quelle pensée est revenue souvent aujourd'hui ?" },
  { id: 'souffle', text: "Quand as-tu senti ton souffle s'apaiser ?" },
  { id: 'rythme', text: "Aujourd'hui, ton rythme était comment ? Qu'est-ce qui te dirait de l'écouter ?" },
  { id: 'soutien', text: "Qui ou quoi t'a fait du bien ou aidé récemment ?" },
  { id: 'envie', text: "Qu'aimerais-tu pouvoir refaire un jour sans y penser ?" },
  { id: 'presque', text: "Qu'as-tu failli faire aujourd'hui ? Qu'est-ce qui a fait pencher la balance ?" },
  { id: 'cigarette', text: "Y a-t-il eu un moment où tu as eu envie d'une cigarette ? Que se passait-il juste avant ?" },
  { id: 'gratitude', text: "Trois petites choses qui t'ont fait du bien aujourd'hui." },
  { id: 'repos', text: "De quoi ton corps a-t-il besoin pour se reposer ce soir ?" },
  { id: 'libre', text: 'Écris ce que tu veux, comme ça vient. Il n\'y a pas de bonne façon.' },
];

/** L'invite du jour, stable pour un jour et un salt donnés ; `shift` en propose une autre (« Une autre question »). */
export function pickPrompt(salt: string, dayKey: string, shift = 0): CarnetPrompt {
  const n = CARNET_PROMPTS.length;
  const i = (fnv1a(`${salt}:carnet:${dayKey}`) + shift) % n;
  return CARNET_PROMPTS[i];
}

export const promptById = (id: string | undefined): CarnetPrompt | undefined => CARNET_PROMPTS.find((p) => p.id === id);

// ───────────── Ancrage 5-4-3-2-1 ─────────────

export interface GroundingStep {
  count: number;
  sense: string;
  /** Consigne douce, à lire doucement. */
  text: string;
}

export const GROUNDING_STEPS: ReadonlyArray<GroundingStep> = [
  { count: 5, sense: 'voir', text: 'Regarde autour de toi. Repère 5 choses que tu vois, et nomme-les doucement, dans ta tête ou à voix haute.' },
  { count: 4, sense: 'toucher', text: 'Repère 4 choses que tu peux toucher : le tissu de tes vêtements, le sol sous tes pieds, un objet dans ta main.' },
  { count: 3, sense: 'entendre', text: 'Écoute. Repère 3 sons, proches ou lointains. Laisse-les passer sans les juger.' },
  { count: 2, sense: 'sentir', text: 'Repère 2 odeurs, ou imagine 2 odeurs que tu aimes.' },
  { count: 1, sense: 'goûter', text: 'Repère 1 goût, ou 1 chose que tu aimes chez toi. Puis prends un grand souffle lent.' },
];

// ───────────── Phrases de Souffle ─────────────

const hashPick = <T,>(list: readonly T[], seed: string): T => list[fnv1a(seed) % list.length];

const AFTER: Record<'faite' | 'partielle' | 'tentee' | 'reportee', readonly string[]> = {
  faite: [
    "Tu as fait le pas. Ce pas-là, c'est toi qui l'as fait.",
    "Souffle est fier de ton essai. Chaque sortie compte, quelle que soit la façon dont elle s'est passée.",
    "Tu as pris ce risque tranquille. C'est précieux, même si ça a été inconfortable.",
    "Bravo pour ton essai. Ton corps vient d'apprendre quelque chose.",
  ],
  partielle: [
    "Tu as mis le nez dehors, et tu as su écouter ton rythme en rentrant. C'est une vraie sortie.",
    "Rentrer plus tôt, c'est aussi prendre soin de toi : tu as essayé, et ça compte.",
    "Chaque minute dehors compte. Tu pourras refaire un peu plus ou autrement, quand tu voudras.",
  ],
  tentee: [
    "Tu as essayé, et ça compte autant. Le plus dur, c'était de t'y mettre.",
    "Même le seuil de la porte est un pas. Souffle est avec toi.",
    "Tu y as pensé, tu t'y es préparé, tu as tenté. On recommencera à ton rythme, ou on prendra un palier plus doux.",
  ],
  reportee: [
    "C'est ton choix, et il est bon. Ce sera pour une autre fois.",
    "Pas de souci : écouter ce dont tu as besoin, c'est aussi avancer.",
  ],
};

/** La phrase de Souffle après une sortie : elle valorise l'essai. Stable pour une sortie donnée. */
export function afterOutingPhrase(outcome: OutingOutcome, seed: string): string {
  return hashPick(AFTER[outcome], `${seed}:${outcome}`);
}

/** Quand l'anxiété vécue a été plus basse que prévu : formulé avec prudence, comme une observation. */
export function anticipationPhrase(before: number | null, peak: number | null): string | null {
  if (before === null || peak === null) return null;
  if (before - peak >= 2) return `Tu t'attendais à ${before} sur 10, et le pic a été à ${peak}. Ça arrive souvent : l'attente est parfois plus lourde que le moment lui-même.`;
  if (peak - before >= 2) return `Le pic a été plus haut que prévu (${peak} sur 10). Ça arrive, et tu es quand même là : tu peux refaire une marche plus petite la prochaine fois.`;
  return null;
}

export const TIMER_PHRASES: readonly string[] = [
  'Tu fais déjà quelque chose de courageux. Respire doucement.',
  "Un pas après l'autre. Rien ne presse.",
  "Tu peux t'arrêter quand tu veux. Tu es libre.",
  'Observe ce qui est autour de toi. Tu es ici, maintenant.',
  "Si ça monte, ça redescendra. Les vagues finissent toujours par passer.",
];

/** Phrase douce du minuteur, qui change toutes les ~2 minutes. */
export function timerPhrase(elapsedSec: number, seed: string): string {
  return hashPick(TIMER_PHRASES, `${seed}:${Math.floor(elapsedSec / 120)}`);
}
