"use client";

import Link from "next/link";
import { Candy } from "lucide-react";
import { Section } from "./Section";

/** Entrée « Sucre » dans Moi : ouvre le suivi indicatif (/sucre). */
export function SugarCard() {
  return (
    <Section icon={<Candy />} title="Sucre" id="sucre">
      <p className="text-base">Note le sucre que tu ajoutes dans la journée et regarde-le par rapport à un repère indicatif, calculé à partir de ton poids si tu le donnes. C&apos;est une information, jamais une obligation.</p>
      <Link href="/sucre" className="btn3d btn3d--lavender btn3d--block mt-3 no-underline">
        Ouvrir Sucre
      </Link>
    </Section>
  );
}
