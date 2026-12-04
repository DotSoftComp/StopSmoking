import type { NextConfig } from "next";

// Identifiant de build partagé : nomme les caches du service worker (/sw.js?v=…) et force sa mise à jour à chaque déploiement.
// Posé dans process.env pour que les processus enfants de `next build` réutilisent la même valeur.
const BUILD_ID =
  process.env.NEXT_PUBLIC_BUILD_ID ??
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 10) ??
  Date.now().toString(36);
process.env.NEXT_PUBLIC_BUILD_ID = BUILD_ID;

const nextConfig: NextConfig = {
  // Dossier de build isolé par agent/exécution (NEXT_DIST_DIR=.next-xyz) pour éviter les verrous entre serveurs de dev parallèles.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  generateBuildId: async () => BUILD_ID,
  async headers() {
    return [
      {
        // En-têtes sûrs pour toutes les pages.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
      {
        // Le service worker ne doit jamais être mis en cache : c'est lui qui pilote les mises à jour.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        // Icônes et page hors ligne : non hachées, cache modéré.
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/offline.html",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
