"use client";

import { useState } from "react";
import Link from "next/link";
import { Maximize2 } from "lucide-react";
import { useCollection } from "@/store";
import { Sheet } from "@/ui";
import { CreatureDetail } from "./CreatureDetail";

interface Props {
  id: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}

/** Feuille du bas ouverte depuis la grille : la fiche complète sans quitter la collection. */
export function CreatureSheet({ id, onSelect, onClose }: Props) {
  const col = useCollection();
  // On garde le dernier contenu pendant la fermeture animée.
  const [last, setLast] = useState<string | null>(null);
  if (id && id !== last) setLast(id);
  const shown = id ?? last;
  const entry = shown ? col?.creatures.find((c) => c.id === shown) : null;
  const title = entry ? `${entry.displayName ?? "???"}` : "Créature";
  return (
    <Sheet open={!!id} onClose={onClose} title={title}>
      {shown ? (
        <>
          <CreatureDetail id={shown} onSelect={onSelect} variant="sheet" />
          <div className="mt-3 flex justify-center">
            <Link
              href={`/dex/${shown}`}
              className="inline-flex min-h-[44px] items-center gap-2 font-display text-sm font-semibold text-mint-text underline-offset-4 hover:underline"
            >
              <Maximize2 size={15} aria-hidden="true" />
              Ouvrir la fiche en grand
            </Link>
          </div>
        </>
      ) : null}
    </Sheet>
  );
}
