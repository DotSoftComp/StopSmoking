import { Souffle } from "@/art";
import { Sky } from "./Sky";

/** Écran de chargement plein écran : ciel, Souffle qui flotte, nom de l'app. */
export function LoadingScreen({ message = "Souffle se réveille…" }: { message?: string }) {
  return (
    <Sky className="app-shell items-center justify-center gap-4 text-center">
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-3">
        <Souffle mood="calm" size={170} label={false} />
        <p className="font-display text-4xl font-bold tracking-tight">Nuageou</p>
        <p className="text-base font-bold text-onsky-2">{message}</p>
      </div>
    </Sky>
  );
}
