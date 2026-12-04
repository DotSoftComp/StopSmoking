"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { COMPANIES, EMOTIONS, INTENSITIES, NOTE_MAX, PLACES, PORTIONS, TRIGGERS, portionLabel, rankByUse } from "@/engine";
import type { ContextPatch, Option, Portion, Smoke, SmokeContext } from "@/engine";
import { useApp } from "@/store";
import { cn, haptics } from "@/ui";

/**
 * Choix récents : les options les plus fréquentes sur les dernières cigarettes passent en premier.
 * L'ordre est figé à l'ouverture du composant : une puce touchée ne saute jamais sous le doigt.
 */
export function useRankedOptions() {
  const [ranked] = useState(() => rankedFrom(useApp.getState().journal.smokes));
  return ranked;
}

export function rankedFrom(smokes: ReadonlyArray<Smoke>) {
  const sorted = [...smokes].sort((a, b) => a.ts - b.ts);
  const rank = <T extends string>(list: ReadonlyArray<Option<T>>, pick: (s: Smoke) => string | undefined): Array<Option<T>> => {
    const order = rankByUse(
      list.map((o) => o.id),
      sorted.map(pick),
    );
    return order.map((id) => list.find((o) => o.id === id) as Option<T>);
  };
  return {
    triggers: rank(TRIGGERS as ReadonlyArray<Option>, (s) => s.trigger),
    emotions: rank(EMOTIONS, (s) => s.context?.emotion),
    places: rank(PLACES, (s) => s.context?.place),
  };
}

/** Puce à toucher de l'écran « pourquoi » : cible ≥ 44 px, état exposé en aria-pressed. */
export function PickChip({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => {
        haptics.select();
        onClick();
      }}
      className={cn(
        "tap-none inline-flex min-h-tap shrink-0 items-center justify-center gap-1.5 rounded-2xl border-2 px-3 font-body text-sm font-extrabold transition-colors duration-150",
        selected ? "border-mint-d bg-mint-soft text-ink" : "border-line bg-surface-2 text-ink hover:border-mint/60",
        className,
      )}
    >
      {children}
    </button>
  );
}

function Group({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="px-0.5 pb-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-2">
        {label}
        {hint ? <span className="ml-1.5 font-bold normal-case tracking-normal">{hint}</span> : null}
      </p>
      {children}
    </div>
  );
}

const INTENSITY_WORD = ["Légère", "Moyenne", "Marquée", "Forte", "Très forte"];

export interface DetailFieldsProps {
  context: SmokeContext;
  onChange: (patch: ContextPatch) => void;
  /** Proposer la case « Automatique / réflexe » (une cigarette, pas une envie tenue). */
  showAutomatic?: boolean;
  /** Libellé de l'intensité. */
  intensityLabel?: string;
  /** Appelé quand le champ de note prend ou perd le focus (la carte flottante attend la fin de la frappe). */
  onNoteFocus?: (focused: boolean) => void;
}

/**
 * Détails facultatifs : émotion, lieu, avec qui, intensité de l'envie, réflexe, note libre.
 * Tout est à toucher, rien n'est jamais obligatoire ; retoucher une puce la retire.
 */
export function DetailFields({ context, onChange, showAutomatic = true, intensityLabel = "Intensité de l'envie", onNoteFocus }: DetailFieldsProps) {
  const ranked = useRankedOptions();
  return (
    <div className="flex flex-col gap-3.5">
      <Group label="Ce que je ressens">
        <div className="flex flex-wrap gap-1.5">
          {ranked.emotions.map((o) => (
            <PickChip key={o.id} selected={context.emotion === o.id} onClick={() => onChange({ emotion: context.emotion === o.id ? null : (o.id as SmokeContext["emotion"]) })}>
              {o.label}
            </PickChip>
          ))}
        </div>
      </Group>
      <Group label="Où">
        <div className="flex flex-wrap gap-1.5">
          {ranked.places.map((o) => (
            <PickChip key={o.id} selected={context.place === o.id} onClick={() => onChange({ place: context.place === o.id ? null : (o.id as SmokeContext["place"]) })}>
              {o.label}
            </PickChip>
          ))}
        </div>
      </Group>
      <Group label="Avec qui">
        <div className="flex flex-wrap gap-1.5">
          {COMPANIES.map((o) => (
            <PickChip key={o.id} selected={context.company === o.id} onClick={() => onChange({ company: context.company === o.id ? null : o.id })}>
              {o.label}
            </PickChip>
          ))}
        </div>
      </Group>
      <Group label={intensityLabel} hint="de 1 à 5">
        <div className="grid grid-cols-5 gap-1.5">
          {INTENSITIES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={context.intensity === n}
              aria-label={`${n} sur 5, ${INTENSITY_WORD[n - 1].toLowerCase()}`}
              onClick={() => {
                haptics.select();
                onChange({ intensity: context.intensity === n ? null : n });
              }}
              className={cn(
                "tap-none flex min-h-tap flex-col items-center justify-center rounded-2xl border-2 py-1 transition-colors duration-150",
                context.intensity === n ? "border-lav-d bg-lav-soft text-ink" : "border-line bg-surface-2 text-ink",
              )}
            >
              <span className="font-display text-lg font-bold leading-none">{n}</span>
              <span className="mt-0.5 text-[10px] font-extrabold leading-none text-ink-2">{INTENSITY_WORD[n - 1]}</span>
            </button>
          ))}
        </div>
      </Group>
      {showAutomatic ? (
        <PickChip selected={context.automatic === true} onClick={() => onChange({ automatic: context.automatic ? null : true })} className="justify-start text-left">
          <span className="flex flex-col items-start leading-tight">
            <span>Automatique / réflexe</span>
            <span className="text-xs font-bold text-ink-2">Je n&apos;avais pas vraiment envie</span>
          </span>
        </PickChip>
      ) : null}
      <NoteField value={context.note ?? ""} onCommit={(note) => onChange({ note: note || null })} onFocusChange={onNoteFocus} />
    </div>
  );
}

/** Note libre courte : enregistrée à la volée (pause de frappe, sortie du champ, fermeture de la carte). */
export function NoteField({ value, onCommit, onFocusChange }: { value: string; onCommit: (v: string) => void; onFocusChange?: (focused: boolean) => void }) {
  const [text, setText] = useState(value);
  const last = useRef(value);
  const dirty = useRef(false);
  const timer = useRef<number | null>(null);
  const commit = useRef(onCommit);
  commit.current = onCommit;
  const textRef = useRef(text);
  textRef.current = text;

  // Valeur modifiée ailleurs (annuler, autre carte) : on suit.
  useEffect(() => {
    if (!dirty.current && value !== last.current) {
      last.current = value;
      setText(value);
    }
  }, [value]);

  const flush = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current) return;
    dirty.current = false;
    const v = textRef.current.replace(/\s+/g, " ").trim().slice(0, NOTE_MAX);
    last.current = v;
    commit.current(v);
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  return (
    <label className="block">
      <span className="px-0.5 pb-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-2">Une note</span>
      <input
        type="text"
        value={text}
        maxLength={NOTE_MAX}
        placeholder="Quelques mots, si tu veux"
        enterKeyHint="done"
        onFocus={() => onFocusChange?.(true)}
        onChange={(e) => {
          setText(e.target.value);
          dirty.current = true;
          if (timer.current !== null) window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => flushRef.current(), 700);
        }}
        onBlur={() => {
          flush();
          onFocusChange?.(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className="mt-1 h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-base font-bold text-ink outline-none placeholder:font-semibold placeholder:text-ink-2/60 focus:border-lav"
      />
    </label>
  );
}

/** Bouton « Plus de détails » qui déplie les champs. */
export function MoreToggle({ open, onToggle, filled }: { open: boolean; onToggle: () => void; filled?: boolean }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => {
        haptics.tap();
        onToggle();
      }}
      className="tap-none inline-flex min-h-tap items-center gap-1.5 rounded-2xl px-2 font-display text-base font-semibold text-mint-text"
    >
      {open ? "Moins de détails" : filled ? "Modifier les détails" : "Plus de détails"}
      <ChevronDown size={18} className={cn("transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
    </button>
  );
}

/** Portion fumée : ¼ · ½ · ¾ · entière (entière par défaut). */
export function PortionPicker({ value, onChange, label = "Quelle portion ?" }: { value: Portion; onChange: (p: Portion) => void; label?: string }) {
  return (
    <div>
      <p className="mb-2 font-display text-base font-semibold">{label}</p>
      <div role="group" aria-label="Portion fumée" className="grid grid-cols-4 gap-1.5">
        {PORTIONS.map((p) => (
          <PickChip key={p} selected={value === p} onClick={() => onChange(p)} className="px-1">
            <span className={p === 1 ? "text-sm" : "font-display text-xl leading-none"}>{p === 1 ? "Entière" : portionLabel(p)}</span>
          </PickChip>
        ))}
      </div>
    </div>
  );
}

/** « Plus de détails » : émotion, lieu, avec qui, intensité, réflexe, note. Ouvert d'office s'il y a déjà des détails. */
export function DetailsBlock({
  context,
  onChange,
  showAutomatic = true,
}: {
  context: SmokeContext;
  onChange: (patch: ContextPatch) => void;
  showAutomatic?: boolean;
}) {
  const filled = Object.keys(context).length > 0;
  const [open, setOpen] = useState(filled);
  return (
    <div>
      <div className="-ml-2">
        <MoreToggle open={open} filled={filled} onToggle={() => setOpen((v) => !v)} />
      </div>
      {open ? (
        <div className="pt-1">
          <DetailFields context={context} onChange={onChange} showAutomatic={showAutomatic} />
        </div>
      ) : null}
    </div>
  );
}
