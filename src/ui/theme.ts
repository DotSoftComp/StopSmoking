/**
 * Thème : « auto » (suit l'appareil), « clair » ou « sombre ». Le choix est mémorisé dans localStorage (préférence
 * d'affichage propre à l'appareil, pas une donnée de suivi) et appliqué avant le premier affichage par le petit
 * script `THEME_BOOT_SCRIPT` posé dans le <head> (aucun flash). Met aussi à jour la couleur de barre (`theme-color`).
 */

export type ThemePref = "auto" | "light" | "dark";

export const THEME_KEY = "nuageou:theme";

/** Couleurs de barre du navigateur quand le thème est forcé (le ciel les affine ensuite selon l'heure). */
export const THEME_COLORS = { light: "#8CD3FF", dark: "#0A1128" } as const;

/**
 * Script exécuté dans le <head>, avant tout rendu : lit le choix, pose `data-theme` et aligne `theme-color`.
 * Écrit en ES5 et sans dépendance, volontairement court.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")return;var d=document.documentElement;d.setAttribute("data-theme",t);var c=t==="dark"?"${THEME_COLORS.dark}":"${THEME_COLORS.light}";var f=function(){var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){if(m[i].getAttribute("data-media")===null)m[i].setAttribute("data-media",m[i].getAttribute("media")||"");m[i].setAttribute("media","all");m[i].setAttribute("content",c)}};f();document.addEventListener("DOMContentLoaded",f)}catch(e){}})();`;

export function getThemePref(): ThemePref {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto";
  }
}

/** Couleur de barre à utiliser pour une balise `theme-color` donnée (selon le thème forcé, sinon son attribut media d'origine). */
export function metaIsDark(meta: HTMLMetaElement): boolean {
  const forced = document.documentElement.getAttribute("data-theme");
  if (forced === "dark" || forced === "light") return forced === "dark";
  const media = meta.getAttribute("data-media") ?? meta.getAttribute("media") ?? "";
  return media.includes("dark");
}

/** Applique le thème au document et mémorise le choix. */
export function setThemePref(pref: ThemePref): void {
  const root = document.documentElement;
  try {
    if (pref === "auto") window.localStorage.removeItem(THEME_KEY);
    else window.localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* stockage indisponible : le choix vaut pour cette session seulement */
  }
  if (pref === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", pref);
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    if (pref === "auto") {
      const original = m.getAttribute("data-media");
      if (original !== null) {
        if (original) m.setAttribute("media", original);
        else m.removeAttribute("media");
        m.removeAttribute("data-media");
      }
      const dark = (m.getAttribute("media") ?? "").includes("dark");
      m.setAttribute("content", dark ? THEME_COLORS.dark : THEME_COLORS.light);
    } else {
      if (m.getAttribute("data-media") === null) m.setAttribute("data-media", m.getAttribute("media") ?? "");
      m.setAttribute("media", "all");
      m.setAttribute("content", THEME_COLORS[pref]);
    }
  });
}
