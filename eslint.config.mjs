import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [".next/**", ".next-*/**", "out/**", "node_modules/**", "next-env.d.ts", "public/**", "docs/**", "tsconfig.tsbuildinfo"],
  },
  {
    rules: {
      // Textes en français : les apostrophes droites sont voulues dans le JSX.
      "react/no-unescaped-entities": "off",
      // Règles « React Compiler » trop bruyantes pour des motifs volontaires :
      // montage différé (Portal, hydratation), « dernière valeur » dans une ref, remise à zéro d'un état au changement d'une clé.
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
    },
  },
  {
    // Les hooks de vue dépendent de `rev` (numéro de version des données lu dans getState()) : dépendance volontaire.
    files: ["src/store/index.ts"],
    rules: { "react-hooks/exhaustive-deps": "off" },
  },
  {
    files: ["tests/**"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
];

export default config;
