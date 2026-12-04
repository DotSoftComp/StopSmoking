"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, UserRound } from "lucide-react";
import { Souffle } from "@/art";
import { useApp, useSouffle } from "@/store";
import type { Profile } from "@/engine";
import { toast } from "@/ui";
import { Section, inputClass } from "./Section";

/** Profil : avatar (Souffle du jour), prénom, raison personnelle (affichée pendant une envie). */
export function ProfileCard({ profile }: { profile: Profile }) {
  const sv = useSouffle();
  const [name, setName] = useState(profile.name);
  const [reason, setReason] = useState(profile.reason);
  const [saved, setSaved] = useState<"name" | "reason" | null>(null);

  // Si le profil change ailleurs (import, réinitialisation), les champs suivent.
  const [prev, setPrev] = useState({ name: profile.name, reason: profile.reason });
  if (prev.name !== profile.name || prev.reason !== profile.reason) {
    setPrev({ name: profile.name, reason: profile.reason });
    setName(profile.name);
    setReason(profile.reason);
  }
  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(null), 1800);
    return () => window.clearTimeout(t);
  }, [saved]);

  const save = (field: "name" | "reason", value: string) => {
    if (value.trim() === (field === "name" ? profile.name : profile.reason).trim()) return;
    const r = useApp.getState().updateProfile(field === "name" ? { name: value } : { reason: value.trim() });
    if (r.ok) setSaved(field);
    else toast(r.reason);
  };

  return (
    <Section icon={<UserRound />} title="Mon profil" id="profil">
      <div className="flex items-center gap-4">
        <Link
          href="/dex?tab=today"
          aria-label="Voir mon Souffle du jour dans le Nuagédex"
          className="tap-none relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-b from-sky-1 to-sky-3 shadow-card ring-4 ring-surface transition-transform duration-200 ease-spring active:scale-95"
        >
          {sv ? (
            <Souffle form={sv.look.form.creatureId} hat={sv.look.hat} face={sv.look.face} neck={sv.look.neck} held={sv.look.held} mood={sv.mood} size={84} animated={false} label={false} />
          ) : (
            <Souffle size={84} animated={false} label={false} />
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <label htmlFor="me-name" className="mb-1 flex items-center justify-between text-sm font-extrabold">
            Ton prénom
            {saved === "name" ? (
              <span className="inline-flex items-center gap-1 text-xs text-mint-text" role="status">
                <Check size={14} aria-hidden="true" /> Enregistré
              </span>
            ) : null}
          </label>
          <input
            id="me-name"
            type="text"
            autoComplete="given-name"
            maxLength={30}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => save("name", name)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            placeholder="Comment Souffle t'appelle ?"
            className={inputClass}
          />
        </div>
      </div>
      <div className="mt-4">
        <label htmlFor="me-reason" className="mb-1 flex items-center justify-between text-sm font-extrabold">
          Ta raison
          {saved === "reason" ? (
            <span className="inline-flex items-center gap-1 text-xs text-mint-text" role="status">
              <Check size={14} aria-hidden="true" /> Enregistrée
            </span>
          ) : null}
        </label>
        <textarea
          id="me-reason"
          rows={2}
          maxLength={160}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => save("reason", reason)}
          placeholder="Pourquoi tu fais ça ? Souffle te la montre quand l'envie arrive."
          className={`${inputClass} h-auto resize-none py-3 leading-snug`}
        />
        <p className="mt-1 text-xs text-ink-2">Elle reste sur ton téléphone et s'affiche pendant « J'ai envie ».</p>
      </div>
    </Section>
  );
}
