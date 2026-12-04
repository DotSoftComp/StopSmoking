"use client";

import { useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { cn } from "./cn";
import { haptics } from "./haptics";
import { springSnappy } from "./motion";

export interface SegmentedTab<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedTabsProps<T extends string> {
  tabs: ReadonlyArray<SegmentedTab<T>>;
  value: T;
  onChange: (id: T) => void;
  /** Nom accessible de la liste d'onglets. */
  ariaLabel: string;
  /** Préfixe des ids : l'onglet porte `${idBase}-tab-${id}`, le panneau doit porter `${idBase}-panel-${id}`. */
  idBase?: string;
  className?: string;
}

/** Id du panneau associé à un onglet (à poser sur le conteneur du contenu, avec role="tabpanel"). */
export function segmentedPanelProps(idBase: string, id: string): { id: string; role: "tabpanel"; "aria-labelledby": string; tabIndex: 0 } {
  return { id: `${idBase}-panel-${id}`, role: "tabpanel", "aria-labelledby": `${idBase}-tab-${id}`, tabIndex: 0 };
}

/** Onglets segmentés (pastille qui glisse à ressort), navigation aux flèches, cibles ≥ 44 px. */
export function SegmentedTabs<T extends string>({ tabs, value, onChange, ariaLabel, idBase, className }: SegmentedTabsProps<T>) {
  const auto = useId();
  const base = idBase ?? auto;
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.id === value);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    haptics.select();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <LayoutGroup id={`seg-${base}`}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={onKey}
        className={cn("flex gap-1 rounded-2xl bg-surface/80 p-1 shadow-card backdrop-blur-md", className)}
      >
        {tabs.map((t, i) => {
          const selected = t.id === value;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              id={`${base}-tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${base}-panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => {
                if (!selected) {
                  haptics.select();
                  onChange(t.id);
                }
              }}
              className={cn(
                "tap-none relative flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 font-display text-[0.9375rem] font-semibold transition-colors",
                selected ? "text-mint-ink" : "text-ink-2 hover:text-ink",
              )}
            >
              {selected ? (
                <motion.span
                  layoutId="seg-pill"
                  transition={springSnappy}
                  className="absolute inset-0 rounded-xl bg-mint shadow-[0_3px_0_rgb(var(--mint-d))]"
                  aria-hidden="true"
                />
              ) : null}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {t.icon ? <span className="inline-flex [&>svg]:h-4 [&>svg]:w-4" aria-hidden="true">{t.icon}</span> : null}
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
