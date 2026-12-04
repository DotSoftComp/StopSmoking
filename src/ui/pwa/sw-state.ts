"use client";

/** État partagé du service worker : une mise à jour est-elle prête (worker « waiting ») ? Lu par <UpdateToast/>. */

let waiting: ServiceWorker | null = null;
let dismissed = false;
let reloading = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function subscribeUpdate(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Vrai quand une nouvelle version est installée et attend la validation de l'utilisatrice. */
export function updateAvailable(): boolean {
  return waiting !== null && !dismissed;
}

export function setWaitingWorker(w: ServiceWorker | null): void {
  waiting = w;
  dismissed = false;
  emit();
}

/** Masque l'invite jusqu'à la prochaine ouverture. */
export function dismissUpdate(): void {
  dismissed = true;
  emit();
}

/** Active la nouvelle version puis recharge la page une seule fois (jamais de rechargement brutal sans clic). */
export function applyUpdate(): void {
  if (!waiting) return;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
  waiting.postMessage({ type: "SKIP_WAITING" });
}
