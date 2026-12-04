/** Navigation de l'app : onglets, routes sans barre d'onglets, correspondance route → onglet actif. */

export interface TabDef {
  href: string;
  label: string;
  /** Préfixes de route qui allument cet onglet (en plus de href). */
  alsoActiveFor?: string[];
  /** Bouton central surélevé « J'ai envie ». */
  center?: boolean;
}

/** Les 5 onglets, dans l'ordre d'affichage (l'icône est associée dans TabBar). */
export const TABS: readonly TabDef[] = [
  { href: "/", label: "Aujourd'hui", alsoActiveFor: ["/journal", "/dex", "/outings"] },
  { href: "/path", label: "Parcours" },
  { href: "/craving", label: "J'ai envie", center: true },
  { href: "/stats", label: "Stats" },
  { href: "/me", label: "Moi" },
];

/** Routes plein écran : la barre d'onglets y est masquée. */
// « /outings/go » : la sortie en cours est plein écran, comme « J'ai envie » (pas de barre d'onglets à toucher par erreur).
export const FULLSCREEN_ROUTES: readonly string[] = ["/onboarding", "/craving", "/outings/go"];

export function isFullscreenRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return FULLSCREEN_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

export function isTabActive(tab: TabDef, pathname: string | null): boolean {
  if (!pathname) return false;
  if (tab.href === "/") {
    return pathname === "/" || (tab.alsoActiveFor ?? []).some((p) => pathname === p || pathname.startsWith(`${p}/`));
  }
  return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
}
