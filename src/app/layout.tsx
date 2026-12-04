import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import { Providers } from "@/ui/Providers";
import { ToastHost } from "@/ui/Toast";
import { InstallHint } from "@/ui/pwa/InstallHint";
import { UpdateToast } from "@/ui/pwa/UpdateToast";
import ServiceWorkerRegister from "@/ui/pwa/ServiceWorkerRegister";
import { THEME_BOOT_SCRIPT } from "@/ui/theme";
import splash from "./splash.json";

// Polices servies depuis l'app (auto-hébergées par next/font), donc disponibles hors ligne.
const fredoka = Fredoka({ subsets: ["latin", "latin-ext"], variable: "--font-fredoka", display: "swap" });
const nunito = Nunito({ subsets: ["latin", "latin-ext"], variable: "--font-nunito", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Nuageou", template: "%s · Nuageou" },
  description:
    "Nuageou t'accompagne, sans pression, pour fumer moins ou arrêter, avec Souffle le petit nuage. Gratuit, sans compte : tout reste sur ton téléphone.",
  applicationName: "Nuageou",
  formatDetection: { telephone: false, email: false, address: false },
  // Next ne pose que « mobile-web-app-capable » ; les iPhone un peu anciens attendent encore la balise Apple.
  other: { "apple-mobile-web-app-capable": "yes" },
  appleWebApp: {
    capable: true,
    title: "Nuageou",
    statusBarStyle: "default",
    startupImage: splash.map((s) => ({
      url: s.file,
      media: `screen and (device-width: ${s.width}px) and (device-height: ${s.height}px) and (-webkit-device-pixel-ratio: ${s.ratio}) and (orientation: portrait)`,
    })),
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

// Zoom autorisé (accessibilité), plein écran jusque sous l'encoche (viewport-fit=cover, marges via env(safe-area-inset-*)).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#8CD3FF" },
    { media: "(prefers-color-scheme: dark)", color: "#0A1128" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${fredoka.variable} ${nunito.variable}`} suppressHydrationWarning>
      <head>
        {/* Applique le thème choisi avant le premier affichage : pas de flash clair/sombre. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
        >
          Aller au contenu
        </a>
        <Providers>
          {children}
          <ToastHost />
          <InstallHint />
          <UpdateToast />
        </Providers>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
