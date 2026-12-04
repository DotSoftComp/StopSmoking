"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FileUp } from "lucide-react";
import { Souffle } from "@/art";
import { useApp } from "@/store";
import { Button3D } from "./Button3D";
import { LoadingScreen } from "./LoadingScreen";
import { Sky } from "./Sky";

export interface AppGateProps {
  children: ReactNode;
  /**
   * "app" (défaut) : redirige vers /onboarding tant qu'il n'y a pas de profil.
   * "onboarding" : initialise le store mais ne redirige jamais (l'écran d'onboarding gère lui-même la suite).
   */
  mode?: "app" | "onboarding";
}

let started: Promise<void> | null = null;

/** Lance `init()` une seule fois (React StrictMode appelle les effets deux fois). Rejette si l'ouverture échoue. */
function startApp(): Promise<void> {
  if (!started) {
    started = Promise.resolve(useApp.getState().init()).catch((e: unknown) => {
      started = null; // permet de réessayer
      throw e;
    });
  }
  return started;
}

/**
 * Écran de secours quand les données ne s'ouvrent pas (base abîmée, navigation privée…) : réessayer, retrouver une
 * sauvegarde ou repartir de zéro. Rien n'est effacé sans une confirmation explicite.
 */
function Recovery() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const detail = useApp((s) => s.error);

  const importFile = async (file: File) => {
    setBusy(true);
    setMessage(null);
    const r = await useApp.getState().importBackup(file, "replace");
    if (r.ok) {
      window.location.reload();
      return;
    }
    setBusy(false);
    setMessage(`${r.errors[0] ?? "Ce fichier n'a pas pu être lu."} Rien n'a été modifié.`);
  };

  const resetAll = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await useApp.getState().resetAll();
      window.location.reload();
    } catch {
      setBusy(false);
      setMessage("L'effacement n'a pas pu se terminer. Réessaie, ou vide les données du site dans les réglages du navigateur.");
    }
  };

  return (
    <Sky className="app-shell items-center justify-center px-8 text-center">
      <div role="alert" className="flex max-w-sm flex-col items-center gap-3">
        <Souffle mood="comfort" size={150} label={false} />
        <h1 className="font-display text-2xl font-bold">Souffle n'arrive pas à ouvrir tes données</h1>
        <p className="text-base text-onsky-2">
          Réessaie d'abord : souvent, ça suffit. Si ça ne change rien, tu peux retrouver une sauvegarde ou repartir de zéro. Et si tu es en navigation privée,
          ouvre Nuageou dans une fenêtre normale.
        </p>
        {detail ? <p className="text-xs text-onsky-2">Détail : {detail}</p> : null}
        {message ? <p className="rounded-2xl bg-lav-soft px-3 py-2 text-sm font-bold text-lav-text">{message}</p> : null}
        <Button3D block className="mt-2" disabled={busy} onClick={() => window.location.reload()}>
          Réessayer
        </Button3D>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Fichier de sauvegarde Nuageou"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void importFile(f);
          }}
        />
        <Button3D variant="ghost" block disabled={busy} icon={<FileUp size={20} aria-hidden />} onClick={() => input.current?.click()}>
          Importer une sauvegarde
        </Button3D>
        {confirmReset ? (
          <div className="flex w-full flex-col gap-1 rounded-card bg-surface/90 p-3 text-ink">
            <p className="text-sm font-bold">Cela efface tout ce qui est enregistré sur cet appareil et relance l'inscription. C'est définitif.</p>
            <Button3D variant="lavender" block loading={busy} onClick={() => void resetAll()}>
              Oui, tout effacer
            </Button3D>
            <Button3D variant="ghost" block disabled={busy} onClick={() => setConfirmReset(false)} data-autofocus>
              Non, je garde tout
            </Button3D>
          </div>
        ) : (
          <Button3D variant="ghost" size="sm" disabled={busy} onClick={() => setConfirmReset(true)}>
            Repartir de zéro
          </Button3D>
        )}
      </div>
    </Sky>
  );
}

/**
 * Barrière d'ouverture : appelle `useApp.getState().init()`, affiche l'écran de chargement jusqu'à `ready`,
 * puis redirige vers /onboarding si le profil est absent. Gère l'échec d'ouverture avec un écran de secours.
 */
export function AppGate({ children, mode = "app" }: AppGateProps) {
  const router = useRouter();
  const ready = useApp((s) => s.ready);
  const hasProfile = useApp((s) => s.profile !== null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    startApp().catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const needsOnboarding = mode === "app" && ready && !hasProfile;
  useEffect(() => {
    if (needsOnboarding) router.replace("/onboarding");
  }, [needsOnboarding, router]);

  if (failed) return <Recovery />;

  if (!ready || needsOnboarding) return <LoadingScreen />;
  return <>{children}</>;
}
