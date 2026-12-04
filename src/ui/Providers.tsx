"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

/** Fournisseurs globaux : `motion` respecte « réduire les animations » du système (pas de mouvement de transformation). */
export function Providers({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
