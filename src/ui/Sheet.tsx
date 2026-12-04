"use client";

import { useId, useRef } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { X } from "lucide-react";
import { cn } from "./cn";
import { haptics } from "./haptics";
import { Portal, useModalBehavior } from "./overlay";
import { springSnappy } from "./motion";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Titre visible (aussi le nom accessible de la feuille). */
  title?: string;
  /** Nom accessible si aucun titre visible. */
  ariaLabel?: string;
  /** false : ni Échap, ni toucher du fond, ni glissement ne ferment (étape obligatoire). Défaut true. */
  dismissible?: boolean;
  /** Affiche le bouton de fermeture ✕. Défaut true si dismissible. */
  showClose?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Feuille du bas modale et accessible : piège de focus, Échap, glisser vers le bas pour fermer, zones de sécurité iPhone. */
export function Sheet({ open, onClose, title, ariaLabel, dismissible = true, showClose, className, children }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const controls = useDragControls();
  useModalBehavior(open, onClose, ref, dismissible);
  const close = showClose ?? dismissible;

  return (
    <Portal>
      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-50 flex flex-col justify-end" key="sheet">
            <motion.div
              className="absolute inset-0 bg-[rgb(var(--shadow)/0.5)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={dismissible ? onClose : undefined}
              aria-hidden="true"
            />
            <motion.div
              ref={ref}
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? titleId : undefined}
              aria-label={title ? undefined : ariaLabel}
              tabIndex={-1}
              className={cn(
                "relative mx-auto flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-sheet bg-surface text-ink shadow-sheet outline-none",
                className,
              )}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={springSnappy}
              drag={dismissible ? "y" : false}
              dragControls={controls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.7 }}
              onDragEnd={(_e, info) => {
                if (info.offset.y > 110 || info.velocity.y > 600) {
                  haptics.tap();
                  onClose();
                }
              }}
            >
              {/* zone de prise : poignée + titre, seule à déclencher le glissement (le contenu reste défilable) */}
              <div
                className={cn("shrink-0 touch-none px-5 pt-3", dismissible && "cursor-grab")}
                onPointerDown={(e) => dismissible && controls.start(e)}
              >
                <div className="mx-auto h-1.5 w-11 rounded-full bg-mist" aria-hidden="true" />
                <div className="flex min-h-[44px] items-center justify-between gap-3 pt-2">
                  {title ? (
                    <h2 id={titleId} className="font-display text-xl font-semibold">
                      {title}
                    </h2>
                  ) : (
                    <span />
                  )}
                  {close ? (
                    <button
                      type="button"
                      onClick={onClose}
                      onPointerDown={(e) => e.stopPropagation()}
                      aria-label="Fermer"
                      className="tap-none -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-mist"
                    >
                      <X size={22} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-1">
                {children}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </Portal>
  );
}
