"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Footprints } from "lucide-react";
import { StoreError, useApp } from "@/store";
import { Button3D, Sheet, cn, toast } from "@/ui";
import { useLadder } from "./hooks";
import { DifficultyDots, inputClass } from "./parts";

const STATE_LABEL = { acquise: "Apprivoisée", en_cours: "En cours", a_venir: "À venir", sautee: "Sautée" } as const;

/** « Je choisis moi-même » : n'importe quelle situation de l'échelle, ou une sortie libre. Jamais bloqué par les propositions du jour. */
export function PickSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { rungs } = useLadder();
  const [free, setFree] = useState("");

  const start = (input: { itemId?: string; label?: string }) => {
    try {
      const id = useApp.getState().prepareOuting(input);
      onClose();
      router.push(`/outings/go/${id}`);
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de préparer cette sortie.");
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Je choisis moi-même">
      <p className="mb-3 text-sm font-bold text-ink-2">Tu peux partir de n&apos;importe quelle situation, dans l&apos;ordre que tu veux.</p>
      <ul className="flex list-none flex-col gap-2 p-0">
        {rungs
          .filter((r) => r.state !== "sautee")
          .map((r) => (
            <li key={r.item.id}>
              <button
                type="button"
                onClick={() => start({ itemId: r.item.id })}
                className="tap-none flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 border-line bg-surface px-3 py-2 text-left transition-colors hover:border-lav/60 active:scale-[0.99]"
              >
                <span aria-hidden="true" className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", r.state === "acquise" ? "bg-mint-soft text-mint-text" : "bg-lav-soft text-lav-text")}>
                  <Footprints size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-base font-semibold">{r.item.name}</span>
                  <span className="flex items-center gap-2 text-xs font-extrabold text-ink-2">
                    <DifficultyDots value={r.item.difficulty} />
                    {STATE_LABEL[r.state]}
                  </span>
                </span>
              </button>
            </li>
          ))}
      </ul>
      <form
        className="mt-4 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start({ label: free.trim() || undefined });
        }}
      >
        <label htmlFor="free-outing" className="font-display text-base font-semibold">
          Une autre sortie
        </label>
        <input id="free-outing" className={cn(inputClass, "h-12")} value={free} maxLength={60} placeholder="Ex. aller voir la voisine" onChange={(e) => setFree(e.target.value)} />
        <Button3D variant="lavender" type="submit" block>
          Préparer cette sortie
        </Button3D>
      </form>
    </Sheet>
  );
}
