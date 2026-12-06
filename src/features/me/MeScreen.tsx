"use client";

import { useEffect } from "react";
import { useApp } from "@/store";
import { Screen, Skeleton } from "@/ui";
import { BackupCard } from "./BackupCard";
import { BreathingCard } from "./BreathingCard";
import { OutingsCard } from "./OutingsCard";
import { SugarCard } from "./SugarCard";
import { PlanCard } from "./PlanCard";
import { ProfileCard } from "./ProfileCard";
import { RhythmCard } from "./RhythmCard";
import { AboutCard, HelpCard, InstallCard, PrefsCard, ResetCard, ThemeCard } from "./SmallCards";

/** Écran /me : profil, rythme, plan, sauvegarde, réglages, aide, installation, à propos, réinitialisation. */
export function MeScreen() {
  const profile = useApp((s) => s.profile);
  const hasProfile = profile !== null;
  // Lien d'ancre (ex. /me#sauvegarde depuis le rappel de l'accueil) : la zone qui défile est interne, on y amène la section.
  useEffect(() => {
    if (!hasProfile) return;
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }), 350);
    return () => window.clearTimeout(t);
  }, [hasProfile]);
  if (!profile) {
    return (
      <Screen title="Moi">
        <Skeleton shape="block" className="h-48" />
      </Screen>
    );
  }
  return (
    <Screen title="Moi">
      <div className="flex flex-col gap-4">
        <ProfileCard profile={profile} />
        <RhythmCard profile={profile} />
        <BreathingCard profile={profile} />
        <PlanCard profile={profile} />
        <OutingsCard />
        <SugarCard />
        <BackupCard />
        <ThemeCard />
        <PrefsCard />
        <HelpCard />
        <InstallCard />
        <AboutCard />
        <ResetCard />
      </div>
    </Screen>
  );
}
