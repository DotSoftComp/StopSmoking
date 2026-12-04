"use client";

import { useEffect } from "react";
import { setWaitingWorker } from "./sw-state";

/** Fichiers à mettre en cache dès la première visite : ce que la page vient de charger (JS, CSS, polices hachés). */
function loadedAssets(): string[] {
  return performance
    .getEntriesByType("resource")
    .map((e) => new URL(e.name, location.href))
    .filter((u) => u.origin === location.origin && u.pathname.startsWith("/_next/static/"))
    .map((u) => u.pathname + u.search);
}

/**
 * Enregistre /sw.js en production uniquement (en `next dev`, on désinstalle tout service worker et on vide ses caches
 * pour éviter les écrans périmés). Détecte les nouvelles versions et les signale à <UpdateToast/>.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => void r.unregister()));
      if ("caches" in window) void caches.keys().then((ks) => ks.filter((k) => k.startsWith("nuageou-")).forEach((k) => void caches.delete(k)));
      return;
    }

    let timer: number | undefined;
    let cancelled = false;
    // La version de build dans l'URL force une mise à jour du worker à chaque déploiement.
    const version = process.env.NEXT_PUBLIC_BUILD_ID ?? "0";

    const watch = (reg: ServiceWorkerRegistration) => {
      const check = (w: ServiceWorker | null) => {
        if (w && navigator.serviceWorker.controller) setWaitingWorker(w);
      };
      check(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w?.addEventListener("statechange", () => {
          if (w.state === "installed") check(w);
        });
      });
    };

    const start = async () => {
      try {
        const reg = await navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(version)}`, {
          scope: "/",
          updateViaCache: "none",
        });
        if (cancelled) return;
        watch(reg);
        // Premier chargement : transmet au worker ce que la page a déjà chargé pour qu'il le garde hors ligne.
        void navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ type: "CACHE_URLS", urls: loadedAssets() }));
        const recheck = () => void reg.update().catch(() => {});
        document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && recheck());
        timer = window.setInterval(recheck, 60 * 60 * 1000);
      } catch {
        /* pas de service worker (navigation privée, http) : l'app reste utilisable */
      }
    };

    // On attend la fin du chargement pour ne pas concurrencer le premier affichage.
    if (document.readyState === "complete") void start();
    else window.addEventListener("load", () => void start(), { once: true });

    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
    };
  }, []);

  return null;
}
