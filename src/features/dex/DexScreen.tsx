"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, Sparkles } from "lucide-react";
import { useCollection } from "@/store";
import { Counter, Pill, Screen, Skeleton } from "@/ui";
import { SegmentedTabs, segmentedPanelProps } from "@/ui/SegmentedTabs";
import { CollectionTab } from "./CollectionTab";
import { TodayTab } from "./TodayTab";
import { WardrobeTab } from "./WardrobeTab";

type TabId = "collection" | "wardrobe" | "today";
const TABS = [
  { id: "collection", label: "Créatures" },
  { id: "wardrobe", label: "Garde-robe" },
  { id: "today", label: "Du jour" },
] as const;

function tabOf(v: string | null): TabId {
  return v === "wardrobe" || v === "today" ? v : "collection";
}

/** Écran /dex : compteur, trois onglets (créatures, garde-robe, Souffle du jour). L'onglet vit dans l'URL (?tab=). */
export function DexScreen() {
  const params = useSearchParams();
  const tab = tabOf(params.get("tab"));
  const col = useCollection();

  const setTab = useCallback((t: TabId) => {
    const url = t === "collection" ? "/dex" : `/dex?tab=${t}`;
    window.history.replaceState(null, "", url);
    // replaceState est vu par useSearchParams (Next 14.1+) : pas de navigation, pas de saut de défilement.
  }, []);

  const total = col?.creatures.length ?? 0;

  return (
    <Screen>
      <Link href="/" className="-ml-2 mb-1 inline-flex min-h-[44px] items-center gap-0.5 pr-3 font-display text-sm font-semibold text-onsky-2">
        <ChevronLeft size={20} aria-hidden="true" />
        Aujourd'hui
      </Link>
      <header className="mb-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold leading-tight">Nuagédex</h1>
          {col ? (
            <p className="text-sm font-bold text-onsky-2">
              {col.hidden > 0 ? `+ ${col.hidden} cachée${col.hidden > 1 ? "s" : ""} · ` : ""}
              {col.outfitsOwned} tenue{col.outfitsOwned > 1 ? "s" : ""}
            </p>
          ) : null}
        </div>
        {col ? (
          <div className="shrink-0 text-right">
            <p className="sr-only">{`${col.discovered} créature${col.discovered > 1 ? "s" : ""} découverte${col.discovered > 1 ? "s" : ""} sur ${total}`}</p>
            <p className="font-display text-4xl font-bold leading-none" aria-hidden="true">
              <Counter value={col.discovered} />
              <span className="text-2xl text-onsky-2"> / {total}</span>
            </p>
            {col.newCount > 0 ? (
              <Pill tone="sun" className="mt-1" icon={<Sparkles />}>
                {col.newCount} nouvelle{col.newCount > 1 ? "s" : ""}
              </Pill>
            ) : null}
          </div>
        ) : null}
      </header>

      <SegmentedTabs ariaLabel="Sections du Nuagédex" idBase="dex" tabs={TABS} value={tab} onChange={setTab} className="mb-4" />

      <div {...segmentedPanelProps("dex", tab)} className="outline-none">
        {!col ? (
          <div className="flex flex-col gap-3">
            <Skeleton shape="block" className="h-40" />
            <Skeleton shape="block" className="h-64" />
          </div>
        ) : tab === "collection" ? (
          <CollectionTab col={col} />
        ) : tab === "wardrobe" ? (
          <WardrobeTab col={col} />
        ) : (
          <TodayTab />
        )}
      </div>
    </Screen>
  );
}
