"use client";

import { useAnimate } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { cn, haptics } from "@/ui";

/** Classe commune des champs de saisie : gros, lisibles, focus visible. */
export const inputClass =
  "h-14 w-full rounded-btn border-2 border-line bg-surface px-4 font-display text-xl font-semibold text-ink placeholder:font-body placeholder:text-base placeholder:font-semibold placeholder:text-ink-2/70 focus-visible:border-mint-d";

/** Étiquette + champ + aide. */
export function Field({ id, label, hint, onCard = false, children }: { id: string; label: string; hint?: ReactNode; onCard?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={cn("px-1 font-display text-base font-semibold", onCard ? "text-ink" : "text-onsky")}>
        {label}
      </label>
      {children}
      {hint ? <p className={cn("px-1 text-sm font-semibold", onCard ? "text-ink-2" : "text-onsky-2")}>{hint}</p> : null}
    </div>
  );
}

/** Choix en grosse carte (relief léger, bordure épaisse en bas) : une seule sélection à la fois. */
export function OptionCard({
  selected,
  onClick,
  title,
  description,
  icon,
  className,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => {
        haptics.select();
        onClick();
      }}
      className={cn(
        "tap-none flex min-h-[64px] w-full items-center gap-3 rounded-card border-2 border-b-4 p-3.5 text-left transition-[transform,background-color,border-color] duration-150 ease-spring active:translate-y-0.5 active:border-b-2",
        selected ? "border-mint-d bg-mint-soft" : "border-line bg-surface hover:border-mint/60",
        className,
      )}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
            selected ? "bg-mint text-mint-ink" : "bg-mist text-ink-2",
          )}
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-semibold leading-tight text-ink">{title}</span>
        {description ? <span className="mt-0.5 block text-sm font-semibold leading-snug text-ink-2">{description}</span> : null}
        {children}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "h-6 w-6 shrink-0 rounded-full border-2 transition-colors",
          selected ? "border-mint-d bg-mint shadow-[inset_0_0_0_4px_rgb(var(--mint-soft))]" : "border-line bg-surface",
        )}
      />
    </button>
  );
}

/** Rond « − » / « + » avec appui long qui répète. */
function RoundStep({ label, onStep, children, disabled }: { label: string; onStep: () => void; children: ReactNode; disabled?: boolean }) {
  const timer = useRef<number | undefined>(undefined);
  const repeat = useRef<number | undefined>(undefined);
  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    window.clearInterval(repeat.current);
  }, []);
  useEffect(() => stop, [stop]);
  const start = () => {
    onStep();
    stop();
    timer.current = window.setTimeout(() => {
      repeat.current = window.setInterval(onStep, 90);
    }, 420);
  };
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={(e) => {
        // Le clavier (Entrée, Espace) déclenche un clic sans appui préalable.
        if (e.detail === 0) onStep();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="tap-none flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-line bg-surface text-ink shadow-edge-mist transition-transform duration-100 ease-spring active:translate-y-1 active:shadow-[0_1px_0_rgb(var(--mist))] disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/** Grand sélecteur numérique : − / saisie directe (clavier numérique) / +, rebond à chaque changement. */
export function BigStepper({
  value,
  min,
  max,
  onChange,
  label,
  unit,
  id,
  className,
  compact = false,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
  unit?: string;
  id: string;
  className?: string;
  compact?: boolean;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [text, setText] = useState(String(value));
  const first = useRef(true);

  useEffect(() => {
    setText(String(value));
    if (first.current) {
      first.current = false;
      return;
    }
    if (scope.current) void animate(scope.current, { scale: [1, 1.14, 1] }, { duration: 0.28 });
  }, [value, animate, scope]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const step = (d: number) => {
    haptics.select();
    onChange(clamp(value + d));
  };

  return (
    <div className={cn("flex items-center justify-between gap-2", className)} role="group" aria-label={label}>
      <RoundStep label={`Moins : ${label}`} onStep={() => step(-1)} disabled={value <= min}>
        <Minus size={30} strokeWidth={3} aria-hidden />
      </RoundStep>
      <div ref={scope} className="flex min-w-0 flex-1 flex-col items-center">
        <input
          id={id}
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="done"
          autoComplete="off"
          aria-label={label}
          value={text}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
            setText(digits);
            if (digits !== "") {
              const n = Number(digits);
              if (n >= min) onChange(clamp(n));
            }
          }}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setText(String(value))}
          className="w-full bg-transparent text-center font-display font-bold tabular-nums text-ink outline-offset-4"
          style={{ fontSize: compact ? "3.5rem" : "5.25rem", lineHeight: 1.05 }}
        />
        {unit ? <span className="text-center font-display text-lg font-semibold leading-tight text-ink-2">{unit}</span> : null}
      </div>
      <RoundStep label={`Plus : ${label}`} onStep={() => step(1)} disabled={value >= max}>
        <Plus size={30} strokeWidth={3} aria-hidden />
      </RoundStep>
    </div>
  );
}
