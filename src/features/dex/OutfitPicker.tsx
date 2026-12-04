"use client";

import { memo, useId, useState } from "react";
import { Ban, Lock } from "lucide-react";
import { Souffle } from "@/art";
import type { Leaf } from "@/engine";
import type { OutfitEntry } from "@/store";
import { RarityChip, cn, haptics } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";
import { SegmentedTabs, segmentedPanelProps } from "@/ui/SegmentedTabs";
import { SLOT_LABEL, SLOT_ORDER, leafLine } from "./format";
import type { Slot } from "./format";

export type Worn = Record<Slot, string>;
export const NO_OUTFIT: Worn = { hat: "none", face: "none", neck: "none", held: "none" };

const SLOT_SHORT: Record<Slot, string> = { hat: "Tête", face: "Visage", neck: "Cou", held: "Objet" };

interface TileProps {
  entry: OutfitEntry;
  worn: boolean;
  focused: boolean;
  onPick: (e: OutfitEntry) => void;
}

const Tile = memo(function Tile({ entry, worn, focused, onPick }: TileProps) {
  const locked = !entry.owned;
  return (
    <button
      type="button"
      onClick={() => onPick(entry)}
      aria-pressed={entry.owned ? worn : undefined}
      aria-label={locked ? `${entry.name}, verrouillée` : `${entry.name}${worn ? ", portée" : ""}`}
      className={cn(
        "tap-none relative flex aspect-square min-h-[44px] flex-col items-center justify-center rounded-2xl border-2 bg-surface-2 transition-transform duration-200 ease-spring active:scale-90",
        worn ? "border-mint-d bg-mint-soft" : focused ? "border-lav" : "border-transparent",
      )}
    >
      <span className={cn("block", locked && "opacity-35 grayscale")}>
        <Souffle {...{ [entry.slot]: entry.id }} size={50} animated={false} label={false} />
      </span>
      {locked ? (
        <span className="absolute bottom-1 right-1 rounded-full bg-surface p-1 text-ink-2 shadow-card" aria-hidden="true">
          <Lock size={11} />
        </span>
      ) : null}
    </button>
  );
});

interface Props {
  outfits: OutfitEntry[];
  worn: Worn;
  onWear: (slot: Slot, id: string) => void;
  leaves?: ReadonlyMap<string, Leaf[]>;
  /** Montre aussi les tenues verrouillées avec leur condition (garde-robe). */
  showLocked?: boolean;
  idBase?: string;
}

/** Choix des tenues par emplacement : tuiles essayables, tenues verrouillées visibles avec leur condition. */
export function OutfitPicker({ outfits, worn, onWear, leaves, showLocked = true, idBase }: Props) {
  const auto = useId();
  const base = idBase ?? auto;
  const [slot, setSlot] = useState<Slot>("hat");
  const [focusId, setFocusId] = useState<string | null>(null);

  const list = outfits.filter((o) => o.slot === slot && (showLocked || o.owned));
  const owned = list.filter((o) => o.owned);
  const locked = list.filter((o) => !o.owned);
  const ownedCount = outfits.filter((o) => o.slot === slot && o.owned).length;
  const total = outfits.filter((o) => o.slot === slot).length;
  const focus = focusId ? (list.find((o) => o.id === focusId) ?? null) : null;

  const pick = (e: OutfitEntry) => {
    haptics.select();
    setFocusId(e.id);
    if (e.owned) onWear(slot, worn[slot] === e.id ? "none" : e.id);
  };

  return (
    <div>
      <SegmentedTabs
        ariaLabel="Emplacement de la tenue"
        idBase={base}
        value={slot}
        onChange={(s) => {
          setSlot(s);
          setFocusId(null);
        }}
        tabs={SLOT_ORDER.map((s) => ({ id: s, label: SLOT_SHORT[s] }))}
      />
      <div {...segmentedPanelProps(base, slot)} className="mt-3 outline-none">
        <p className="mb-2 flex items-center justify-between text-xs font-extrabold uppercase tracking-widest text-ink-2">
          <span>{SLOT_LABEL[slot]}</span>
          <span>
            {ownedCount} / {total}
          </span>
        </p>
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              haptics.select();
              setFocusId(null);
              onWear(slot, "none");
            }}
            aria-pressed={worn[slot] === "none"}
            aria-label="Aucune tenue à cet emplacement"
            className={cn(
              "tap-none flex aspect-square min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 text-ink-2 transition-transform duration-200 ease-spring active:scale-90",
              worn[slot] === "none" ? "border-mint-d bg-mint-soft" : "border-transparent bg-surface-2",
            )}
          >
            <Ban size={22} aria-hidden="true" />
            <span className="text-[0.6875rem] font-extrabold">Aucune</span>
          </button>
          {owned.map((o) => (
            <Tile key={o.id} entry={o} worn={worn[slot] === o.id} focused={focusId === o.id} onPick={pick} />
          ))}
          {locked.map((o) => (
            <Tile key={o.id} entry={o} worn={false} focused={focusId === o.id} onPick={pick} />
          ))}
        </div>

        <div aria-live="polite" className="mt-3 min-h-[3.25rem]">
          {focus ? (
            <FocusInfo entry={focus} leaves={leaves?.get(focus.id)} worn={worn[slot] === focus.id} />
          ) : (
            <p className="text-sm text-ink-2">
              {owned.length === 0 && showLocked
                ? "Rien à porter ici pour l'instant. Touche une tenue verrouillée pour voir comment l'obtenir."
                : "Touche une tenue pour l'essayer. Les cadenas indiquent ce qui reste à débloquer."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function FocusInfo({ entry, leaves, worn }: { entry: OutfitEntry; leaves?: Leaf[]; worn: boolean }) {
  const lines = (leaves ?? []).map(leafLine);
  return (
    <div className="rounded-2xl bg-surface-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-base font-semibold">{entry.name}</p>
        <RarityChip rarity={entry.rarity} />
      </div>
      {entry.owned ? (
        <p className="mt-0.5 text-sm text-ink-2">{worn ? "Tu la portes. Touche encore pour l'enlever." : "Touche pour la mettre."}</p>
      ) : (
        <div className="mt-1">
          <p className="text-sm font-bold text-ink-2">{entry.hint ?? "Elle se débloque en avançant."}</p>
          {lines.length > 0 ? (
            <ul className="mt-2 flex flex-col gap-2">
              {lines.map((l, i) => (
                <li key={i}>
                  <div className="mb-1 flex justify-between text-sm font-bold">
                    <span>{l.text}</span>
                    {l.remaining ? <span className="text-ink-2">{l.remaining}</span> : null}
                  </div>
                  <MeterBar value={l.ratio} tone="lav" height={8} />
                </li>
              ))}
            </ul>
          ) : entry.progress !== null ? (
            <MeterBar value={entry.progress} tone="lav" height={8} className="mt-2" />
          ) : null}
          <p className="mt-2 text-xs text-ink-2">Pas de date limite. À ton rythme.</p>
        </div>
      )}
    </div>
  );
}
