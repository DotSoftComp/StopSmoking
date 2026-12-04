/** Horloge du store. Remplaçable en test : `setClock(() => fixedMs)`. */
let clock: () => number = () => Date.now();

/** Instant courant (ms). */
export function getNow(): number {
  return clock();
}

/** Remplace l'horloge (tests). Sans argument : horloge système. */
export function setClock(fn?: () => number): void {
  clock = fn ?? (() => Date.now());
}
