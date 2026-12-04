"use client";

import { useSyncExternalStore } from "react";

/**
 * État d'installation de la PWA : appareil (iOS / Android / autre), mode « app installée » (standalone),
 * invite native d'installation (Chrome / Android) et mémorisation du refus.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type Platform = "ios" | "android" | "other";

const DISMISS_KEY = "nuageou:install-dismissed";
const DISMISS_DAYS = 21;

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => {
  snapshot = compute();
  listeners.forEach((l) => l());
};

export interface InstallState {
  platform: Platform;
  /** L'app tourne en plein écran, installée : ne jamais afficher d'invite. */
  standalone: boolean;
  /** Chrome / Android a proposé l'invite native. */
  canPrompt: boolean;
  /** L'utilisatrice a déjà refusé récemment. */
  dismissed: boolean;
}

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    installed ||
    nav.standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches
  );
}

function wasDismissed(): boolean {
  try {
    const t = Number(window.localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(t) && t > 0 && Date.now() - t < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

const SERVER: InstallState = { platform: "other", standalone: true, canPrompt: false, dismissed: true };

function compute(): InstallState {
  return { platform: detectPlatform(), standalone: isStandalone(), canPrompt: deferred !== null, dismissed: wasDismissed() };
}

let snapshot: InstallState = SERVER;
let initialized = false;

function init() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  snapshot = compute();
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    emit();
  });
}

function subscribe(cb: () => void): () => void {
  init();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Crochet : état d'installation (côté serveur : standalone = true pour ne rien afficher avant l'hydratation). */
export function useInstall(): InstallState & {
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  dismiss: () => void;
} {
  const state = useSyncExternalStore(subscribe, () => snapshot, () => SERVER);
  return {
    ...state,
    promptInstall: async () => {
      if (!deferred) return "unavailable";
      const ev = deferred;
      deferred = null;
      await ev.prompt();
      const { outcome } = await ev.userChoice;
      emit();
      return outcome;
    },
    dismiss: () => {
      try {
        window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        /* ignoré */
      }
      emit();
    },
  };
}

// Écoute dès le chargement du module : l'événement d'installation peut arriver avant le premier rendu du composant.
if (typeof window !== "undefined") init();
