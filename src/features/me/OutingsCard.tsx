"use client";

import Link from "next/link";
import { Footprints } from "lucide-react";
import { useApp } from "@/store";
import { toast } from "@/ui";
import { ToggleSwitch } from "@/ui/ToggleSwitch";
import { Section } from "./Section";

/** Entrée « Bien-être et sorties » dans Moi, avec l'interrupteur de la carte de l'accueil. */
export function OutingsCard() {
  const hidden = useApp((s) => !!s.wellbeing.settings.cardHidden);
  return (
    <Section icon={<Footprints />} title="Bien-être et sorties" id="sorties">
      <p className="text-base">Un carnet pour avancer vers l&apos;extérieur à ton rythme : une échelle de sorties, des idées douces, des moments notés, un carnet libre. Il t&apos;accompagne, il ne remplace pas un suivi.</p>
      <Link href="/outings" className="btn3d btn3d--lavender btn3d--block mt-3 no-underline">
        Ouvrir Mes sorties
      </Link>
      <div className="mt-2 divide-y divide-line">
        <ToggleSwitch
          label="Afficher « Ma sortie du jour » sur l'accueil"
          description="Une petite carte discrète. Tu peux la masquer si tu n'en veux pas : tes sorties et ton carnet restent là."
          checked={!hidden}
          onChange={(show) => {
            useApp.getState().setOutingsCardHidden(!show);
            toast(show ? "La carte est de retour sur l'accueil." : "La carte est masquée.");
          }}
        />
      </div>
      <Link href="/outings/help" className="mt-1 inline-flex min-h-tap items-center font-display text-base font-semibold text-lav-text underline underline-offset-4">
        Numéros utiles et aide
      </Link>
    </Section>
  );
}
