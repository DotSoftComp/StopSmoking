"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sky } from "./Sky";
import { TabBar } from "./TabBar";
import { isFullscreenRoute } from "./nav";
import { useApp } from "@/store";
import { DEFAULT_SKY_CONFIG } from "./sky-phase";

/**
 * Coquille de l'app : ciel plein écran, zone de défilement (le document ne défile pas : pas de rebond parasite, dvh),
 * barre d'onglets en bas (masquée sur les routes plein écran). Mesure la barre et publie `--tabbar-h` sur <html>.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Le ciel suit le réveil et la fin de journée de l'utilisatrice (valeurs par défaut tant qu'il n'y a pas de profil).
  const wake = useApp((s) => s.profile?.wakeMin) ?? DEFAULT_SKY_CONFIG.wake;
  const dayEnd = useApp((s) => s.profile?.cutoffMin) ?? DEFAULT_SKY_CONFIG.dayEnd;
  const scroller = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const showTabs = !isFullscreenRoute(pathname);

  // Retour en haut à chaque changement d'écran.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0, left: 0 });
  }, [pathname]);

  // Publie la hauteur réelle de la barre pour les éléments flottants (InstallHint, UpdateToast…).
  useEffect(() => {
    const root = document.documentElement;
    const el = bar.current;
    if (!showTabs || !el) {
      root.style.setProperty("--tabbar-h", "0px");
      return;
    }
    const update = () => root.style.setProperty("--tabbar-h", `${el.offsetHeight}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.setProperty("--tabbar-h", "0px");
    };
  }, [showTabs]);

  return (
    <Sky wake={wake} dayEnd={dayEnd} syncThemeColor className="app-shell">
      <main ref={scroller} id="contenu" tabIndex={-1} className="app-scroll outline-none">
        {children}
      </main>
      {showTabs ? (
        <div ref={bar} className="shrink-0">
          <TabBar />
        </div>
      ) : null}
    </Sky>
  );
}
