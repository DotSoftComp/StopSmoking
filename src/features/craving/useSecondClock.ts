"use client";

import { useEffect, useState } from "react";

/**
 * Horloge murale mise à jour chaque seconde et au retour d'onglet. Renvoie 0 avant le premier montage
 * (rendu serveur / premier rendu) pour que le HTML reste identique des deux côtés.
 */
export function useSecondClock(active = true, periodMs = 1000): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const update = () => setNow(Date.now());
    update();
    const id = window.setInterval(update, periodMs);
    const onVisible = () => document.visibilityState === "visible" && update();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active, periodMs]);
  return now;
}
