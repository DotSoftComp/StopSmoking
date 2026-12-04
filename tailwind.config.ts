import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

/** Couleur liée à une variable CSS « R G B » pour que les modificateurs d'opacité (`bg-mint/50`) fonctionnent. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

/**
 * Tokens de Nuageou. Les valeurs vivent dans src/app/globals.css (variables CSS clair / sombre) ;
 * ici on ne fait que les exposer à Tailwind. Voir docs/app/DESIGN.md.
 */
export default {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/ui/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/art/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // Thème : suit prefers-color-scheme sauf si <html data-theme="light|dark"> force un choix.
  darkMode: [
    "variant",
    [
      '@media (prefers-color-scheme: dark) { &:where(:not([data-theme="light"] *)) }',
      '&:where([data-theme="dark"] *)',
    ],
  ],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: { DEFAULT: v("surface"), 2: v("surface-2") },
        mist: v("mist"),
        line: v("line"),
        ink: { DEFAULT: v("ink"), 2: v("ink-2") },
        mint: { DEFAULT: v("mint"), d: v("mint-d"), ink: v("mint-ink"), soft: v("mint-soft"), text: v("mint-text") },
        sun: { DEFAULT: v("sun"), d: v("sun-d"), ink: v("sun-ink"), soft: v("sun-soft"), text: v("sun-text") },
        lav: { DEFAULT: v("lav"), d: v("lav-d"), ink: v("lav-ink"), soft: v("lav-soft"), text: v("lav-text") },
        rose: { DEFAULT: v("rose") },
        sky: { 1: v("sky-1"), 2: v("sky-2"), 3: v("sky-3") },
        onsky: { DEFAULT: v("on-sky"), 2: v("on-sky-2") },
        focus: v("focus"),
        // Raretés du Nuagédex (catalog.json).
        rarity: { commun: "#2EC4A6", rare: "#4DA3FF", epique: "#8E7CFF", legendaire: "#FFC53D" },
      },
      fontFamily: {
        display: ["var(--font-fredoka)", "var(--font-nunito)", "system-ui", "sans-serif"],
        body: ["var(--font-nunito)", "system-ui", "-apple-system", "sans-serif"],
      },
      // Échelle typographique (taille / interligne). Les titres et chiffres prennent `font-display`.
      fontSize: {
        xs: ["0.75rem", { lineHeight: "1rem" }],
        sm: ["0.875rem", { lineHeight: "1.25rem" }],
        base: ["1rem", { lineHeight: "1.5rem" }],
        lg: ["1.125rem", { lineHeight: "1.625rem" }],
        xl: ["1.25rem", { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem", { lineHeight: "1.875rem" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem" }],
        "4xl": ["2.375rem", { lineHeight: "2.625rem" }],
        "5xl": ["3rem", { lineHeight: "3.25rem" }],
        hero: ["4rem", { lineHeight: "4rem" }],
      },
      borderRadius: {
        chip: "12px",
        btn: "18px",
        card: "24px",
        sheet: "28px",
      },
      boxShadow: {
        card: "0 6px 18px rgb(var(--shadow) / 0.10)",
        float: "0 12px 32px rgb(var(--shadow) / 0.18)",
        sheet: "0 -8px 28px rgb(var(--shadow) / 0.16)",
        "edge-mint": "0 5px 0 rgb(var(--mint-d))",
        "edge-sun": "0 5px 0 rgb(var(--sun-d))",
        "edge-lav": "0 5px 0 rgb(var(--lav-d))",
        "edge-mist": "0 5px 0 rgb(var(--mist))",
      },
      spacing: {
        tab: "var(--tabbar-h)",
      },
      minHeight: { tap: "44px" },
      minWidth: { tap: "44px" },
      transitionTimingFunction: {
        spring: "var(--ease-spring)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-up": { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        pop: {
          "0%": { transform: "scale(0.6)", opacity: "0" },
          "60%": { transform: "scale(1.12)", opacity: "1" },
          "100%": { transform: "scale(1)" },
        },
        wiggle: {
          "0%,100%": { transform: "rotate(0)" },
          "25%": { transform: "rotate(-4deg)" },
          "75%": { transform: "rotate(4deg)" },
        },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        shimmer: { "0%": { backgroundPosition: "200% 0" }, "100%": { backgroundPosition: "-200% 0" } },
        breathe: { "0%,100%": { transform: "scale(0.82)" }, "50%": { transform: "scale(1)" } },
        spin: { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out both",
        "slide-up": "slide-up 0.45s var(--ease-spring) both",
        pop: "pop 0.4s var(--ease-spring) both",
        wiggle: "wiggle 0.5s ease-in-out",
        float: "float 4s ease-in-out infinite",
        shimmer: "shimmer 1.8s linear infinite",
        breathe: "breathe 10s ease-in-out infinite",
        spin: "spin 0.8s linear infinite",
      },
    },
  },
  plugins: [
    // Zones de sécurité iPhone (viewport-fit=cover) et hauteur d'écran dynamique.
    plugin(({ addUtilities }) => {
      addUtilities({
        ".pt-safe": { paddingTop: "env(safe-area-inset-top, 0px)" },
        ".pb-safe": { paddingBottom: "env(safe-area-inset-bottom, 0px)" },
        ".pl-safe": { paddingLeft: "env(safe-area-inset-left, 0px)" },
        ".pr-safe": { paddingRight: "env(safe-area-inset-right, 0px)" },
        ".px-safe": {
          paddingLeft: "env(safe-area-inset-left, 0px)",
          paddingRight: "env(safe-area-inset-right, 0px)",
        },
        ".h-dvh-safe": { height: "100dvh" },
        ".min-h-dvh-safe": { minHeight: "100dvh" },
        ".tap-none": { WebkitTapHighlightColor: "transparent", touchAction: "manipulation" },
        ".no-scrollbar": { scrollbarWidth: "none", msOverflowStyle: "none" },
        ".no-scrollbar::-webkit-scrollbar": { display: "none" },
      });
    }),
  ],
} satisfies Config;
