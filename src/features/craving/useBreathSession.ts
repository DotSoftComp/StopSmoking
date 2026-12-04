"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { clockElapsed, clockPause, clockResume, clockStart, stoppedClock } from "@/engine";
import type { BreathingPattern, SessionClock } from "@/engine";
import { haptics, playSound } from "@/ui";
import { breathFrame, completedCycles } from "./breath";
import type { BreathFrame } from "./breath";

export type SessionStatus = "idle" | "running" | "paused" | "done";

export interface BreathView {
  status: SessionStatus;
  phase: BreathFrame["phase"];
  count: number;
  cycles: number;
  /** Secondes restantes de la séance (null si elle n'a pas de durée). */
  remainingSec: number | null;
}

export interface UseBreathSessionOptions {
  pattern: BreathingPattern;
  /** Durée active totale en ms. Sans valeur, la séance dure tant qu'on ne l'arrête pas. */
  totalMs?: number;
  /** Compte à rebours avant le premier souffle (défaut 3 s). */
  leadInMs?: number;
  /** Appelé une fois à la fin (durée écoulée, ou arrêt volontaire) avec le temps actif en ms. */
  onDone?: (elapsedMs: number) => void;
}

export interface BreathSession {
  view: BreathView;
  /** À poser sur l'élément qui porte les variables CSS `--lv` (taille, 0..1), `--pg` (avancement, 0..1) et `--pulse` (pulsation d'une retenue, 0..1). */
  rootRef: RefObject<HTMLDivElement | null>;
  start: () => void;
  pause: () => void;
  resume: () => void;
  /** Termine maintenant (arrêt volontaire). */
  stop: () => void;
  /** Temps actif écoulé en ms (hors compte à rebours) : à lire dans un gestionnaire, pas pendant le rendu. */
  getElapsedMs: () => number;
}

const IDLE: BreathView = { status: "idle", phase: "ready", count: 0, cycles: 0, remainingSec: null };

/**
 * Séance de cohérence cardiaque pilotée par des horodatages : le temps écoulé = cumul des tronçons « en marche »,
 * calculé depuis `Date.now()` (horloge pure de `src/engine/breath.ts`). Si l'onglet passe en arrière-plan, le calcul reste
 * juste au retour. Le cercle est animé directement dans le DOM (variables CSS) : React ne se re-rend qu'au changement de seconde.
 * Cycle : inspire, retiens, expire, (retiens) ; haptique à chaque changement de phase.
 */
export function useBreathSession({ pattern, totalMs = Infinity, leadInMs = 3000, onDone }: UseBreathSessionOptions): BreathSession {
  const [view, setView] = useState<BreathView>(IDLE);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const clock = useRef<SessionClock>(stoppedClock());
  const lastKey = useRef("");
  const lastPhase = useRef<BreathFrame["phase"]>("ready");
  const doneRef = useRef(false);
  const cfg = useRef({ pattern, totalMs, onDone });
  useEffect(() => {
    cfg.current = { pattern, totalMs, onDone };
  });

  const elapsed = useCallback(() => clockElapsed(clock.current, Date.now()), []);

  const paint = useCallback((level: number, progress: number, pulse = 0) => {
    const el = rootRef.current;
    if (!el) return;
    el.style.setProperty("--lv", level.toFixed(4));
    el.style.setProperty("--pg", progress.toFixed(4));
    el.style.setProperty("--pulse", pulse.toFixed(4));
  }, []);

  const finish = useCallback(
    (finalMs: number) => {
      if (doneRef.current) return;
      doneRef.current = true;
      clock.current = { acc: finalMs, t0: null };
      paint(0, Number.isFinite(cfg.current.totalMs) ? 1 : 0);
      setView({ status: "done", phase: "done", count: 0, cycles: completedCycles(finalMs, cfg.current.pattern), remainingSec: 0 });
      cfg.current.onDone?.(Math.max(0, finalMs));
    },
    [paint],
  );

  const tick = useCallback(() => {
    if (doneRef.current) return;
    const e = elapsed();
    const { pattern: p, totalMs: total } = cfg.current;
    const f = breathFrame(e, p, total);
    if (f.phase === "done") {
      finish(total);
      return;
    }
    paint(f.level, Number.isFinite(total) ? Math.max(0, e) / total : 0, f.pulse);
    // Un retour haptique à chaque changement de phase (inspire, retenue, expire, retenue), seulement si l'écran est visible.
    if (f.phase !== "ready" && f.phase !== lastPhase.current && document.visibilityState === "visible") {
      if (f.phase === "inhale") haptics.breath();
      else if (f.phase === "exhale") haptics.soft();
      else haptics.tap();
      playSound("tap");
    }
    lastPhase.current = f.phase;
    const remainingSec = Number.isFinite(total) ? Math.ceil((total - Math.max(0, e)) / 1000) : null;
    const key = `${f.phase}|${f.count}|${remainingSec}|${f.cycles}`;
    if (key !== lastKey.current) {
      lastKey.current = key;
      setView({ status: "running", phase: f.phase, count: f.count, cycles: f.cycles, remainingSec });
    }
  }, [elapsed, finish, paint]);

  const running = view.status === "running";
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      tick();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    // Filet de sécurité : si requestAnimationFrame est suspendu (onglet caché), un minuteur lent garde la fin de séance juste.
    const slow = window.setInterval(tick, 1000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(slow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [running, tick]);

  const start = useCallback(() => {
    doneRef.current = false;
    clock.current = clockStart(leadInMs, Date.now());
    lastKey.current = "";
    lastPhase.current = "ready";
    paint(0, 0);
    const { totalMs: total } = cfg.current;
    setView({ status: "running", phase: "ready", count: Math.ceil(leadInMs / 1000), cycles: 0, remainingSec: Number.isFinite(total) ? Math.ceil(total / 1000) : null });
  }, [leadInMs, paint]);

  const pause = useCallback(() => {
    if (clock.current.t0 === null) return;
    clock.current = clockPause(clock.current, Date.now());
    setView((v) => ({ ...v, status: "paused" }));
  }, []);

  const resume = useCallback(() => {
    if (clock.current.t0 !== null || doneRef.current) return;
    clock.current = clockResume(clock.current, Date.now());
    lastKey.current = "";
    setView((v) => ({ ...v, status: "running" }));
  }, []);

  const stop = useCallback(() => finish(Math.min(Math.max(0, elapsed()), cfg.current.totalMs)), [elapsed, finish]);

  const getElapsedMs = useCallback(() => Math.max(0, Math.min(elapsed(), cfg.current.totalMs)), [elapsed]);

  return { view, rootRef, start, pause, resume, stop, getElapsedMs };
}
