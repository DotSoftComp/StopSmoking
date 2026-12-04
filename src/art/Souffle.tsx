"use client";

import { useId, useMemo } from "react";
import type { CSSProperties } from "react";
import { MOOD_LABELS, SOUFFLE_ASPECT, SOUFFLE_VIEWBOX, hasForm, renderSouffleInner } from "./render";
import type { RenderOptions } from "./render";
import type { Mood } from "./types";

export interface SouffleProps extends Omit<RenderOptions, "idPrefix"> {
  /** Humeur (défaut : content). */
  mood?: Mood;
  /** Largeur en px (nombre) ou toute longueur CSS ; la hauteur suit. Défaut : 100 % du parent. */
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Flottement et clignement légers (coupés si l'utilisatrice réduit les animations). Défaut : true. Mettre false dans les grilles. */
  animated?: boolean;
  /** Créature verrouillée : silhouette sombre, sans détail ni nom révélé. */
  locked?: boolean;
  /** Changer cette valeur déclenche un petit rebond de joie (victoire, nouvelle cigarette évitée). */
  bounceKey?: string | number;
  /** Description accessible. `false` : décoratif (aria-hidden). Défaut : « Souffle, content ». */
  label?: string | false;
}

/** Rend Souffle ou une créature du Nuagédex en SVG inline, avec tenues, humeur et ids uniques par instance. */
export function Souffle({
  mood = "happy",
  form,
  hat,
  face,
  neck,
  held,
  size,
  className,
  style,
  animated = true,
  locked = false,
  bounceKey,
  label,
}: SouffleProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const prefix = `s${uid}-`;
  const inner = useMemo(
    () => renderSouffleInner(mood, { form, hat, face, neck, held, idPrefix: prefix }),
    [mood, form, hat, face, neck, held, prefix],
  );

  const defaultLabel = locked
    ? "Créature inconnue, pas encore débloquée"
    : `${form && hasForm(form) && form !== "base" ? "Créature du Nuagédex" : "Souffle"}, ${MOOD_LABELS[mood] ?? MOOD_LABELS.happy}`;
  const decorative = label === false;
  const text = typeof label === "string" ? label : defaultLabel;

  const width = typeof size === "number" ? `${size}px` : size;
  const wrapped = bounceKey !== undefined;
  const sized: CSSProperties = {
    width: wrapped ? "100%" : width,
    aspectRatio: `${SOUFFLE_ASPECT}`,
    ...style,
  };

  const svg = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={SOUFFLE_VIEWBOX}
      className={["souffle", animated && !locked ? "souffle--animated" : "", locked ? "souffle--locked" : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      style={sized}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : text}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );

  // Le rebond est porté par un conteneur pour pouvoir relancer l'animation en changeant `key`.
  if (!wrapped) return svg;
  return (
    <span key={bounceKey} className="souffle-bounce" style={{ display: "block", width: width ?? "100%", maxWidth: "100%" }}>
      {svg}
    </span>
  );
}
