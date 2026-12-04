/**
 * Retour haptique. Android / Chrome : navigator.vibrate. iOS Safari 17.4+ (PWA comprise) : on déclenche le
 * « clic » natif d'un <input type="checkbox" switch> caché. Ne lève jamais d'erreur si rien n'est disponible.
 * À appeler depuis un gestionnaire d'événement utilisateur (clic, toucher) : iOS refuse sinon.
 */

const KEY = "nuageou:haptics";
let enabled = true;
let loaded = false;

function load(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    if (window.localStorage.getItem(KEY) === "off") enabled = false;
  } catch {
    /* stockage indisponible : on garde le défaut */
  }
}

/** Active ou coupe les vibrations (mémorisé sur l'appareil). */
export function setHapticsEnabled(on: boolean): void {
  load();
  enabled = on;
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* ignoré */
  }
}

export function isHapticsEnabled(): boolean {
  load();
  return enabled;
}

let iosLabel: HTMLLabelElement | null = null;

function iosTick(): void {
  try {
    if (!iosLabel || !iosLabel.isConnected) {
      const label = document.createElement("label");
      label.setAttribute("aria-hidden", "true");
      label.style.display = "none";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("switch", "");
      input.tabIndex = -1;
      label.appendChild(input);
      document.head.appendChild(label);
      iosLabel = label;
    }
    iosLabel.click();
  } catch {
    /* ignoré */
  }
}

/** Joue un motif : durées en ms, alternant vibration / pause (ex. [10, 40, 10]). */
export function vibrate(pattern: number | number[]): void {
  load();
  if (!enabled || typeof navigator === "undefined") return;
  try {
    if (typeof navigator.vibrate === "function") {
      // Chrome bloque (et journalise une erreur) toute vibration tant qu'aucun geste n'a eu lieu sur la page.
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      navigator.vibrate(pattern);
      return;
    }
    // iOS : un « tick » par segment de vibration.
    const segs = Array.isArray(pattern) ? pattern : [pattern];
    let at = 0;
    segs.forEach((ms, i) => {
      if (i % 2 === 0) {
        if (at === 0) iosTick();
        else window.setTimeout(iosTick, at);
      }
      at += ms;
    });
  } catch {
    /* ignoré */
  }
}

/** Retours prêts à l'emploi. */
export const haptics = {
  /** Léger toucher (boutons, onglets). */
  tap: () => vibrate(8),
  /** Changement de sélection (roue d'heure, chips). */
  select: () => vibrate(5),
  /** Action posée (cigarette enregistrée, envie lancée). */
  soft: () => vibrate(18),
  /** Victoire : deux pulsations. */
  success: () => vibrate([14, 70, 24]),
  /** Pour un accompagnement de respiration : une pulsation douce. */
  breath: () => vibrate(30),
  /** Motif libre. */
  pattern: vibrate,
};
