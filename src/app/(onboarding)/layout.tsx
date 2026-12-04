import type { ReactNode } from "react";
import { AppGate } from "@/ui/AppGate";
import { AppShell } from "@/ui/AppShell";
import { PageTransition } from "@/ui/PageTransition";

/** Layout sans onglets pour /onboarding : le store est initialisé, mais sans redirection (c'est l'écran qui décide de la suite). */
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <AppGate mode="onboarding">
      <AppShell>
        <PageTransition>{children}</PageTransition>
      </AppShell>
    </AppGate>
  );
}
