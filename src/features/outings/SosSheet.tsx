"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { GROUNDING_STEPS } from "@/engine";
import type { BreathingPattern } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Sheet, cn, haptics, toast } from "@/ui";
import { Orb } from "@/features/craving/Orb";
import { DEFAULT_PATTERN, formatClock, patternLabel, phaseText } from "@/features/craving/breath";
import { useBreathSession } from "@/features/craving/useBreathSession";
import { useSouffleLook } from "./look";
import { Segmented } from "@/features/stats/Segmented";

export type SosTab = "breath" | "grounding";
export type SosUsed = "respiration" | "ancrage";

/** Une séance de respiration doit durer 30 s pour être enregistrée (en dessous, c'est un essai) : comme l'écran de respiration. */
const MIN_LOG_SEC = 30;
/** Dès 15 s de respiration, « ce qui a aidé » est pré-coché (modifiable) : même un court moment peut avoir servi. */
const MIN_USED_SEC = 15;
const SESSION_MS = 3 * 60_000;

interface PanelProps {
  /** Appelé quand l'exercice a servi (au moins un peu). */
  onUsed?: (what: SosUsed) => void;
  /** Le parent peut demander l'arrêt propre (fermeture de la feuille). */
  registerStop?: (stop: (() => void) | null) => void;
}

/** Respiration avec retenue (le rythme du profil, 5-2-5 par défaut) : démarre tout de suite, pause possible. */
export function BreathPanel({ onUsed, registerStop }: PanelProps) {
  const reduced = useReducedMotion() ?? false;
  const pattern: BreathingPattern = useApp((s) => s.profile?.breathingPattern) ?? DEFAULT_PATTERN;
  const look = useSouffleLook();
  const logged = useRef(false);
  const [result, setResult] = useState<{ sec: number; complete: boolean } | null>(null);

  const session = useBreathSession({
    pattern,
    totalMs: SESSION_MS,
    leadInMs: 2000,
    onDone: (elapsedMs) => {
      const sec = Math.round(elapsedMs / 1000);
      if (sec >= MIN_USED_SEC) onUsed?.("respiration");
      if (sec >= MIN_LOG_SEC && !logged.current) {
        logged.current = true;
        try {
          useApp.getState().logBreathing({ durationSec: sec, pattern });
        } catch (e) {
          toast(e instanceof StoreError ? e.message : "La séance n'a pas pu être enregistrée.");
        }
      }
      setResult({ sec, complete: elapsedMs >= SESSION_MS - 50 });
    },
  });
  const { view, rootRef, start, pause, resume, stop } = session;

  // Démarre dès l'ouverture : en cas de besoin, pas de réglage à faire.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const t = window.setTimeout(() => start(), 250);
    return () => window.clearTimeout(t);
  }, [start]);

  // Arrêt propre quand la feuille se ferme (la séance déjà faite est notée).
  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  });
  useEffect(() => {
    registerStop?.(() => stopRef.current());
    return () => registerStop?.(null);
  }, [registerStop]);

  const paused = view.status === "paused";
  const running = view.status === "running" || paused;

  return (
    <div className="flex flex-col items-center gap-3 pb-2 pt-1 text-center">
      <p className="text-sm font-bold text-ink-2">
        Rythme {patternLabel(pattern)} : tu inspires, tu retiens, tu expires. Rien d&apos;autre à faire.
      </p>
      {result ? (
        <div className="flex flex-col items-center gap-3 py-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-mint-soft text-mint-text">
            <Check size={30} aria-hidden="true" />
          </div>
          <p className="font-display text-xl font-semibold">{result.complete ? "Belle respiration" : "Bien respiré"}</p>
          <p className="max-w-xs text-sm font-bold text-ink-2">
            {result.sec >= MIN_LOG_SEC ? "C'est noté dans tes respirations." : "Même quelques souffles font du bien. Tu peux recommencer quand tu veux."}
          </p>
          <Button3D
            variant="ghost"
            icon={<RotateCcw size={20} aria-hidden="true" />}
            onClick={() => {
              logged.current = false;
              setResult(null);
              start();
            }}
          >
            Recommencer
          </Button3D>
        </div>
      ) : (
        <>
          <Orb rootRef={rootRef} look={look} reduced={reduced} label="Cercle de respiration : il gonfle quand tu inspires, reste plein quand tu retiens, rétrécit quand tu expires" sizeClass="w-[min(56vw,34dvh,230px)]" />
          <p aria-live="polite" className="font-display text-2xl font-bold">
            {phaseText(view, paused)}
          </p>
          <p className="text-sm font-extrabold tabular-nums text-ink-2">
            <span aria-hidden="true">{formatClock(view.remainingSec ?? SESSION_MS / 1000)}</span>
            <span className="sr-only">Temps restant : {formatClock(view.remainingSec ?? SESSION_MS / 1000)}</span>
          </p>
          <div className="flex w-full gap-2">
            <Button3D
              variant="lavender"
              block
              disabled={!running}
              icon={paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
              onClick={() => (paused ? resume() : pause())}
            >
              {paused ? "Reprendre" : "Pause"}
            </Button3D>
            <Button3D variant="ghost" block disabled={!running} onClick={() => stop()}>
              Terminer ici
            </Button3D>
          </div>
        </>
      )}
    </div>
  );
}

/** Ancrage 5-4-3-2-1 guidé : cinq étapes calmes, une à la fois. */
export function GroundingPanel({ onUsed }: PanelProps) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const step = GROUNDING_STEPS[i];
  const last = i === GROUNDING_STEPS.length - 1;
  return (
    <div className="flex flex-col items-center gap-4 pb-2 pt-1 text-center">
      {done ? (
        <div className="flex flex-col items-center gap-3 py-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-mint-soft text-mint-text">
            <Check size={30} aria-hidden="true" />
          </div>
          <p className="font-display text-xl font-semibold">Tu es ici, maintenant</p>
          <p className="max-w-xs text-sm font-bold text-ink-2">Prends un grand souffle lent. Tu peux refaire l&apos;exercice autant de fois que tu veux.</p>
          <Button3D
            variant="ghost"
            icon={<RotateCcw size={20} aria-hidden="true" />}
            onClick={() => {
              setI(0);
              setDone(false);
            }}
          >
            Recommencer
          </Button3D>
        </div>
      ) : (
        <>
          <ol className="flex items-center gap-2" aria-label={`Étape ${i + 1} sur ${GROUNDING_STEPS.length}`}>
            {GROUNDING_STEPS.map((s, k) => (
              <li
                key={s.count}
                aria-current={k === i ? "step" : undefined}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full font-display text-base font-bold transition-all duration-300",
                  k === i ? "scale-110 bg-lav text-lav-ink shadow-card" : k < i ? "bg-mint-soft text-mint-text" : "bg-mist text-ink-2",
                )}
              >
                {k < i ? <Check size={16} aria-hidden="true" /> : s.count}
              </li>
            ))}
          </ol>
          <div aria-live="polite" className="flex min-h-[210px] flex-col items-center justify-center gap-3 px-2">
            <p className="font-display text-7xl font-bold leading-none text-lav-text">{step.count}</p>
            <p className="font-display text-2xl font-semibold">choses à {step.sense}</p>
            <p className="max-w-xs text-base font-bold text-ink-2">{step.text}</p>
          </div>
          <div className="flex w-full gap-2">
            <Button3D variant="ghost" block disabled={i === 0} onClick={() => setI((n) => Math.max(0, n - 1))}>
              Précédent
            </Button3D>
            <Button3D
              variant="lavender"
              block
              onClick={() => {
                haptics.soft();
                if (last) {
                  setDone(true);
                  onUsed?.("ancrage");
                } else setI((n) => n + 1);
              }}
            >
              {last ? "J'ai fini" : "Suivant"}
            </Button3D>
          </div>
        </>
      )}
    </div>
  );
}

export interface SosSheetProps {
  open: boolean;
  onClose: () => void;
  tab: SosTab;
  onTab: (t: SosTab) => void;
  /** Ce qui a servi : pour pré-cocher « ce qui a aidé ». */
  onUsed?: (what: SosUsed) => void;
}

/** SOS en feuille du bas : respiration avec retenue et ancrage 5-4-3-2-1, sans quitter l'écran. */
export function SosSheet({ open, onClose, tab, onTab, onUsed }: SosSheetProps) {
  const stopRef = useRef<(() => void) | null>(null);
  const register = useCallback((fn: (() => void) | null) => {
    stopRef.current = fn;
  }, []);
  const close = () => {
    stopRef.current?.();
    onClose();
  };
  return (
    <Sheet open={open} onClose={close} title="Je reprends pied" className="min-h-[60dvh]">
      <div className="mb-3">
        <Segmented
          label="Choisir un exercice"
          value={tab}
          options={[
            { value: "breath", label: "Respirer" },
            { value: "grounding", label: "Les 5 sens" },
          ]}
          onChange={(t) => {
            stopRef.current?.();
            onTab(t);
          }}
        />
      </div>
      {open && tab === "breath" ? <BreathPanel key="breath" onUsed={onUsed} registerStop={register} /> : null}
      {open && tab === "grounding" ? <GroundingPanel key="grounding" onUsed={onUsed} /> : null}
      <p className="mt-2 text-center text-xs font-bold text-ink-2">Tu n&apos;as rien à réussir. Si ça ne va pas, tu peux t&apos;arrêter et rentrer.</p>
    </Sheet>
  );
}
