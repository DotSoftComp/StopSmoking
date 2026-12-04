"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RefreshCw } from "lucide-react";
import { Button3D } from "../Button3D";
import { springSnappy } from "../motion";
import { applyUpdate, dismissUpdate, subscribeUpdate, updateAvailable } from "./sw-state";

/** Invite « Mise à jour disponible, relancer » : n'apparaît que lorsqu'une nouvelle version attend, ne recharge jamais sans clic. */
export function UpdateToast() {
  const show = useSyncExternalStore(subscribeUpdate, updateAvailable, () => false);
  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={springSnappy}
          className="fixed inset-x-0 z-[48] mx-auto flex w-[calc(100%-32px)] max-w-md items-center gap-3 rounded-card bg-ink p-3 pl-4 text-surface shadow-float"
          style={{ bottom: "calc(max(var(--tabbar-h, 0px), env(safe-area-inset-bottom, 0px)) + 12px)" }}
        >
          <RefreshCw size={22} aria-hidden className="shrink-0" />
          <p className="flex-1 font-display text-[0.95rem] font-semibold leading-snug">Mise à jour disponible</p>
          <button
            type="button"
            onClick={dismissUpdate}
            className="tap-none min-h-tap rounded-xl px-2 text-sm font-bold opacity-80"
          >
            Plus tard
          </button>
          <Button3D size="sm" variant="sun" className="!mb-0" onClick={applyUpdate} haptic="soft">
            Relancer
          </Button3D>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
