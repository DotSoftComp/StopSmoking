"use client";

import Link from "next/link";
import { Footprints, Sprout } from "lucide-react";
import { DISCLAIMER } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Card, toast } from "@/ui";
import { useCheckin, useOngoingOuting, useOutingPlan, useWellbeing } from "./hooks";

/**
 * La carte discrète « Ma sortie du jour » de l'accueil. La première fois, elle porte le texte d'accueil du module
 * (carnet, pas soin). Elle se masque depuis « Moi » (ou ici, « Pas pour moi ») et revient quand on le décide.
 */
export function HomeOutingCard() {
  const w = useWellbeing();
  const plan = useOutingPlan();
  const ongoing = useOngoingOuting();
  const checkin = useCheckin();
  if (w.settings.cardHidden || !plan) return null;

  const hide = () => {
    try {
      useApp.getState().setOutingsCardHidden(true);
      toast({ message: "Carte masquée. Tu peux la remettre depuis « Moi ».", action: { label: "Annuler", onAction: () => useApp.getState().setOutingsCardHidden(false) } });
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de masquer la carte.");
    }
  };

  if (ongoing) {
    return (
      <Card tone="sun" padding="md" as="section" aria-label="Sortie en cours" className="flex items-center gap-3">
        <Footprints size={26} className="shrink-0 text-sun-text" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm font-bold leading-snug">
          Ta sortie « {ongoing.label} » {ongoing.endedAt ? "attend son petit bilan." : "est en cours."}
        </p>
        <Link href={`/outings/go/${ongoing.id}`} className="btn3d btn3d--sm btn3d--sun no-underline">
          {ongoing.endedAt ? "Faire le bilan" : "Reprendre"}
        </Link>
      </Card>
    );
  }

  if (w.settings.introSeenAt === undefined) {
    return (
      <Card tone="lavender" padding="md" as="section" aria-label="Nouveau : Mes sorties" className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Sprout size={26} className="shrink-0 text-lav-text" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold leading-tight">Nouveau : Mes sorties</p>
            <p className="text-sm font-bold leading-snug">Un petit coin pour avancer vers l&apos;extérieur à ton rythme, avec Souffle. Jamais d&apos;obligation.</p>
          </div>
        </div>
        <p className="text-xs font-bold leading-snug text-ink-2">{DISCLAIMER}</p>
        <div className="flex items-center gap-2">
          <Link href="/outings" className="btn3d btn3d--sm btn3d--lavender no-underline">
            Découvrir
          </Link>
          <Button3D variant="ghost" size="sm" onClick={hide}>
            Pas pour moi
          </Button3D>
        </div>
      </Card>
    );
  }

  const first = plan.suggestions.find((s) => s.kind !== "home") ?? plan.suggestions[0];
  const badDay = !!checkin?.badDay;
  return (
    <Card tone="glass" padding="md" as="section" aria-label="Ma sortie du jour" className="flex items-center gap-3">
      <Footprints size={24} className="shrink-0 text-lav-text" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-base font-semibold leading-tight">Ma sortie du jour</p>
        <p className="truncate text-sm font-bold text-ink-2">
          {badDay ? "Pas aujourd'hui, c'est un choix. Je suis là si tu veux souffler." : first ? `${first.label} : ${first.title}` : "Quand tu veux."}
        </p>
      </div>
      <Link href="/outings" className="btn3d btn3d--sm btn3d--ghost no-underline">
        Voir
      </Link>
    </Card>
  );
}
