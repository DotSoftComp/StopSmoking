"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck, CalendarOff, ChevronLeft, ChevronRight, Cloud, Leaf } from "lucide-react";
import { useApp, useCalendar, useStats, useToday } from "@/store";
import { Button3D, Card, Counter, Screen, glyph, haptics, springSoft } from "@/ui";
import { Calendar, CalendarLegend } from "./Calendar";
import { DaySheet } from "./DaySheet";
import { lastDayOf, monthLabel, monthName, monthOf, shiftMonth } from "./format";

/** /journal : calendrier mensuel, résumé du mois, détail d'un jour en feuille. */
export function JournalScreen() {
  const today = useToday();
  const firstDay = useApp((s) => s.profile?.firstDay ?? "");
  const todayKey = today?.dayKey ?? "";
  const currentMonth = monthOf(todayKey || "2000-01-01");
  const minMonth = monthOf(firstDay || todayKey || "2000-01-01");

  const [shown, setShown] = useState<string | null>(null);
  const [dir, setDir] = useState(1);
  const [sheetDay, setSheetDay] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!today) return <Screen title="Journal" tone="paper" />;

  const month = shown ?? currentMonth;
  const canPrev = month > minMonth;
  const canNext = month < currentMonth;

  const go = (delta: number) => {
    const next = shiftMonth(month, delta);
    if (next < minMonth || next > currentMonth) return;
    haptics.select();
    setDir(delta);
    setShown(next === currentMonth ? null : next);
  };

  const open = (dayKey: string) => {
    setSheetDay(dayKey);
    setSheetOpen(true);
  };

  return (
    <Screen
      title="Journal"
      eyebrow="Rattraper, corriger, clore"
      tone="paper"
      right={
        month !== currentMonth ? (
          <Button3D size="sm" variant="ghost" onClick={() => {
              haptics.select();
              setDir(1);
              setShown(null);
            }}>
            Aujourd'hui
          </Button3D>
        ) : undefined
      }
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Mois précédent"
          disabled={!canPrev}
          onClick={() => go(-1)}
          className="tap-none inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink shadow-card transition-transform active:scale-90 disabled:opacity-30"
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
        <h2 className="font-display text-2xl font-semibold" aria-live="polite">
          {monthLabel(month)}
        </h2>
        <button
          type="button"
          aria-label="Mois suivant"
          disabled={!canNext}
          onClick={() => go(1)}
          className="tap-none inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink shadow-card transition-transform active:scale-90 disabled:opacity-30"
        >
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      </div>

      <MonthSummary month={month} />

      <Card tone="solid" padding="md" className="mt-3">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={month}
            initial={{ opacity: 0, x: dir * 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -28 }}
            transition={springSoft}
          >
            <Calendar month={month} firstDay={firstDay} onSelect={open} />
          </motion.div>
        </AnimatePresence>
        <CalendarLegend />
      </Card>

      <MonthHint month={month} onOpenToday={() => open(todayKey)} isCurrent={month === currentMonth} />

      <DaySheet dayKey={sheetDay ?? todayKey} open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </Screen>
  );
}

function Tile({ icon, value, label, fraction = false }: { icon: React.ReactNode; value: number; label: string; fraction?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-2xl bg-surface px-1 py-2.5 text-center shadow-card">
      <span className="text-ink-2" aria-hidden="true">
        {icon}
      </span>
      <Counter value={value} format={fraction ? (v) => glyph(Math.round(v * 4) / 4) : undefined} className="font-display text-2xl font-bold leading-none" />
      <span className="text-[11px] font-extrabold leading-tight text-ink-2">{label}</span>
    </div>
  );
}

/** Jours suivis, off, sous le budget, cigarettes évitées sur le mois affiché. */
function MonthSummary({ month }: { month: string }) {
  const stats = useStats({ from: `${month}-01`, to: lastDayOf(month) });
  const cells = useCalendar(month);
  const under = cells.filter((c) => c.inMonth && c.tone === "under").length;
  return (
    <section aria-label={`Résumé de ${monthName(month)}`} className="grid grid-cols-4 gap-2">
      <Tile icon={<CalendarCheck size={18} />} value={stats?.daysFollowed ?? 0} label="jours suivis" />
      <Tile icon={<CalendarOff size={18} />} value={stats?.daysOff ?? 0} label="jours off" />
      <Tile icon={<Cloud size={18} />} value={under} label="sous le budget" />
      <Tile icon={<Leaf size={18} />} value={stats?.avoided ?? 0} label="cigarettes évitées" fraction />
    </section>
  );
}

function MonthHint({ month, onOpenToday, isCurrent }: { month: string; onOpenToday: () => void; isCurrent: boolean }) {
  const cells = useCalendar(month);
  const hasData = cells.some((c) => c.inMonth && c.tone !== "none" && c.tone !== "future");
  return (
    <div className="mt-4 rounded-card bg-mist/60 p-4 text-sm font-bold text-ink-2">
      <p>
        {hasData
          ? "Touche un jour pour voir ses cigarettes, en ajouter une oubliée, le mettre en off ou le clore."
          : "Rien de noté ce mois-ci pour l'instant. Touche un jour pour ajouter une cigarette oubliée, ou une plage entière d'un coup."}
      </p>
      {isCurrent ? (
        <button type="button" onClick={onOpenToday} className="tap-none mt-2 inline-flex min-h-tap items-center font-display text-base font-semibold text-mint-text underline underline-offset-4">
          Ouvrir aujourd'hui
        </button>
      ) : null}
    </div>
  );
}
