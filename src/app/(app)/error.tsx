"use client";

import { Souffle } from "@/art";
import { Button3D, EmptyState, Screen } from "@/ui";

/** Filet de sécurité d'un écran : message chaleureux et « Réessayer », sans jargon technique. */
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Screen>
      <EmptyState
        title="Oups, un petit nuage s'est glissé"
        description="Cet écran a eu un souci. Tes données sont intactes."
        art={<Souffle mood="comfort" size={160} label={false} />}
        action={<Button3D onClick={reset}>Réessayer</Button3D>}
      />
    </Screen>
  );
}
