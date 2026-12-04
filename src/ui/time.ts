/** Aides d'heure pour l'UI (« HH:MM » ⇄ minutes depuis minuit). La logique métier des jours vit dans src/engine. */

/** « 08:30 » → 510. Renvoie null si le format est invalide. */
export function parseHHMM(value: string | null | undefined): number | null {
  if (!value) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** 510 → « 08:30 » (modulo 24 h). */
export function formatHHMM(minutes: number): string {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** « 8 h 30 » à la française (pour les phrases). */
export function spokenHHMM(value: string): string {
  const mins = parseHHMM(value);
  if (mins === null) return value;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

/** Minutes écoulées depuis minuit, en heure locale. */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}
