"use client";

import { Clock3 } from "lucide-react";
import { useApp } from "@/store";
import type { ProfilePatch } from "@/store";
import type { Profile, TimerMode } from "@/engine";
import { DELAYS } from "@/features/onboarding/draft";
import { Chip, TimeField, formatHHMM, parseHHMM, spokenHHMM, toast } from "@/ui";
import { Section } from "./Section";

const MODES: Array<{ id: TimerMode; label: string; text: string }> = [
  { id: "regular", label: "Régulier", text: "Ton budget est réparti entre ton réveil et la fin de ta journée : une fenêtre s'ouvre à intervalles réguliers." },
  { id: "free", label: "Libre", text: "Pas de fenêtres : tu vois seulement ce qu'il te reste pour la journée." },
];

/** Rythme : réveil, fin de journée (jour logique), mode du timer. Un repère, jamais une interdiction. */
export function RhythmCard({ profile }: { profile: Profile }) {
  const wake = formatHHMM(profile.wakeMin);
  const end = formatHHMM(profile.cutoffMin);

  const update = (patch: ProfilePatch) => {
    const r = useApp.getState().updateProfile(patch);
    if (!r.ok) toast(r.reason);
    else toast({ message: "C'est noté.", tone: "success", duration: 1800 });
  };

  return (
    <Section icon={<Clock3 />} title="Mon rythme" id="rythme">
      <div className="flex flex-col gap-2.5">
        <TimeField label="Je me lève vers" value={wake} minuteStep={5} onChange={(v) => { const m = parseHHMM(v); if (m !== null) update({ wakeMin: m }); }} />
        <TimeField
          label="Ma journée se termine vers"
          value={end}
          minuteStep={15}
          hint="Entre minuit et midi. Après minuit, c'est encore la même journée."
          onChange={(v) => {
            const m = parseHHMM(v);
            if (m !== null) update({ cutoffMin: m });
          }}
        />
      </div>
      <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">
        <b className="text-ink">Le jour logique.</b>{" "}
        {profile.cutoffMin === 0
          ? "Ta journée finit à minuit pile."
          : `Ta journée finit à ${spokenHHMM(end)}, pas à minuit : une cigarette à ${spokenHHMM(formatHHMM(Math.max(0, profile.cutoffMin - 30)))} compte encore pour la veille.`}{" "}
        Quand tu changes cette heure, ça s'applique à partir d'aujourd'hui : les jours passés ne bougent pas.
      </p>

      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-extrabold">Ma première cigarette, le matin</legend>
        <div role="group" aria-label="Délai avant la première cigarette" className="flex flex-col gap-2">
          {DELAYS.map((d) => (
            <Chip
              key={d.id}
              selected={profile.firstDelay === d.id}
              className="justify-start"
              onClick={() => update({ firstDelay: profile.firstDelay === d.id ? null : d.id })}
            >
              {d.label}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-2">Facultatif. Ça sert de repère de départ dans tes stats du matin : touche à nouveau pour effacer.</p>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-extrabold">Mode du timer</legend>
        <div role="group" aria-label="Mode du timer" className="flex gap-2">
          {MODES.map((m) => (
            <Chip key={m.id} selected={profile.timerMode === m.id} className="flex-1 justify-center" onClick={() => update({ timerMode: m.id })}>
              {m.label}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-2">{MODES.find((m) => m.id === profile.timerMode)?.text} C'est un repère, jamais une interdiction : « J'ai fumé » reste toujours disponible.</p>
      </fieldset>
    </Section>
  );
}
