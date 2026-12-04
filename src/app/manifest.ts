import type { MetadataRoute } from "next";

/** Manifeste PWA : plein écran portrait, couleurs du ciel, icônes PNG générées par scripts/gen-icons.mjs. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nuageou",
    short_name: "Nuageou",
    description: "Fume moins ou arrête, à ton rythme, avec Souffle le petit nuage. Gratuit, sans compte, tout reste sur ton téléphone.",
    lang: "fr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#D9F1FF",
    theme_color: "#8CD3FF",
    categories: ["health", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "J'ai envie",
        short_name: "J'ai envie",
        description: "Ouvrir directement l'écran d'envie",
        url: "/craving",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
