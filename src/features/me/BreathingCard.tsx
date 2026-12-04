"use client";

import { Wind } from "lucide-react";
import { useApp } from "@/store";
import type { Profile } from "@/engine";
import { PatternPicker } from "@/features/craving/PatternPicker";
import { breathsPerMinute, patternSentence } from "@/features/craving/breath";
import { toast } from "@/ui";
import { Section } from "./Section";

/** Rythme de la cohérence cardiaque : mémorisé, réutilisé dans « J'ai envie » et dans la séance seule. */
export function BreathingCard({ profile }: { profile: Profile }) {
  const perMinute = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(breathsPerMinute(profile.breathingPattern));
  return (
    <Section icon={<Wind />} title="Ma respiration" id="respiration">
      <PatternPicker
        idBase="me-rythme"
        value={profile.breathingPattern}
        onChange={(p) => {
          const r = useApp.getState().updateProfile({ breathingPattern: p });
          if (!r.ok) toast(r.reason);
        }}
      />
      <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">
        {patternSentence(profile.breathingPattern)} Soit {perMinute}{" "}respirations par minute. Ce rythme sert dans « J&apos;ai envie » et dans la séance de cohérence cardiaque.
      </p>
    </Section>
  );
}
