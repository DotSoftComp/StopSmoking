"use client";

import { ArrowLeft } from "lucide-react";
import { haptics } from "@/ui";

/** Bouton retour rond (cible 48 px) posé sur le ciel : verre dépoli, jamais masqué. */
export function BackButton({ onClick, label = "Retour" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        haptics.tap();
        onClick();
      }}
      className="tap-none inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#1B2B4B] shadow-card backdrop-blur-md transition-transform duration-200 ease-spring active:scale-90"
    >
      <ArrowLeft size={24} aria-hidden="true" />
    </button>
  );
}
