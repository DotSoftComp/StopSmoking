"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "./cn";

export interface EggArtProps {
  /** Chaleur de l'œuf, de 0 (froid) à 1 (prêt à éclore) : réchauffe la teinte, accélère la pulsation. */
  heat?: number;
  /** Fissures visibles : 0 (intact) à 3 (sur le point d'éclore). */
  cracks?: 0 | 1 | 2 | 3;
  /** Halo lumineux derrière l'œuf (œuf prêt, mise en avant). */
  glow?: boolean;
  /** Couleur de base des taches et de l'ombre de la coquille (ex. la couleur d'un type). Défaut : crème tachetée de menthe. */
  tint?: string;
  /** Largeur en px (nombre) ou longueur CSS ; la hauteur suit (rapport 4:5). Défaut : 100 % du parent. */
  size?: number | string;
  /** Balancement et pulsation. Défaut true ; coupé si l'utilisatrice réduit les animations. */
  animated?: boolean;
  /** Description accessible. `false` : décoratif. */
  label?: string | false;
  className?: string;
}

const DEFAULT_TINT = "#2EC4A6";

const SPECKLES: ReadonlyArray<[x: number, y: number, r: number]> = [
  [42, 46, 3.2], [74, 36, 2.4], [84, 62, 3.6], [34, 74, 2.6], [58, 28, 2], [90, 88, 2.6], [26, 98, 3], [78, 112, 2.2],
];

const CRACKS: readonly string[] = [
  "M58 14 L53 28 L62 36 L55 48",
  "M88 40 L78 50 L84 60 L72 68 M34 56 L44 64 L38 74",
  "M60 142 L56 124 L66 116 L58 104 L70 94 L62 84 M100 70 L90 78 L96 90",
];

/** Œuf de nuage : coquille tachetée, petit visage endormi, collerette de nuage, fissures et chaleur selon l'avancement. */
export function EggArt({ heat = 0, cracks = 0, glow = false, tint = DEFAULT_TINT, size, animated = true, label = "Œuf de nuage", className }: EggArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const reduce = useReducedMotion();
  const h = Math.max(0, Math.min(1, heat));
  const awake = h >= 0.5;
  const move = animated && !reduce;
  const width = typeof size === "number" ? `${size}px` : size;
  const pulse = 2.8 - h * 1.6; // plus chaud = plus rapide
  const wobble = 1.5 + h * 3.5; // plus chaud = remue davantage

  return (
    <motion.div
      className={cn("relative inline-block select-none", className)}
      style={{ width: width ?? "100%", aspectRatio: "4 / 5", transformOrigin: "50% 92%" }}
      animate={move ? { rotate: [0, -wobble, 0, wobble, 0] } : undefined}
      transition={move ? { duration: 3.6 - h * 1.6, repeat: Infinity, ease: "easeInOut" } : undefined}
    >
      <svg
        viewBox="0 0 120 150"
        className="block h-full w-full overflow-visible"
        role={label === false ? undefined : "img"}
        aria-label={label === false ? undefined : label}
        aria-hidden={label === false ? true : undefined}
        focusable="false"
      >
        <defs>
          <radialGradient id={`${uid}-halo`} cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#FFC53D" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#FFC53D" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFC53D" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#FFF8E8" />
            <stop offset="100%" stopColor="#FCE9C4" />
          </linearGradient>
          <radialGradient id={`${uid}-warm`} cx="50%" cy="82%" r="70%">
            <stop offset="0%" stopColor="#FFC53D" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#FF9F43" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FF9F43" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${uid}-clip`}>
            <path d="M60 8 C90 8 110 55 110 90 C110 125 88 142 60 142 C32 142 10 125 10 90 C10 55 30 8 60 8 Z" />
          </clipPath>
        </defs>

        {glow ? (
          <motion.ellipse
            cx="60"
            cy="82"
            rx="82"
            ry="86"
            fill={`url(#${uid}-halo)`}
            animate={move ? { opacity: [0.55, 1, 0.55], scale: [0.94, 1.04, 0.94] } : { opacity: 0.85 }}
            transition={move ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" } : undefined}
            style={{ transformOrigin: "60px 82px" }}
          />
        ) : null}

        {/* ombre au sol */}
        <ellipse cx="60" cy="144" rx="38" ry="5" fill="#1B2B4B" opacity="0.16" />

        {/* coquille */}
        <path d="M60 8 C90 8 110 55 110 90 C110 125 88 142 60 142 C32 142 10 125 10 90 C10 55 30 8 60 8 Z" fill={`url(#${uid}-shell)`} />
        <g clipPath={`url(#${uid}-clip)`}>
          {/* reflet */}
          <ellipse cx="38" cy="44" rx="9" ry="16" fill="#FFFFFF" opacity="0.75" transform="rotate(24 38 44)" />
          {/* taches */}
          {SPECKLES.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={tint} opacity="0.55" />
          ))}
          {/* chaleur qui monte du bas */}
          <motion.rect
            x="0"
            y="0"
            width="120"
            height="150"
            fill={`url(#${uid}-warm)`}
            animate={move && h > 0 ? { opacity: [h * 0.5, h * 0.95, h * 0.5] } : undefined}
            transition={move ? { duration: pulse, repeat: Infinity, ease: "easeInOut" } : undefined}
            style={{ opacity: h * 0.75 }}
          />
        </g>
        <path
          d="M60 8 C90 8 110 55 110 90 C110 125 88 142 60 142 C32 142 10 125 10 90 C10 55 30 8 60 8 Z"
          fill="none"
          stroke={tint}
          strokeOpacity="0.55"
          strokeWidth="3"
        />

        {/* visage */}
        <g>
          {awake ? (
            <>
              <ellipse cx="46" cy="86" rx="4.2" ry="5.2" fill="#1B2B4B" />
              <ellipse cx="74" cy="86" rx="4.2" ry="5.2" fill="#1B2B4B" />
              <circle cx="47.5" cy="84" r="1.4" fill="#FFFFFF" />
              <circle cx="75.5" cy="84" r="1.4" fill="#FFFFFF" />
            </>
          ) : (
            <>
              <path d="M40 87 Q46 80 52 87" fill="none" stroke="#1B2B4B" strokeWidth="3.4" strokeLinecap="round" />
              <path d="M68 87 Q74 80 80 87" fill="none" stroke="#1B2B4B" strokeWidth="3.4" strokeLinecap="round" />
            </>
          )}
          <ellipse cx="36" cy="96" rx="6" ry="3.6" fill="#FF9FB5" opacity="0.7" />
          <ellipse cx="84" cy="96" rx="6" ry="3.6" fill="#FF9FB5" opacity="0.7" />
          <path d={awake ? "M54 98 Q60 106 66 98" : "M55 99 Q60 103 65 99"} fill="none" stroke="#1B2B4B" strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* collerette de nuage */}
        <g fill="#FFFFFF" stroke="#C9DAF0" strokeWidth="2">
          <circle cx="24" cy="130" r="15" />
          <circle cx="45" cy="136" r="16" />
          <circle cx="68" cy="137" r="16" />
          <circle cx="92" cy="130" r="15" />
        </g>
        <g fill="#FFFFFF">
          <circle cx="24" cy="130" r="13" />
          <circle cx="45" cy="136" r="14" />
          <circle cx="68" cy="137" r="14" />
          <circle cx="92" cy="130" r="13" />
          <rect x="22" y="132" width="72" height="12" />
        </g>

        {/* fissures cumulatives */}
        {cracks > 0 ? (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {CRACKS.slice(0, cracks).map((d, i) => (
              <g key={i}>
                {glow || h > 0.8 ? <path d={d} stroke="#FFC53D" strokeWidth="7" opacity="0.55" /> : null}
                <path d={d} stroke="#1B2B4B" strokeWidth="2.6" opacity="0.85" />
              </g>
            ))}
          </g>
        ) : null}
      </svg>
    </motion.div>
  );
}
