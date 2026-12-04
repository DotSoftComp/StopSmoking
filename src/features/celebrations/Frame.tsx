"use client";

import { motion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { Button3D, springBouncy, springSoft } from "@/ui";

export interface FrameProps {
  /** Petit texte au-dessus du titre (ex. « Éclosion ! »). */
  eyebrow?: string;
  /** Titre principal (le nom accessible de la boîte de dialogue). */
  title: string;
  /** Couleur du halo derrière l'illustration. */
  accent?: string;
  /** L'illustration (Souffle, œuf, escalier…). */
  art: ReactNode;
  /** Le reste : puces, phrase, détails. */
  children?: ReactNode;
  /** Libellé du bouton principal. Défaut « Génial ! ». */
  cta?: string;
  /** Action du bouton principal. */
  onDone: () => void;
  /** Bouton secondaire discret (ex. « Plus tard »). */
  secondary?: { label: string; onClick: () => void };
  /** Cache le bouton (tant qu'une séquence n'est pas finie). */
  hideCta?: boolean;
  /** Variante du bouton principal. */
  variant?: "sun" | "mint";
  /** Pas d'effet de rayons (célébrations sobres). */
  calm?: boolean;
}

/**
 * Cadre commun des célébrations : fond sombre translucide, halo coloré et rayons, boîte de dialogue plein écran
 * (focus sur le bouton, lecteurs d'écran : titre lu en premier), safe-area.
 */
export function Frame({ eyebrow, title, accent = "#FFC53D", art, children, cta = "Génial !", onDone, secondary, hideCta = false, variant = "sun", calm = false }: FrameProps) {
  const titleId = useId();
  const button = useRef<HTMLButtonElement>(null);

  // Focus sur le bouton principal dès qu'il apparaît.
  useEffect(() => {
    if (hideCta) return;
    const t = window.setTimeout(() => button.current?.focus({ preventScroll: true }), 80);
    return () => window.clearTimeout(t);
  }, [hideCta]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[55] flex flex-col overflow-hidden text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ background: "rgb(var(--shadow) / 0.93)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}
    >
      {/* halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(circle at 50% 36%, ${accent}66 0%, ${accent}22 38%, transparent 66%)` }}
      />
      {/* rayons */}
      {calm ? null : (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[36%] h-[150vmax] w-[150vmax] -translate-x-1/2 -translate-y-1/2"
          style={{
            background: "repeating-conic-gradient(from 0deg, rgb(255 255 255 / 0.10) 0deg 8deg, transparent 8deg 24deg)",
            WebkitMaskImage: "radial-gradient(circle, #000 0%, transparent 38%)",
            maskImage: "radial-gradient(circle, #000 0%, transparent 38%)",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
        />
      )}

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col items-center overflow-y-auto px-6 pt-[max(24px,env(safe-area-inset-top))] text-center">
        <div className="my-auto flex w-full flex-col items-center gap-3 py-4">
          {eyebrow ? (
            <motion.p
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springSoft, delay: 0.1 }}
              className="rounded-full bg-white/15 px-4 py-1 font-display text-sm font-semibold uppercase tracking-widest"
            >
              {eyebrow}
            </motion.p>
          ) : null}
          <div className="flex min-h-[210px] w-full items-center justify-center">{art}</div>
          <motion.h2
            key={title}
            id={titleId}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...springBouncy, delay: 0.25 }}
            className="font-display text-4xl font-bold leading-tight drop-shadow-[0_3px_0_rgb(0_0_0/0.25)]"
          >
            {title}
          </motion.h2>
          {children}
        </div>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col gap-1 px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-2">
        {hideCta ? (
          <div className="h-[65px]" aria-hidden="true" />
        ) : (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springSoft, delay: 0.4 }} className="flex flex-col gap-1">
            <Button3D ref={button} size="lg" block variant={variant} haptic="success" onClick={onDone}>
              {cta}
            </Button3D>
            {secondary ? (
              <button
                type="button"
                onClick={secondary.onClick}
                className="tap-none mx-auto min-h-tap rounded-2xl px-4 font-display text-base font-semibold text-white/80 underline decoration-2 underline-offset-4"
              >
                {secondary.label}
              </button>
            ) : null}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
