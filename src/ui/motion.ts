/** Réglages de mouvement partagés : ressorts `motion` et variantes d'entrée. */
import type { Transition, Variants } from "motion/react";

/** Ressort « joyeux » de la planche (raideur 180, amortissement 14) : rebond visible. */
export const springBouncy: Transition = { type: "spring", stiffness: 180, damping: 14 };
/** Ressort vif et peu rebondissant : feuilles, onglets, boutons. */
export const springSnappy: Transition = { type: "spring", stiffness: 420, damping: 32 };
/** Ressort doux : transitions de page, apparitions. */
export const springSoft: Transition = { type: "spring", stiffness: 140, damping: 18 };

/** Apparition par le bas, pour des listes : `<motion.li variants={riseIn} custom={index} initial="hidden" animate="show">`. */
export const riseIn: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { ...springSoft, delay: Math.min(i, 8) * 0.04 } }),
};
