"use client";

import { useMemo, useState } from "react";
import { Souffle } from "@/art";
import type { CollectionView } from "@/store";
import { Chip, Sheet } from "@/ui";
import { arrivalText, frDate, plural } from "./format";

interface Props {
  open: boolean;
  onClose: () => void;
  creatures: CollectionView["creatures"];
  onOpen: (id: string) => void;
}

/** « Mon histoire en créatures » : la frise des découvertes, avec la date et la façon dont chacune est arrivée. */
export function HistorySheet({ open, onClose, creatures, onOpen }: Props) {
  const [onlyEggs, setOnlyEggs] = useState(false);
  const owned = useMemo(
    () =>
      creatures
        .filter((c) => c.owned)
        .sort((a, b) => (a.owned!.unlockedAt ?? 0) - (b.owned!.unlockedAt ?? 0) || a.num.localeCompare(b.num)),
    [creatures],
  );
  const eggs = owned.filter((c) => c.owned!.via === "egg");
  const list = onlyEggs ? eggs : owned;
  return (
    <Sheet open={open} onClose={onClose} title="Mon histoire en créatures">
      <p className="mb-3 text-base text-ink-2">
        {plural(owned.length, "rencontre", "rencontres")} jusqu'ici, dont {plural(eggs.length, "éclosion", "éclosions")}. Chacune est le souvenir d'un moment réel.
      </p>
      <div className="mb-3 flex gap-2" role="group" aria-label="Filtrer l'histoire">
        <Chip selected={!onlyEggs} onClick={() => setOnlyEggs(false)}>
          Tout
        </Chip>
        <Chip selected={onlyEggs} onClick={() => setOnlyEggs(true)}>
          Éclosions
        </Chip>
      </div>
      {list.length === 0 ? (
        <p className="py-6 text-center text-base text-ink-2">Rien ici pour l'instant. Ton premier œuf éclora bientôt.</p>
      ) : (
        <ol className="relative flex flex-col gap-2 border-l-4 border-mist pl-4">
          {list.map((c) => (
            <li key={c.id} className="relative">
              <span aria-hidden="true" className="absolute -left-[26px] top-6 h-3.5 w-3.5 rounded-full border-4 border-surface bg-mint" />
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpen(c.id);
                }}
                className="tap-none flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-surface-2 p-2 text-left transition-transform duration-200 ease-spring active:scale-[0.98]"
              >
                <Souffle form={c.id} mood={c.creature.visual.expression} size={56} animated={false} label={false} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-semibold leading-tight">{c.displayName}</span>
                  <span className="block text-sm text-ink-2">{arrivalText(c.owned!)}</span>
                  {c.owned!.souvenir ? <span className="block text-xs text-ink-2">{c.owned!.souvenir}</span> : null}
                </span>
                <span className="shrink-0 text-xs font-bold text-ink-2">{frDate(c.owned!.unlockedOn)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </Sheet>
  );
}
