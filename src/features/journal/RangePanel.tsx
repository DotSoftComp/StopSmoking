"use client";

import { useMemo, useState } from "react";
import { ListPlus, Minus, Plus } from "lucide-react";
import { clockOf, formatCigarettes, minToHhmm, spreadInRange } from "@/engine";
import type { Portion } from "@/engine";
import { StoreError, getNow, useApp } from "@/store";
import type { DayView } from "@/store";
import { Button3D, haptics, toast } from "@/ui";
import { InlineTimeRow, BackRow, PortionPicker } from "./parts";

export interface RangePanelProps {
  day: DayView;
  onBack: () => void;
}

/** « N cigarettes entre HH:MM et HH:MM » : réparties régulièrement dans la plage. */
export function RangePanel({ day, onBack }: RangePanelProps) {
  const cutoff = useApp((s) => s.profile?.cutoffMin ?? 120);
  const wake = useApp((s) => s.profile?.wakeMin ?? 480);
  const tz = useApp((s) => s.profile?.tz);

  const [n, setN] = useState(3);
  const [portion, setPortion] = useState<Portion>(1);
  const [from, setFrom] = useState(() => (day.isToday ? minToHhmm(Math.min(wake, 14 * 60)) : "14:00"));
  const [to, setTo] = useState(() => (day.isToday ? clockOf(getNow(), tz) : "18:00"));
  const [open, setOpen] = useState<"from" | "to" | null>(null);

  const plan = useMemo(() => {
    try {
      const all = spreadInRange(day.dayKey, from, to, n, cutoff, tz);
      const limit = getNow() + 60_000;
      const kept = all.filter((ts) => ts <= limit);
      return { all, kept };
    } catch {
      return { all: [] as number[], kept: [] as number[] };
    }
  }, [day.dayKey, from, to, n, cutoff, tz]);

  const times = plan.kept.map((ts) => clockOf(ts, tz));
  const skipped = plan.all.length - plan.kept.length;
  const wraps = from > to;

  const submit = () => {
    try {
      const ids = useApp.getState().addSmokesInRange(day.dayKey, from, to, n, { portion });
      toast({
        message: `${formatCigarettes(ids.length * portion)} ajoutée${ids.length * portion >= 2 ? "s" : ""}`,
        tone: "success",
        action: {
          label: "Annuler",
          onAction: () => ids.forEach((id) => useApp.getState().deleteSmoke(id)),
        },
      });
      onBack();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible d'ajouter ces cigarettes.");
    }
  };

  const step = (d: number) => {
    haptics.select();
    setN((v) => Math.min(60, Math.max(1, v + d)));
  };

  return (
    <div>
      <BackRow onClick={onBack} />
      <p className="mb-3 text-base text-ink-2">Tu as oublié de noter plusieurs cigarettes ? Dis-moi combien et sur quelle plage : je les répartis pour toi.</p>

      <div className="flex items-center justify-between rounded-2xl border-2 border-line bg-surface px-3 py-2">
        <span className="font-body text-base font-bold" id="nb">Combien ?</span>
        <div className="flex items-center gap-2" role="group" aria-labelledby="nb">
          <button
            type="button"
            aria-label="Une de moins"
            disabled={n <= 1}
            onClick={() => step(-1)}
            className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink transition-transform active:scale-90 disabled:opacity-40"
          >
            <Minus size={20} aria-hidden="true" />
          </button>
          <output aria-live="polite" className="min-w-[3ch] text-center font-display text-3xl font-bold tabular-nums">
            {n}
          </output>
          <button
            type="button"
            aria-label="Une de plus"
            disabled={n >= 60}
            onClick={() => step(1)}
            className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mint text-mint-ink transition-transform active:scale-90 disabled:opacity-40"
          >
            <Plus size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3">
        <PortionPicker value={portion} onChange={setPortion} label="Quelle portion chacune ?" />
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <InlineTimeRow label="Entre" value={from} open={open === "from"} onToggle={() => setOpen(open === "from" ? null : "from")} onChange={setFrom} minuteStep={5} />
        <InlineTimeRow label="et" value={to} open={open === "to"} onToggle={() => setOpen(open === "to" ? null : "to")} onChange={setTo} minuteStep={5} />
      </div>

      <div aria-live="polite" className="mt-3 min-h-[3.5rem] rounded-2xl bg-mist/70 p-3 text-sm">
        {times.length === 0 ? (
          <p className="font-bold text-ink-2">Ces heures ne sont pas encore arrivées : choisis une plage plus tôt dans la journée.</p>
        ) : (
          <>
            <p className="font-bold">
              {times.length} {portion === 1 ? `cigarette${times.length > 1 ? "s" : ""}` : `portion${times.length > 1 ? "s" : ""}`} aux heures suivantes
              {portion === 1 ? "" : ` (${formatCigarettes(times.length * portion)} en tout)`} :
            </p>
            <p className="mt-1 font-display text-base font-semibold tabular-nums text-mint-text">{times.length > 12 ? `${times.slice(0, 12).join(" · ")} …` : times.join(" · ")}</p>
            {skipped > 0 ? <p className="mt-1 font-bold text-ink-2">{skipped} autre{skipped > 1 ? "s" : ""} tomberai{skipped > 1 ? "ent" : "t"} dans le futur : elle{skipped > 1 ? "s sont" : " est"} ignorée{skipped > 1 ? "s" : ""}.</p> : null}
            {wraps ? <p className="mt-1 font-bold text-ink-2">La plage passe minuit.</p> : null}
          </>
        )}
      </div>

      <Button3D size="lg" block className="mt-4" icon={<ListPlus size={22} />} haptic="soft" disabled={times.length === 0} onClick={submit}>
        {portion === 1 ? `Ajouter ${times.length || n} cigarette${(times.length || n) > 1 ? "s" : ""}` : `Ajouter ${times.length || n} × ${portion === 0.5 ? "½" : portion === 0.25 ? "¼" : "¾"}`}
      </Button3D>
    </div>
  );
}
