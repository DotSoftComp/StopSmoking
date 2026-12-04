"use client";

import { useSyncExternalStore } from "react";

/**
 * Suspension des célébrations : un écran qui ne doit pas être interrompu (bilan du soir, envie, respiration)
 * appelle `suspendCelebrations()` et rend la main avec la fonction renvoyée. Les célébrations restent en file.
 */
let holds = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function suspendCelebrations(): () => void {
  holds += 1;
  emit();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds = Math.max(0, holds - 1);
    emit();
  };
}

export function useCelebrationsSuspended(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => holds > 0,
    () => false,
  );
}
