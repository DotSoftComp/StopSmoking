"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Download, EllipsisVertical, Share, SquarePlus, X } from "lucide-react";
import { Souffle } from "@/art";
import { Button3D } from "../Button3D";
import { Sheet } from "../Sheet";
import { springSnappy } from "../motion";
import { useInstall } from "./install";
import { isFullscreenRoute } from "../nav";
import { subscribeUpdate, updateAvailable } from "./sw-state";

function Step({ n, icon, children }: { n: number; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint font-display text-base font-bold text-mint-ink">{n}</span>
      <span className="flex-1 text-base font-bold text-ink">{children}</span>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-ink" aria-hidden="true">
        {icon}
      </span>
    </li>
  );
}

/** Pas à pas d'installation adapté à l'appareil (iPhone : Partager → Sur l'écran d'accueil). Réutilisable dans l'onboarding. */
export function InstallGuide({ className }: { className?: string }) {
  const { platform } = useInstall();
  return (
    <ol className={["flex flex-col gap-2.5", className].filter(Boolean).join(" ")}>
      {platform === "android" ? (
        <>
          <Step n={1} icon={<EllipsisVertical size={22} />}>Ouvre le menu du navigateur</Step>
          <Step n={2} icon={<Download size={22} />}>Touche « Installer l'application »</Step>
          <Step n={3} icon={<SquarePlus size={22} />}>Confirme : Nuageou arrive sur ton écran d'accueil</Step>
        </>
      ) : platform === "ios" ? (
        <>
          <Step n={1} icon={<Share size={22} />}>Touche Partager, en bas de Safari</Step>
          <Step n={2} icon={<SquarePlus size={22} />}>Choisis « Sur l'écran d'accueil »</Step>
          <Step n={3} icon={<Download size={22} />}>Touche « Ajouter », puis ouvre Nuageou depuis l'icône</Step>
        </>
      ) : (
        <>
          <Step n={1} icon={<EllipsisVertical size={22} />}>Ouvre le menu de ton navigateur</Step>
          <Step n={2} icon={<Download size={22} />}>Choisis « Installer » ou « Ajouter à l'écran d'accueil »</Step>
        </>
      )}
    </ol>
  );
}

/**
 * Invite d'installation : Android / Chrome (bouton d'installation natif) et iPhone (guide Partager → Sur l'écran d'accueil).
 * N'apparaît que dans le navigateur, jamais en mode app installée ni pendant l'onboarding ; le refus est mémorisé 21 jours.
 */
export function InstallHint() {
  const pathname = usePathname();
  const { platform, standalone, canPrompt, dismissed, promptInstall, dismiss } = useInstall();
  const updating = useSyncExternalStore(subscribeUpdate, updateAvailable, () => false);
  const [ready, setReady] = useState(false);
  const [guide, setGuide] = useState(false);

  // Délai : on laisse d'abord l'app s'afficher, sans interrompre l'ouverture.
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 4000);
    return () => window.clearTimeout(t);
  }, []);

  const eligible = platform === "ios" || canPrompt;
  // Jamais sur les écrans plein écran (inscription, envie et respiration) : la carte couvrirait « J'ai tenu » et « Terminer ici ».
  const visible = ready && eligible && !standalone && !dismissed && !updating && !isFullscreenRoute(pathname);

  return (
    <>
      <AnimatePresence>
        {visible ? (
          <motion.aside
            aria-label="Installer Nuageou"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={springSnappy}
            className="fixed inset-x-0 z-[45] mx-auto w-[calc(100%-32px)] max-w-md rounded-card bg-surface p-3 text-ink shadow-float"
            style={{ bottom: "calc(max(var(--tabbar-h, 0px), env(safe-area-inset-bottom, 0px)) + 12px)" }}
          >
            <div className="flex items-center gap-3">
              <Souffle mood="cheer" size={52} label={false} animated={false} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-semibold leading-tight">Installe Nuageou</p>
                <p className="text-sm leading-snug text-ink-2">En plein écran, même sans réseau.</p>
              </div>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Plus tard"
                className="tap-none -mr-1 -mt-5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-mist"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
            <Button3D
              size="sm"
              block
              className="mt-2 !mb-1"
              onClick={() => {
                if (canPrompt) void promptInstall();
                else setGuide(true);
              }}
            >
              {canPrompt ? "Installer" : "Voir comment faire"}
            </Button3D>
          </motion.aside>
        ) : null}
      </AnimatePresence>
      <Sheet open={guide} onClose={() => setGuide(false)} title="Installer Nuageou">
        <p className="mb-3 text-base text-ink-2">Trois gestes, et Souffle vit sur ton écran d'accueil.</p>
        <InstallGuide />
        <Button3D
          variant="ghost"
          block
          className="mt-4"
          onClick={() => {
            dismiss();
            setGuide(false);
          }}
        >
          Plus tard
        </Button3D>
      </Sheet>
    </>
  );
}
