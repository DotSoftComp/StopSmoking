"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";

const COLORS = ["#2EC4A6", "#FFC53D", "#8E7CFF", "#FF8FA6", "#8CD3FF", "#FF8A3D"];

export interface ConfettiProps {
  /** Compteur de déclenchement : à chaque nouvelle valeur (> 0), une pluie de confettis part. */
  burst: number;
  /** Nombre de confettis (défaut 48). */
  count?: number;
  onDone?: () => void;
}

interface Piece {
  x: number; dx: number; rot: number; delay: number; dur: number; w: number; h: number; round: boolean; color: string;
}

/** Petit générateur déterministe pour que les confettis soient reproductibles d'un rendu à l'autre. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Pluie de confettis pour une victoire. Ne rend rien (et appelle onDone) si l'utilisatrice réduit les animations. */
export function Confetti({ burst, count = 48, onDone }: ConfettiProps) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (burst <= 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      onDone?.();
      return;
    }
    setShown(burst);
    const t = window.setTimeout(() => {
      setShown(0);
      onDone?.();
    }, 3600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burst]);

  const pieces = useMemo<Piece[]>(() => {
    if (!shown) return [];
    const r = rng(shown * 9973);
    return Array.from({ length: count }, (_, i) => {
      const size = 6 + r() * 7;
      return {
        x: 8 + r() * 84,
        dx: (r() - 0.5) * 220,
        rot: (r() - 0.5) * 1080,
        delay: r() * 0.35,
        dur: 2 + r() * 1.3,
        w: size,
        h: size * (0.5 + r() * 0.9),
        round: r() > 0.7,
        color: COLORS[i % COLORS.length],
      };
    });
  }, [shown, count]);

  if (!shown) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={`${shown}-${i}`}
          className="confetti-piece"
          style={
            {
              "--x": `${p.x}%`, "--dx": `${p.dx}px`, "--rot": `${p.rot}deg`, "--delay": `${p.delay}s`, "--dur": `${p.dur}s`,
              "--w": `${p.w}px`, "--h": `${p.h}px`, "--c": p.color, "--r": p.round ? "50%" : "2px",
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Crochet pratique : `const [confetti, fire] = useConfetti();` puis `{confetti}` dans le JSX et `fire()` à la victoire. */
export function useConfetti(count?: number): [node: React.ReactNode, fire: () => void] {
  const [burst, setBurst] = useState(0);
  const fire = useCallback(() => setBurst((b) => b + 1), []);
  return [<Confetti key="confetti" burst={burst} count={count} />, fire];
}
