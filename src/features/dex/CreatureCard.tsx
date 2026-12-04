"use client";

import { memo } from "react";
import { Lock, Sparkles } from "lucide-react";
import { Souffle } from "@/art";
import type { CreatureEntry } from "@/store";
import { RARITIES, TYPE_COLORS, cn } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";

export interface CreatureCardProps {
  entry: CreatureEntry;
  index: number;
  onOpen: (id: string) => void;
  /** Version compacte (mode familles). */
  compact?: boolean;
}

const STARS = ["", "✦", "✦✦"];

/** Fond coloré par le type : halo doux derrière le dessin. */
function halo(color: string | null): string {
  const c = color ?? "#B8C4DA";
  return `radial-gradient(closest-side at 50% 55%, ${c}66 0%, ${c}2a 55%, transparent 100%)`;
}

function CreatureCardView({ entry, index, onOpen, compact = false }: CreatureCardProps) {
  const { state, creature } = entry;
  const typeColor = entry.type ? (TYPE_COLORS[entry.type] ?? null) : null;
  const rarity = entry.rarity ? RARITIES[entry.rarity] : null;
  const owned = state === "discovered" || state === "evolved";
  const locked = state === "locked";
  const art = compact ? 64 : 76;

  const name = entry.displayName ?? "???";
  const aria = locked
    ? `Créature numéro ${entry.num}, encore cachée`
    : owned
      ? `${name}, numéro ${entry.num}, ${entry.type}, ${rarity?.label}${entry.isNew ? ", nouvelle" : ""}`
      : `Créature numéro ${entry.num}, ${entry.type}, ${rarity?.label}, à découvrir${entry.inEgg ? ", dans un œuf" : ""}`;

  return (
    <button
      type="button"
      onClick={() => onOpen(entry.id)}
      aria-label={aria}
      style={{
        animationDelay: `${Math.min(index, 14) * 32}ms`,
        borderColor: owned && rarity ? `${rarity.color}99` : undefined,
        // Toutes les cartes du catalogue sont dans le DOM : le navigateur ne dessine que celles qui sont à l'écran.
        containIntrinsicSize: compact ? "auto 150px" : "auto 168px",
      }}
      className={cn(
        "tap-none group relative flex animate-slide-up flex-col items-center overflow-hidden rounded-[22px] border-2 px-1.5 pb-2 pt-1.5 text-center [content-visibility:auto]",
        "transition-transform duration-200 ease-spring active:scale-[0.94] focus-visible:outline-focus",
        owned && "bg-surface shadow-card",
        state === "preview" && "border-dashed border-line bg-surface/70",
        locked && "border-line bg-mist/60",
        entry.state === "evolved" && "shadow-[0_0_0_2px_rgb(var(--sun)/0.35),0_6px_18px_rgb(var(--shadow)/0.12)]",
      )}
    >
      <span className="flex w-full items-center justify-between px-1 font-display text-[0.6875rem] font-semibold tracking-wide text-ink-2">
        <span>#{entry.num}</span>
        {rarity && !locked ? (
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: rarity.color }} />
        ) : locked ? (
          <Lock size={11} aria-hidden="true" />
        ) : null}
      </span>

      <span className="relative mt-0.5 flex w-full justify-center py-0.5" style={{ background: locked ? undefined : halo(typeColor) }}>
        {locked ? (
          <span
            aria-hidden="true"
            className="flex items-center justify-center rounded-full bg-mist font-display font-bold text-ink-2/70"
            style={{ width: art - 12, height: art - 12, marginBlock: 6, fontSize: art * 0.42 }}
          >
            ?
          </span>
        ) : (
          <Souffle
            form={entry.id}
            mood={owned ? creature.visual.expression : "calm"}
            size={art}
            locked={!owned}
            animated={false}
            label={false}
            className="drop-shadow-[0_3px_4px_rgb(var(--shadow)/0.12)]"
          />
        )}
        {entry.isNew ? (
          <span className="absolute -right-0.5 top-0 inline-flex items-center gap-0.5 rounded-full bg-sun px-1.5 py-0.5 font-display text-[0.625rem] font-bold uppercase leading-none text-sun-ink shadow-[0_2px_0_rgb(var(--sun-d))]">
            <Sparkles size={9} aria-hidden="true" />
            Nouveau
          </span>
        ) : null}
        {entry.inEgg ? (
          <span className="absolute -left-0.5 top-0 rounded-full bg-lav px-1.5 py-0.5 font-display text-[0.625rem] font-bold leading-none text-lav-ink">
            Œuf
          </span>
        ) : null}
      </span>

      <span
        className={cn(
          "mt-0.5 line-clamp-1 w-full px-0.5 font-display text-[0.8125rem] font-semibold leading-tight",
          owned ? "text-ink" : "text-ink-2",
        )}
      >
        {name}
      </span>

      {owned ? (
        <span className="mt-0.5 flex items-center justify-center gap-1 text-[0.6875rem] font-bold text-ink-2">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: typeColor ?? undefined }} />
          <span className="line-clamp-1">{entry.type}</span>
          {entry.stage > 1 ? <span aria-hidden="true" className="text-sun-text">{STARS[entry.stage - 1]}</span> : null}
        </span>
      ) : state === "preview" ? (
        <span className="mt-1 flex w-full flex-col items-center gap-1 px-1">
          <span className="flex items-center gap-1 text-[0.6875rem] font-bold text-ink-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: typeColor ?? undefined }} />
            <span className="line-clamp-1">{entry.type}</span>
          </span>
          {entry.progress !== null && !entry.inEgg ? <MeterBar value={entry.progress} height={5} tone="lav" /> : null}
        </span>
      ) : (
        <span className="mt-0.5 text-[0.6875rem] font-bold text-ink-2/70">À découvrir</span>
      )}
    </button>
  );
}

/** Les entrées sont recréées à chaque calcul du store : on compare ce qui s'affiche vraiment. */
function same(a: CreatureCardProps, b: CreatureCardProps): boolean {
  const x = a.entry;
  const y = b.entry;
  return (
    a.index === b.index &&
    a.onOpen === b.onOpen &&
    a.compact === b.compact &&
    x.id === y.id &&
    x.state === y.state &&
    x.displayName === y.displayName &&
    x.isNew === y.isNew &&
    x.inEgg === y.inEgg &&
    x.type === y.type &&
    x.rarity === y.rarity &&
    (x.progress === null ? y.progress === null : y.progress !== null && Math.round(x.progress * 20) === Math.round(y.progress * 20))
  );
}

export const CreatureCard = memo(CreatureCardView, same);
