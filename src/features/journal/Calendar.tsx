"use client";

import { useMemo } from "react";
import { Check } from "lucide-react";
import { selectDay, useApp, useCalendar } from "@/store";
import type { CalendarCell, DayView } from "@/store";
import { cigarettes, cn, glyph, haptics } from "@/ui";
import { dayLong } from "./format";

const WEEKDAYS: ReadonlyArray<{ short: string; long: string }> = [
  { short: "L", long: "lundi" },
  { short: "M", long: "mardi" },
  { short: "M", long: "mercredi" },
  { short: "J", long: "jeudi" },
  { short: "V", long: "vendredi" },
  { short: "S", long: "samedi" },
  { short: "D", long: "dimanche" },
];

const HATCH = "repeating-linear-gradient(135deg, rgb(var(--mist)) 0 5px, rgb(var(--surface)) 5px 10px)";

function describe(cell: CalendarCell, view: DayView | null): string {
  const base = dayLong(cell.dayKey);
  const parts: string[] = [base];
  if (cell.isToday) parts.push("aujourd'hui");
  if (cell.tone === "future") parts.push("pas encore arrivé");
  else if (cell.tone === "off") parts.push("jour off");
  else if (cell.tone === "none") parts.push("rien de noté");
  else {
    parts.push(cigarettes(cell.count ?? 0));
    parts.push(cell.tone === "over" ? "au-dessus du budget" : "sous le budget");
  }
  if (view?.status === "clos") parts.push("journée close");
  return parts.join(", ");
}

export interface CalendarProps {
  month: string;
  firstDay: string;
  onSelect: (dayKey: string) => void;
}

/** Calendrier mensuel (lundi d'abord) : menthe sous le budget, lavande au-dessus, hachuré en jour off, contour pour aujourd'hui. */
export function Calendar({ month, firstDay, onSelect }: CalendarProps) {
  const cells = useCalendar(month);
  const rev = useApp((s) => s.rev);
  // Statut « clos » de chaque case (le calendrier du store ne le porte pas).
  const views = useMemo(() => {
    const state = useApp.getState();
    const map = new Map<string, DayView | null>();
    for (const c of cells) if (c.inMonth) map.set(c.dayKey, selectDay(state, c.dayKey));
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells, rev]);

  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1.5" aria-hidden="true">
        {WEEKDAYS.map((d, i) => (
          <div key={i} className="text-center text-xs font-extrabold uppercase tracking-wider text-ink-2">
            {d.short}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Calendrier du mois">
        {cells.map((c) => {
          if (!c.inMonth) return <div key={c.dayKey} aria-hidden="true" className="h-[54px]" />;
          const beforeStart = c.dayKey < firstDay;
          const disabled = c.tone === "future" || beforeStart;
          const view = views.get(c.dayKey) ?? null;
          const closed = view?.status === "clos";
          const day = Number(c.dayKey.slice(8));
          return (
            <button
              key={c.dayKey}
              type="button"
              disabled={disabled}
              aria-label={describe(c, view)}
              aria-current={c.isToday ? "date" : undefined}
              onClick={() => {
                haptics.select();
                onSelect(c.dayKey);
              }}
              className={cn(
                "tap-none relative flex h-[54px] flex-col items-center justify-center rounded-chip text-ink transition-transform duration-150 ease-spring active:scale-90 disabled:active:scale-100",
                c.tone === "under" && "bg-mint-soft",
                c.tone === "over" && "bg-lav-soft",
                c.tone === "none" && "border border-line bg-surface",
                c.tone === "off" && "border border-line text-ink-2",
                c.tone === "future" && "border border-dashed border-line bg-transparent",
                disabled && "cursor-default opacity-40",
                c.isToday && "ring-[3px] ring-ink ring-offset-2 ring-offset-surface-2",
              )}
              style={c.tone === "off" ? { backgroundImage: HATCH } : undefined}
            >
              <span className={cn("font-display text-base leading-none", c.isToday ? "font-bold" : "font-semibold")}>{day}</span>
              {c.count !== null && c.tone !== "off" ? (
                <span
                  className={cn(
                    "mt-1 text-[11px] font-extrabold leading-none",
                    c.tone === "over" ? "text-lav-text" : "text-mint-text",
                  )}
                  aria-hidden="true"
                >
                  {glyph(c.count)}
                </span>
              ) : (
                <span className="mt-1 h-[11px]" aria-hidden="true" />
              )}
              {closed ? (
                <span aria-hidden="true" className="absolute right-1 top-1 text-mint-text">
                  <Check size={11} strokeWidth={3.5} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Légende des couleurs du calendrier. */
export function CalendarLegend() {
  const item = "flex items-center gap-1.5 text-xs font-bold text-ink-2";
  const swatch = "inline-block h-4 w-4 rounded-[5px] border border-line";
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Légende">
      <li className={item}>
        <span className={cn(swatch, "bg-mint-soft")} aria-hidden="true" />
        Sous le budget
      </li>
      <li className={item}>
        <span className={cn(swatch, "bg-lav-soft")} aria-hidden="true" />
        Au-dessus
      </li>
      <li className={item}>
        <span className={swatch} style={{ backgroundImage: HATCH }} aria-hidden="true" />
        Jour off
      </li>
      <li className={item}>
        <Check size={14} strokeWidth={3.5} className="text-mint-text" aria-hidden="true" />
        Journée close
      </li>
    </ul>
  );
}
