"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "./cn";
import { DEFAULT_SKY_CONFIG, skyAt } from "./sky-phase";
import type { SkyPhase } from "./sky-phase";
import { metaIsDark } from "./theme";
import { minutesOfDay, parseHHMM } from "./time";

export interface SkyProps {
  /** Heure à afficher (Date ou timestamp ms). Absent : l'heure réelle, mise à jour toutes les 30 s. */
  now?: Date | number;
  /** Réveil : minutes depuis minuit ou « HH:MM » (défaut 08:00). */
  wake?: number | string;
  /** Fin de journée : minutes depuis minuit ou « HH:MM », peut être après minuit (défaut 02:00). */
  dayEnd?: number | string;
  /** Fige le ciel sur une phase (ex. "dusk" pour l'écran d'envie), sans suivre l'heure. */
  phase?: SkyPhase;
  /** Nuages qui dérivent et étoiles qui scintillent. Défaut true. */
  decor?: boolean;
  /** Aligne la couleur de la barre du navigateur (meta theme-color) sur le haut du ciel. */
  syncThemeColor?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const CLOUDS = [
  { top: "9%", w: 130, h: 34, dur: 95, delay: -22 },
  { top: "24%", w: 88, h: 24, dur: 72, delay: -48 },
  { top: "41%", w: 160, h: 40, dur: 120, delay: -80 },
];
const STARS: ReadonlyArray<[x: number, y: number, s: number, delay: number, dur: number]> = [
  [8, 6, 3, 0, 4], [19, 14, 2, 1.2, 5], [31, 5, 3, 2.1, 3.6], [44, 12, 2, 0.6, 4.4], [57, 4, 3, 1.7, 5.2],
  [68, 15, 2, 2.6, 3.8], [79, 7, 3, 0.3, 4.8], [91, 13, 2, 1.9, 4.2], [14, 27, 2, 2.3, 5.4], [36, 31, 3, 0.9, 3.9],
  [52, 24, 2, 1.4, 4.6], [73, 29, 3, 2.8, 4.1], [88, 33, 2, 0.5, 5], [25, 44, 2, 1.1, 4.3], [62, 41, 3, 2.4, 3.7],
  [83, 49, 2, 0.8, 4.9], [5, 52, 3, 1.6, 4.5], [46, 55, 2, 2.9, 5.1],
];

function toMinutes(v: number | string | undefined, fallback: number): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") return parseHHMM(v) ?? fallback;
  return fallback;
}

/**
 * Fond de ciel dont le dégradé suit l'heure de la journée de l'utilisatrice (aube, jour, crépuscule, nuit),
 * avec nuages et étoiles. Enveloppe son contenu : le texte posé dessus prend `text-onsky` / `text-onsky-2`
 * (sombre le jour, clair la nuit et en mode sombre).
 */
export function Sky({ now, wake, dayEnd, phase, decor = true, syncThemeColor = false, className, style, children }: SkyProps) {
  const [tick, setTick] = useState<number | null>(null);

  useEffect(() => {
    if (now !== undefined || phase !== undefined) return;
    const update = () => setTick(Date.now());
    update();
    const id = window.setInterval(update, 30_000);
    const onVisible = () => document.visibilityState === "visible" && update();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [now, phase]);

  const ms = now === undefined ? tick : now instanceof Date ? now.getTime() : now;
  const ready = ms !== null || phase !== undefined;
  const minutes = ms !== null ? minutesOfDay(new Date(ms)) : 12 * 60;
  const wakeMin = toMinutes(wake, DEFAULT_SKY_CONFIG.wake);
  const endMin = toMinutes(dayEnd, DEFAULT_SKY_CONFIG.dayEnd);

  const sky = useMemo(() => skyAt(minutes, { wake: wakeMin, dayEnd: endMin }, phase), [minutes, wakeMin, endMin, phase]);

  useEffect(() => {
    if (!syncThemeColor || !ready) return;
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
      m.setAttribute("content", metaIsDark(m) ? sky.dark[0] : sky.light[0]);
    });
  }, [syncThemeColor, ready, sky]);

  const nightness = sky.weights.night;
  const dayness = sky.weights.day + sky.weights.dawn + sky.weights.dusk * 0.55;
  const vars = {
    "--sky-a-1": sky.light[0], "--sky-a-2": sky.light[1], "--sky-a-3": sky.light[2],
    "--sky-d-1": sky.dark[0], "--sky-d-2": sky.dark[1], "--sky-d-3": sky.dark[2],
    "--on-sky-a": sky.lightText ? "255 255 255" : "27 43 75",
    "--on-sky-2-a": sky.lightText ? "214 224 247" : "75 94 128",
    "--stars-a": nightness.toFixed(2),
    "--clouds-a": Math.min(1, dayness).toFixed(2),
    ...style,
  } as CSSProperties;

  return (
    <div className={cn("sky-root relative isolate", className)} style={vars} data-sky-phase={sky.phase}>
      <div
        aria-hidden="true"
        className="sky-bg pointer-events-none absolute inset-0 -z-10 overflow-hidden transition-opacity duration-500"
        style={{ opacity: ready ? 1 : 0 }}
      >
        {decor ? (
          <>
            <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: "var(--clouds)" }}>
              {CLOUDS.map((c, i) => (
                <span
                  key={i}
                  className="sky-cloud"
                  style={{ top: c.top, width: c.w, height: c.h, opacity: 0.75, ["--dur" as string]: `${c.dur}s`, ["--delay" as string]: `${c.delay}s` }}
                />
              ))}
            </div>
            <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: "var(--stars)" }}>
              {STARS.map(([x, y, s, delay, dur], i) => (
                <span
                  key={i}
                  className="sky-star"
                  style={{ left: `${x}%`, top: `${y}%`, ["--s" as string]: `${s}px`, ["--delay" as string]: `${delay}s`, ["--dur" as string]: `${dur}s` }}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
      {children}
    </div>
  );
}
