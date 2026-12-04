"use client";

import type { ReactNode } from "react";
import { ChevronDown, ChevronLeft } from "lucide-react";
import { TRIGGERS } from "@/engine";
import { Chip, TimeWheel, cn, haptics } from "@/ui";

/** Ligne « retour au jour » en haut d'un panneau. */
export function BackRow({ onClick, children = "Retour au jour" }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => {
        haptics.tap();
        onClick();
      }}
      className="tap-none -ml-2 mb-1 inline-flex min-h-tap items-center gap-1 rounded-xl px-2 font-display text-base font-semibold text-mint-text"
    >
      <ChevronLeft size={20} aria-hidden="true" />
      {children}
    </button>
  );
}

/** Choix facultatif d'un déclencheur (un seul à la fois, on peut le retirer en le retouchant). */
export function TriggerPicker({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div>
      <p className="mb-2 font-display text-base font-semibold">Un déclencheur ? <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span></p>
      <ul className="flex flex-wrap gap-2">
        {TRIGGERS.map((t) => (
          <li key={t.id}>
            <Chip selected={value === t.id} onClick={() => onChange(value === t.id ? null : t.id)}>
              {t.label}
            </Chip>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Une ligne d'heure qui se déplie en roues heures / minutes (évite d'empiler des feuilles). */
export function InlineTimeRow({
  label,
  value,
  open,
  onToggle,
  onChange,
  minuteStep = 1,
}: {
  label: string;
  value: string;
  open: boolean;
  onToggle: () => void;
  onChange: (v: string) => void;
  minuteStep?: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-line bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          haptics.tap();
          onToggle();
        }}
        className="tap-none flex min-h-[56px] w-full items-center justify-between gap-3 px-4 text-left"
      >
        <span className="font-body text-base font-bold">{label}</span>
        <span className="flex items-center gap-2">
          <span className="font-display text-2xl font-semibold tabular-nums text-mint-text" aria-label={`${label} : ${value}`}>
            {value}
          </span>
          <ChevronDown size={20} className={cn("text-ink-2 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
        </span>
      </button>
      {open ? (
        <div className="border-t border-line bg-surface-2 py-2">
          <TimeWheel value={value} onChange={onChange} minuteStep={minuteStep} />
        </div>
      ) : null}
    </div>
  );
}

export { DetailsBlock, PortionPicker } from "@/features/context/ContextFields";
