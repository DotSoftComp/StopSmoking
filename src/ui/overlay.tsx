"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";

/** Rend ses enfants dans <body> (après le montage côté client ; rien côté serveur). */
export function Portal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let openCount = 0;
const stack: symbol[] = [];

/**
 * Comportement commun des couches modales : piège de focus, Échap, restauration du focus,
 * et `inert` sur l'app derrière (lecteurs d'écran et clavier restent dans la couche).
 */
export function useModalBehavior(open: boolean, onClose: () => void, ref: RefObject<HTMLElement | null>, dismissible = true) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = Symbol("modal");
    stack.push(id);
    const previous = document.activeElement as HTMLElement | null;
    const shell = document.querySelector<HTMLElement>(".app-shell");
    openCount += 1;
    shell?.setAttribute("inert", "");

    const focusables = () => (ref.current ? Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)) : []);
    // On laisse l'animation d'entrée démarrer avant de déplacer le focus.
    const t = window.setTimeout(() => {
      const node = ref.current;
      const first = node?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[0] ?? node;
      first?.focus({ preventScroll: true });
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return; // seule la couche du dessus réagit
      if (e.key === "Escape" && dismissible) {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      const node = ref.current;
      if (e.key !== "Tab" || !node) return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        node.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!node.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);

    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey, true);
      const i = stack.indexOf(id);
      if (i >= 0) stack.splice(i, 1);
      openCount -= 1;
      if (openCount <= 0) {
        openCount = 0;
        shell?.removeAttribute("inert");
      }
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [open, ref, dismissible]);
}
