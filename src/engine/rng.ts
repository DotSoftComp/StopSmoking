/** Générateurs pseudo-aléatoires déterministes (aucun Math.random) pour les tirages stables. */

/** Hachage FNV-1a 32 bits d'une chaîne. */
export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Générateur mulberry32 : renvoie des flottants dans [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Générateur semé par une chaîne. */
export function rngFrom(seed: string): () => number {
  return mulberry32(fnv1a(seed));
}

/** Tirage pondéré (poids <= 0 jamais tiré, sauf si tous nuls). */
export function weightedPick<T>(items: readonly T[], weight: (t: T) => number, rnd: () => number): T {
  if (items.length === 0) throw new Error('weightedPick: liste vide');
  const ws = items.map((i) => Math.max(0, weight(i)));
  const total = ws.reduce((a, b) => a + b, 0);
  if (total <= 0) return items[Math.floor(rnd() * items.length)];
  let r = rnd() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

/** Mélange de Fisher-Yates avec un générateur donné (renvoie une copie). */
export function shuffled<T>(items: readonly T[], rnd: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Identifiant aléatoire court (sel d'installation, ids de lignes). Utilise crypto si disponible. */
export function randomId(prefix = ''): string {
  const g = globalThis as { crypto?: { getRandomValues?: (a: Uint32Array) => Uint32Array } };
  const arr = new Uint32Array(3);
  if (g.crypto?.getRandomValues) g.crypto.getRandomValues(arr);
  else for (let i = 0; i < 3; i++) arr[i] = Math.floor(Math.random() * 4294967296);
  return prefix + Array.from(arr, (n) => n.toString(36)).join('');
}
