import type { ReactNode } from "react";
import { CelebrationHost } from "@/features/celebrations/CelebrationHost";
import { AppGate } from "@/ui/AppGate";
import { AppShell } from "@/ui/AppShell";

/** Layout des écrans de l'app : barrière d'ouverture (init du store, redirection vers /onboarding), ciel, défilement et barre d'onglets. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppGate>
      <AppShell>{children}</AppShell>
      <CelebrationHost />
    </AppGate>
  );
}
