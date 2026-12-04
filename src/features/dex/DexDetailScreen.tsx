"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useCollection } from "@/store";
import { Button3D, Card, EmptyState, Screen, Skeleton } from "@/ui";
import { CreatureDetail } from "./CreatureDetail";

/** Écran /dex/[id] : la fiche en pleine page. */
export function DexDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const col = useCollection();
  const entry = col?.creatures.find((c) => c.id === id) ?? null;

  return (
    <Screen>
      <Link href="/dex" className="-ml-2 mb-1 inline-flex min-h-[44px] items-center gap-0.5 pr-3 font-display text-sm font-semibold text-onsky-2">
        <ChevronLeft size={20} aria-hidden="true" />
        Nuagédex
      </Link>
      {!col ? (
        <Skeleton shape="block" className="h-80" />
      ) : !entry ? (
        <Card tone="glass">
          <EmptyState
            title="Créature introuvable"
            description="Ce numéro n'existe pas dans le Nuagédex."
            action={<Button3D onClick={() => router.push("/dex")}>Retour à la collection</Button3D>}
          />
        </Card>
      ) : (
        <>
          <h1 className="sr-only">{entry.displayName ? `${entry.displayName}, numéro ${entry.num}` : `Créature numéro ${entry.num}`}</h1>
          <CreatureDetail id={id} onSelect={(next) => router.replace(`/dex/${next}`)} variant="page" />
        </>
      )}
    </Screen>
  );
}
