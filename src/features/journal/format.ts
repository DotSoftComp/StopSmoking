import { addDays, hhmmToMin, parseDayKey } from "@/engine";

const utcDate = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d, 12));

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const MONTH = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "long", year: "numeric" });
const MONTH_NAME = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "long" });
const DAY_LONG = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const DAY_SHORT = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

/** « 2026-10 » → « Octobre 2026 ». */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return cap(MONTH.format(utcDate(y, m, 1)));
}

/** « 2026-10 » → « octobre » (pour les phrases). */
export function monthName(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return MONTH_NAME.format(utcDate(y, m, 1));
}

/** « 2026-10-17 » → « samedi 17 octobre ». */
export function dayLong(dayKey: string): string {
  const { y, m, d } = parseDayKey(dayKey);
  return DAY_LONG.format(utcDate(y, m, d));
}

/** « 2026-10-17 » → « sam. 17 oct. ». */
export function dayShort(dayKey: string): string {
  const { y, m, d } = parseDayKey(dayKey);
  return DAY_SHORT.format(utcDate(y, m, d));
}

export const monthOf = (dayKey: string) => dayKey.slice(0, 7);

/** Décale un mois « YYYY-MM » de `delta` mois. */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

/** Dernier jour d'un mois « YYYY-MM ». */
export function lastDayOf(month: string): string {
  const next = `${shiftMonth(month, 1)}-01`;
  return addDays(next, -1);
}

/** Une heure « HH:MM » tombe-t-elle après minuit (donc avant la fin de journée) ? */
export function isAfterMidnight(hhmm: string, cutoffMin: number): boolean {
  return cutoffMin > 0 && hhmmToMin(hhmm) < cutoffMin;
}

export { plural as pluralize } from "@/ui/plural";

/** Comme `dayShort` mais sans le point final de « oct. », pour l'insérer au milieu d'une phrase. */
export function dayShortInline(dayKey: string): string {
  const s = dayShort(dayKey);
  return s.endsWith(".") ? s.slice(0, -1) : s;
}
