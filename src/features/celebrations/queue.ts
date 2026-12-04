import type { Celebration } from "../../engine";

/** Au plus 3 célébrations à la suite par session (les autres restent en file, « Nouveau » dans la collection, et passent à la session suivante). */
export const MAX_PER_SESSION = 3;

/** L'éclosion est toujours déclenchée par un geste (toucher l'œuf) : elle se joue toujours, même quand le quota de la session est atteint. */
export const exemptFromCap = (c: Celebration, now: number): boolean => c.kind === "creature" && c.via === "egg" && now - c.at < 10 * 60_000;

/**
 * Prochaine célébration à jouer : une célébration déjà montrée dans cette session (elle est en cours), une éclosion,
 * ou la suivante de la file tant que le quota de la session n'est pas atteint. Rien n'est jamais supprimé de la file.
 * Le paramètre « shown » contient les identifiants déjà montrés pendant cette session.
 */
export function nextCelebration(pending: readonly Celebration[], shown: ReadonlySet<string>, now: number): Celebration | null {
  return pending.find((c) => shown.has(c.id) || exemptFromCap(c, now) || shown.size < MAX_PER_SESSION) ?? null;
}
