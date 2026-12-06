/* Nuageou : service worker, sobre et écrit à la main.
 *
 * - Enregistré uniquement en production, sous l'URL /sw.js?v=<identifiant de build> : la version nomme les caches,
 *   et une URL différente à chaque déploiement force la détection de la mise à jour.
 * - Cache « static »  : fichiers hachés /_next/static/*, polices, icônes. Cache d'abord (immuables).
 * - Cache « pages »   : navigations et données de pages. Réseau d'abord, repli sur le cache, puis /offline.html.
 * - Les réponses en erreur ne sont jamais mises en cache. Les requêtes non-GET, d'autres origines et les
 *   extensions de navigateur sont ignorées.
 * - La nouvelle version attend : elle ne prend la main que sur message { type: "SKIP_WAITING" } (clic sur « Relancer »).
 */
"use strict";

const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const PREFIX = "nuageou-";
const STATIC = `${PREFIX}static-${VERSION}`;
const PAGES = `${PREFIX}pages-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const MAX_PAGES = 240;
const NAV_TIMEOUT_MS = 4000;

// Écrans préchargés à l'installation pour que l'app s'ouvre hors ligne après une première visite.
// « /outings/go/_ » est la coquille de l'écran de sortie : on la sert pour n'importe quel /outings/go/<id> quand il n'y a pas de réseau.
const ROUTES = ["/", "/path", "/stats", "/journal", "/dex", "/me", "/sucre", "/craving", "/onboarding", "/outings", "/outings/ladder", "/outings/episode", "/outings/carnet", "/outings/stats", "/outings/help", "/outings/go/_"];
const OUTING_SHELL = "/outings/go/_";
const OUTING_PATH = /^\/outings\/go\/[^/]+\/?$/;
const STATIC_FILES = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

const isCacheable = (res) => res && res.status === 200 && (res.type === "basic" || res.type === "default");

/** Extrait les chemins /_next/static/... d'un document HTML (balises et données de flux RSC). */
function extractAssets(html) {
  const found = new Set();
  const direct = /\/_next\/static\/[A-Za-z0-9_\-./%~]+\.(?:js|css|woff2?)/g;
  const relative = /["']static\/((?:chunks|css|media)\/[A-Za-z0-9_\-./%~]+\.(?:js|css|woff2?))["']/g;
  let m;
  while ((m = direct.exec(html))) found.add(m[0]);
  while ((m = relative.exec(html))) found.add(`/_next/static/${m[1]}`);
  return [...found];
}

/** Garde au plus `max` entrées : on retire d'abord les anciennes données de navigation (?_rsc=…), jamais les pages précachées. */
async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  let extra = keys.length - max;
  if (extra <= 0) return;
  for (const k of keys) {
    if (extra <= 0) break;
    if (k.url.includes("_rsc=")) {
      await cache.delete(k);
      extra--;
    }
  }
  if (extra > 0) {
    const rest = await cache.keys();
    for (let i = 0; i < extra && i < rest.length; i++) await cache.delete(rest[i]);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      const statics = await caches.open(STATIC);
      await pages.add(new Request(OFFLINE_URL, { cache: "reload" })); // obligatoire : sans lui, l'installation échoue et se retente

      // Le reste est au mieux : un échec réseau ne doit pas empêcher l'installation.
      const assets = new Set();
      const cacheRoute = async (route) => {
        try {
          const res = await fetch(route, { cache: "reload", credentials: "same-origin" });
          if (!isCacheable(res) || res.redirected) return;
          const html = await res.clone().text();
          extractAssets(html).forEach((a) => assets.add(a));
          await pages.put(route, res);
        } catch (_) {
          /* hors ligne ou page indisponible */
        }
      };
      // Pages supplémentaires déclarées par l'app (une fiche par créature), lues dans /precache.json.
      let extra = [];
      try {
        const res = await fetch("/precache.json", { cache: "reload" });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.routes)) extra = data.routes.filter((r) => typeof r === "string" && r.startsWith("/") && !r.startsWith("//"));
        }
      } catch (_) {
        /* liste indisponible : on garde au moins les écrans principaux */
      }
      await Promise.all(ROUTES.map(cacheRoute));
      for (let i = 0; i < extra.length; i += 6) await Promise.all(extra.slice(i, i + 6).map(cacheRoute));
      await Promise.all(
        [...STATIC_FILES, ...assets].map((url) =>
          fetch(url, { credentials: "same-origin" })
            .then((res) => (isCacheable(res) ? statics.put(url, res) : undefined))
            .catch(() => undefined),
        ),
      );
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC, PAGES]);
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && !keep.has(k)).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (data.type === "CACHE_URLS" && Array.isArray(data.urls)) {
    // Fichiers déjà chargés par la page lors de la première visite (avant que le worker ne la contrôle).
    event.waitUntil(
      (async () => {
        const statics = await caches.open(STATIC);
        await Promise.all(
          data.urls
            .filter((u) => typeof u === "string" && u.startsWith("/_next/static/"))
            .map(async (u) => {
              if (await statics.match(u)) return;
              try {
                const res = await fetch(u, { credentials: "same-origin" });
                if (isCacheable(res)) await statics.put(u, res);
              } catch (_) {
                /* ignoré */
              }
            }),
        );
      })(),
    );
  }
});

async function cacheFirst(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (isCacheable(res)) cache.put(request, res.clone());
  return res;
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

async function networkFirst(request, { navigation }) {
  const cache = await caches.open(PAGES);
  const cached = await cache.match(request, { ignoreSearch: navigation });
  try {
    // S'il existe une copie, on n'attend pas un réseau très lent.
    const net = fetch(request);
    const res = await (cached && navigation ? withTimeout(net, NAV_TIMEOUT_MS) : net);
    if (isCacheable(res) && !res.redirected) {
      await cache.put(request, res.clone());
      trim(PAGES, MAX_PAGES);
    }
    return res;
  } catch (err) {
    if (cached) return cached;
    if (navigation && OUTING_PATH.test(new URL(request.url).pathname)) {
      const shell = await cache.match(OUTING_SHELL);
      if (shell) return shell;
    }
    if (navigation) {
      const offline = await cache.match(OFFLINE_URL);
      if (offline) return offline;
    }
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return; // extensions (chrome-extension:…)
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;
  if (request.headers.has("range")) return; // médias partiels

  const p = url.pathname;
  if (p.startsWith("/_next/static/") || p.startsWith("/icons/") || /\.(?:woff2?|ttf|otf)$/.test(p)) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, { navigation: true }));
  } else if (request.headers.has("rsc") || url.searchParams.has("_rsc") || p === "/manifest.webmanifest") {
    event.respondWith(networkFirst(request, { navigation: false }));
  }
  // Tout le reste (ex. /_next/image, API éventuelles) : réseau normal.
});
