"use client";

import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, Info, Sparkles } from "lucide-react";
import { cn } from "./cn";
import { springSnappy } from "./motion";

export type ToastTone = "info" | "success" | "lavender";

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  /** Durée d'affichage en ms (défaut 3200). 0 : reste jusqu'à ce qu'on le ferme. */
  duration?: number;
  /** Action facultative (ex. « Annuler » après « J'ai fumé »). */
  action?: { label: string; onAction: () => void };
  /** Icône personnalisée (lucide). */
  icon?: ReactNode;
}

interface ToastItem extends ToastOptions {
  id: number;
}

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, number>();

function emit() {
  listeners.forEach((l) => l());
}

/** Ferme un toast. */
export function dismissToast(id: number): void {
  const t = timers.get(id);
  if (t) window.clearTimeout(t);
  timers.delete(id);
  items = items.filter((i) => i.id !== id);
  emit();
}

/** Affiche un toast depuis n'importe où (composant, store, gestionnaire). Renvoie son id. */
export function toast(opts: ToastOptions | string): number {
  const o: ToastOptions = typeof opts === "string" ? { message: opts } : opts;
  const id = nextId++;
  items = [...items.slice(-2), { ...o, id }]; // 3 au plus à l'écran
  emit();
  const duration = o.duration ?? 3200;
  if (duration > 0 && typeof window !== "undefined") {
    timers.set(id, window.setTimeout(() => dismissToast(id), duration));
  }
  return id;
}

/** Crochet : `const show = useToast(); show("C'est noté !")`. */
export function useToast(): typeof toast {
  return toast;
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const EMPTY: ToastItem[] = [];

const TONE: Record<ToastTone, string> = {
  info: "bg-ink text-surface",
  success: "bg-mint text-mint-ink",
  lavender: "bg-lav text-lav-ink",
};
const ICON: Record<ToastTone, ReactNode> = {
  info: <Info size={20} aria-hidden />,
  success: <CircleCheck size={20} aria-hidden />,
  lavender: <Sparkles size={20} aria-hidden />,
};

/** Zone d'affichage des toasts (à poser une fois dans le layout racine). Annoncée poliment aux lecteurs d'écran. */
export function ToastHost() {
  const list = useSyncExternalStore(subscribe, () => items, () => EMPTY);
  return (
    <div
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex flex-col items-center gap-2 px-4 pt-[max(12px,env(safe-area-inset-top))]"
    >
      <AnimatePresence initial={false}>
        {list.map((t) => {
          const tone = t.tone ?? "info";
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -24, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.95 }}
              transition={springSnappy}
              className={cn(
                "pointer-events-auto flex min-h-[48px] max-w-md items-center gap-3 rounded-2xl px-4 py-2 font-display text-[0.95rem] font-semibold shadow-float",
                TONE[tone],
              )}
            >
              {t.icon ?? ICON[tone]}
              <span>{t.message}</span>
              {t.action ? (
                <button
                  type="button"
                  className="tap-none -mr-2 ml-1 min-h-tap rounded-xl px-3 font-display font-bold underline underline-offset-4"
                  onClick={() => {
                    t.action?.onAction();
                    dismissToast(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              ) : null}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
