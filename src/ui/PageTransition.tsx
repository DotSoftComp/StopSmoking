"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { springSoft } from "./motion";

/** Entrée d'écran à ressort (fondu + léger glissement). À utiliser dans un template.tsx : il se remonte à chaque navigation. Respecte « réduire les animations ». */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springSoft}
      className="min-h-full"
    >
      {children}
    </motion.div>
  );
}
