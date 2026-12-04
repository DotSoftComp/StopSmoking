"use client";

import { useId, useRef } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "./cn";
import { Portal, useModalBehavior } from "./overlay";
import { springBouncy } from "./motion";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Contenu libre entre la description et les actions. */
  children?: ReactNode;
  /** Boutons du bas (Button3D) ; empilés sur mobile. */
  actions?: ReactNode;
  /** "alertdialog" pour une confirmation qui attend une réponse (réinitialisation, suppression). */
  role?: "dialog" | "alertdialog";
  /** false : Échap et toucher du fond ne ferment pas. */
  dismissible?: boolean;
  className?: string;
}

/** Boîte de dialogue centrée (confirmation, information), accessible : focus piégé, Échap, aria-modal. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  actions,
  role = "dialog",
  dismissible = true,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useModalBehavior(open, onClose, ref, dismissible);

  return (
    <Portal>
      <AnimatePresence>
        {open ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center px-5 pb-safe pt-safe"
            key="dialog"
          >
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
              role={role}
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={description ? descId : undefined}
              tabIndex={-1}
              className={cn(
                "relative w-full max-w-sm rounded-card bg-surface p-6 text-ink shadow-float outline-none",
                className,
              )}
              initial={{ opacity: 0, scale: 0.85, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 8 }}
              transition={springBouncy}
            >
              <h2 id={titleId} className="font-display text-2xl font-semibold">
                {title}
              </h2>
              {description ? (
                <p id={descId} className="mt-2 text-base text-ink-2">
                  {description}
                </p>
              ) : null}
              {children ? <div className="mt-4">{children}</div> : null}
              {actions ? <div className="mt-6 flex flex-col gap-3">{actions}</div> : null}
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </Portal>
  );
}
