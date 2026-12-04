"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Clock } from "lucide-react";
import { Button3D } from "./Button3D";
import { Sheet } from "./Sheet";
import { cn } from "./cn";
import { haptics } from "./haptics";
import { formatHHMM, parseHHMM } from "./time";

const ITEM = 44; // hauteur d'une ligne de la roue (px)
const VISIBLE = 5;

interface WheelProps {
  items: readonly number[];
  selected: number;
  onSelect: (v: number) => void;
  label: string;
}

/** Une roue verticale à crans (scroll-snap) : la ligne au centre est la valeur choisie. */
function Wheel({ items, selected, onSelect, label }: WheelProps) {
  const ref = useRef<HTMLUListElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const touching = useRef(false);
  const idx = Math.max(0, items.indexOf(selected));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || touching.current) return;
    const target = idx * ITEM;
    if (Math.abs(el.scrollTop - target) > 1) el.scrollTop = target;
  }, [idx]);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    touching.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      touching.current = false;
      const i = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM)));
      if (items[i] !== selected) {
        haptics.select();
        onSelect(items[i]);
      }
    }, 90);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const move = (delta: number) => {
    const i = Math.min(items.length - 1, Math.max(0, idx + delta));
    if (i !== idx) {
      haptics.select();
      onSelect(items[i]);
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key === "ArrowUp") move(-1);
    else if (e.key === "ArrowDown") move(1);
    else if (e.key === "PageUp") move(-5);
    else if (e.key === "PageDown") move(5);
    else return;
    e.preventDefault();
  };

  const pad = ((VISIBLE - 1) / 2) * ITEM;
  return (
    <ul
      ref={ref}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={undefined}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
      className="wheel relative z-10 m-0 w-20 list-none overflow-y-auto p-0 text-center"
      style={{
        height: ITEM * VISIBLE,
        paddingBlock: pad,
        maskImage: "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)",
      }}
    >
      {items.map((v, i) => (
        <li
          key={v}
          role="option"
          aria-selected={i === idx}
          onClick={() => {
            const el = ref.current;
            if (el) el.scrollTo({ top: i * ITEM, behavior: "smooth" });
          }}
          className={cn(
            "flex cursor-pointer items-center justify-center font-display tabular-nums transition-[font-size,color] duration-150",
            i === idx ? "text-3xl font-bold text-ink" : "text-xl font-medium text-ink-2",
          )}
          style={{ height: ITEM }}
        >
          {String(v).padStart(2, "0")}
        </li>
      ))}
    </ul>
  );
}

export interface TimeWheelProps {
  /** « HH:MM ». */
  value: string;
  onChange: (value: string) => void;
  /** Pas des minutes (1, 5, 10, 15…). Défaut 1. */
  minuteStep?: number;
  className?: string;
}

/** Double roue heures / minutes, à faire défiler du pouce (sans clavier). Utilisable seule ou dans <TimeField/>. */
export function TimeWheel({ value, onChange, minuteStep = 1, className }: TimeWheelProps) {
  const total = parseHHMM(value) ?? 0;
  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  const minutes = useMemo(() => {
    const step = Math.max(1, Math.floor(minuteStep));
    return Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step);
  }, [minuteStep]);
  const h = Math.floor(total / 60);
  const m = total % 60;
  const nearestMinute = minutes.reduce((best, c) => (Math.abs(c - m) < Math.abs(best - m) ? c : best), minutes[0]);

  return (
    <div className={cn("relative mx-auto flex w-fit items-center justify-center gap-1", className)}>
      {/* bande de sélection derrière les roues */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 rounded-2xl bg-mint-soft"
        style={{ height: ITEM }}
      />
      <Wheel items={hours} selected={h} onSelect={(v) => onChange(formatHHMM(v * 60 + nearestMinute))} label="Heures" />
      <span aria-hidden="true" className="relative z-10 font-display text-3xl font-bold text-ink">
        :
      </span>
      <Wheel items={minutes} selected={nearestMinute} onSelect={(v) => onChange(formatHHMM(h * 60 + v))} label="Minutes" />
    </div>
  );
}

export interface TimeFieldProps {
  label: string;
  /** « HH:MM ». */
  value: string;
  onChange: (value: string) => void;
  /** Phrase d'aide sous la roue (ex. « Ta journée se termine vers cette heure. »). */
  hint?: string;
  minuteStep?: number;
  id?: string;
  className?: string;
}

/** Champ d'heure mobile : une ligne qui affiche l'heure, et une feuille avec roues heures / minutes au toucher. */
export function TimeField({ label, value, onChange, hint, minuteStep = 1, id, className }: TimeFieldProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const autoId = useId();
  const fieldId = id ?? autoId;

  const openSheet = useCallback(() => {
    setDraft(value);
    setOpen(true);
  }, [value]);

  return (
    <>
      <button
        id={fieldId}
        type="button"
        onClick={openSheet}
        aria-haspopup="dialog"
        className={cn(
          "tap-none flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-line bg-surface px-4 text-left transition-colors hover:border-mint/60",
          className,
        )}
      >
        <span className="flex items-center gap-2 font-body text-base font-bold text-ink">
          <Clock size={20} className="text-ink-2" aria-hidden />
          {label}
        </span>
        <span className="font-display text-2xl font-semibold tabular-nums text-mint-text" aria-label={`${label} : ${value}`}>
          {value}
        </span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <TimeWheel value={draft} onChange={setDraft} minuteStep={minuteStep} className="my-2" />
        {hint ? <p className="mt-2 text-center text-sm text-ink-2">{hint}</p> : null}
        <Button3D
          block
          className="mt-4"
          haptic="soft"
          onClick={() => {
            onChange(draft);
            setOpen(false);
          }}
        >
          Valider {draft}
        </Button3D>
      </Sheet>
    </>
  );
}
