"use client";

import type { CSSProperties, RefObject } from "react";
import { Souffle } from "@/art";
import type { Mood } from "@/art";

export interface OrbLook {
  form?: string;
  hat?: string;
  face?: string;
  neck?: string;
  held?: string;
}

export interface OrbProps {
  /** Reçoit `--lv` (0..1, taille de la respiration), `--pg` (0..1, avancement) et `--pulse` (0..1, pulsation douce pendant une retenue), écrits directement dans le DOM. */
  rootRef: RefObject<HTMLDivElement | null>;
  look?: OrbLook;
  mood?: Mood;
  /** Anneau d'avancement de la séance autour du cercle. */
  showProgress?: boolean;
  /** Mouvement réduit : le cercle bouge moins (amplitude réduite) mais continue de guider la respiration. */
  reduced?: boolean;
  label?: string;
  /** Classes de taille (largeur) du cercle. */
  sizeClass?: string;
}

/**
 * Cercle de cohérence cardiaque : halo, anneau et cœur lavande qui gonflent avec `--lv`, Souffle au centre
 * dont la taille suit la respiration. La classe `keep-motion` conserve l'animation en « mouvement réduit »
 * (c'est le contenu de l'écran), avec une amplitude plus douce.
 */
export function Orb({ rootRef, look, mood = "calm", showProgress = false, reduced = false, label = "Cercle de respiration", sizeClass = "w-[min(70vw,34dvh,288px)]" }: OrbProps) {
  const amp = reduced ? 0.4 : 1;
  const style = { "--amp": amp } as CSSProperties;
  // Pendant une retenue, le cercle reste plein (ou vide) et ne fait qu'une très légère pulsation (--pulse, ±3,5 %).
  const scale = (range: number) => `scale(calc((1 - (1 - var(--lv, 0)) * ${range} * var(--amp)) * (1 + var(--pulse, 0) * 0.035 * var(--amp))))`;
  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={label}
      className={`keep-motion relative mx-auto aspect-square select-none ${sizeClass}`}
      style={style}
    >
      {showProgress ? (
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="48.5" fill="none" stroke="rgb(255 255 255 / 0.28)" strokeWidth="1.8" />
          <circle
            cx="50"
            cy="50"
            r="48.5"
            fill="none"
            stroke="#FFC53D"
            strokeWidth="2.4"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1 1"
            style={{ strokeDashoffset: "calc(1 - var(--pg, 0))" }}
          />
        </svg>
      ) : null}
      {/* halo */}
      <div
        aria-hidden="true"
        className="keep-motion absolute inset-[3%] rounded-full"
        style={{
          background: "radial-gradient(circle, rgb(255 255 255 / 0.55) 0%, rgb(255 255 255 / 0.18) 55%, transparent 72%)",
          transform: scale(0.42),
          opacity: "calc(0.55 + var(--lv, 0) * 0.45)",
          willChange: "transform",
        }}
      />
      {/* anneau */}
      <div
        aria-hidden="true"
        className="keep-motion absolute inset-[9%] rounded-full border-[3px] border-white/60"
        style={{ transform: scale(0.4), willChange: "transform" }}
      />
      {/* cœur */}
      <div
        aria-hidden="true"
        className="keep-motion absolute inset-[18%] rounded-full"
        style={{
          background: "radial-gradient(circle at 34% 28%, #CFC7FF 0%, #9C8DFF 52%, #6657D6 100%)",
          boxShadow: "0 0 0 5px rgb(255 255 255 / 0.22), 0 18px 40px rgb(40 30 120 / 0.35), inset 0 -10px 24px rgb(40 30 140 / 0.25)",
          transform: scale(0.52),
          willChange: "transform",
        }}
      />
      {/* Souffle */}
      <div
        className="keep-motion absolute left-1/2 top-1/2 w-[50%]"
        style={{
          translate: "-50% -50%",
          transform: scale(0.18),
          willChange: "transform",
        }}
      >
        <Souffle
          mood={mood}
          form={look?.form}
          hat={look?.hat}
          face={look?.face}
          neck={look?.neck}
          held={look?.held}
          animated={!reduced}
          label={false}
        />
      </div>
    </div>
  );
}
