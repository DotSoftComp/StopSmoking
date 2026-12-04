"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Home, Pause, Play, RotateCcw, Vibrate, Volume2 } from "lucide-react";
import { Souffle } from "@/art";
import type { BreathingPattern } from "@/engine";
import { StoreError, useApp, useToday } from "@/store";
import {
  Button3D,
  Chip,
  Dialog,
  Pill,
  SpeechBubble,
  haptics,
  isHapticsEnabled,
  isSoundEnabled,
  playSound,
  setHapticsEnabled,
  setSoundEnabled,
  springBouncy,
  springSoft,
  toast,
  useConfetti,
} from "@/ui";
import { BackButton } from "./BackButton";
import { DEFAULT_PATTERN, DURATIONS_MIN, breathsPerMinute, completedCycles, cycleSeconds, formatClock, patternLabel, patternSentence, phaseText, spokenDuration } from "./breath";
import { Orb } from "./Orb";
import { PatternPicker } from "./PatternPicker";
import { useBreathSession } from "./useBreathSession";
import { useWakeLock } from "./useWakeLock";

export interface BreathSessionProps {
  onBack: () => void;
  onHome: () => void;
}

type Step = "setup" | "session" | "done";

interface Result {
  elapsedMs: number;
  cycles: number;
  complete: boolean;
  logged: boolean;
  pattern: BreathingPattern;
}

/** Une séance doit durer au moins 30 s pour être enregistrée (en dessous, c'est un essai). */
const MIN_LOG_SEC = 30;

/** Cohérence cardiaque seule : réglages, séance guidée (pause / reprise), résumé et enregistrement. */
export function BreathSession({ onBack, onHome }: BreathSessionProps) {
  const reduced = useReducedMotion() ?? false;
  const today = useToday();
  // Le rythme choisi est mémorisé dans le profil : on le retrouve ici, dans le flux « J'ai envie » et à la prochaine séance.
  const pattern: BreathingPattern = useApp((s) => s.profile?.breathingPattern) ?? DEFAULT_PATTERN;

  const [step, setStep] = useState<Step>("setup");
  const [minutes, setMinutes] = useState(5);
  const [vibrations, setVibrations] = useState(true);
  const [sounds, setSounds] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [announce, setAnnounce] = useState("");
  const [confetti, fire] = useConfetti(60);

  // Préférences lues côté client seulement (stockage local de l'appareil).
  useEffect(() => {
    const t = window.setTimeout(() => {
      setVibrations(isHapticsEnabled());
      setSounds(isSoundEnabled());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const choosePattern = (p: BreathingPattern) => {
    const r = useApp.getState().updateProfile({ breathingPattern: p });
    if (!r.ok) toast(r.reason);
  };
  const totalMs = minutes * 60_000;

  const logged = useRef(false);
  const session = useBreathSession({
    pattern,
    totalMs,
    onDone: (elapsedMs) => {
      const sec = Math.round(elapsedMs / 1000);
      const complete = elapsedMs >= totalMs - 50;
      let ok = false;
      if (sec >= MIN_LOG_SEC && !logged.current) {
        logged.current = true;
        try {
          useApp.getState().logBreathing({ durationSec: sec, pattern });
          ok = true;
        } catch (e) {
          toast(e instanceof StoreError ? e.message : "La séance n'a pas pu être enregistrée.");
        }
      }
      const cycles = completedCycles(elapsedMs, pattern);
      setResult({ elapsedMs, cycles, complete, logged: ok, pattern });
      setStep("done");
      setAnnounce("Séance terminée.");
      if (complete) {
        fire();
        haptics.success();
        playSound("success");
      }
    },
  });
  const { view, rootRef, start, pause, resume, stop, getElapsedMs } = session;

  useWakeLock(step === "session");

  const begin = () => {
    logged.current = false;
    setResult(null);
    setStep("session");
    playSound("pop"); // amorce l'audio dans le geste de l'utilisatrice (sans effet si le son est coupé)
    start();
    setAnnounce("Séance lancée. Inspire quand le cercle grandit, retiens quand il reste plein, expire quand il rétrécit.");
  };

  const togglePause = () => {
    if (view.status === "running") {
      pause();
      setAnnounce("Séance en pause.");
    } else if (view.status === "paused") {
      resume();
      setAnnounce("Séance reprise.");
    }
  };

  const askLeave = () => {
    if (step !== "session") {
      onBack();
      return;
    }
    if (getElapsedMs() < MIN_LOG_SEC * 1000) {
      logged.current = true; // trop court : on ne note rien
      stop();
      onBack();
      return;
    }
    if (view.status === "running") pause();
    setLeaveAsk(true);
  };

  const label = phaseText(view, view.status === "paused");
  const look = today?.look;
  const orbLook = look ? { form: look.form.creatureId, hat: look.hat, face: look.face, neck: look.neck, held: look.held } : undefined;
  const breaths = Math.round((minutes * 60) / cycleSeconds(pattern));
  const perMinute = breathsPerMinute(pattern);
  const perMinuteText = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(perMinute);

  return (
    <>
      {confetti}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      <AnimatePresence mode="wait" initial={false}>
        {step === "setup" ? (
          <motion.div key="setup" className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }} transition={springSoft}>
            <header className="flex items-center gap-3">
              <BackButton onClick={onBack} />
              <h1 className="font-display text-2xl font-bold text-onsky">Cohérence cardiaque</h1>
            </header>

            <div className="flex flex-col items-center gap-3">
              <SpeechBubble tail="bottom" className="max-w-[20rem]">
                Pose tes épaules, on respire doucement ensemble.
              </SpeechBubble>
              <div className="w-28">
                <Souffle mood="calm" form={look?.form.creatureId} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} label="Souffle respire calmement" />
              </div>
            </div>

            <section aria-labelledby="dur">
              <h2 id="dur" className="mb-2 font-display text-lg font-semibold text-onsky">
                Combien de temps ?
              </h2>
              <div role="radiogroup" aria-labelledby="dur" className="grid grid-cols-3 gap-3">
                {DURATIONS_MIN.map((m) => (
                  <ChoiceTile key={m} selected={minutes === m} onSelect={() => setMinutes(m)}>
                    <span className="font-display text-3xl font-bold leading-none">{m}</span>
                    <span className="text-sm font-extrabold">minutes</span>
                  </ChoiceTile>
                ))}
              </div>
            </section>

            <section aria-labelledby="rythme">
              <h2 id="rythme" className="mb-2 font-display text-lg font-semibold text-onsky">
                Quel rythme ?
              </h2>
              <PatternPicker value={pattern} onChange={choosePattern} />
              <p className="mt-2 text-sm font-bold text-onsky-2">
                {patternSentence(pattern)} Environ {breaths} respirations, soit {perMinuteText} par minute. Ton rythme est gardé pour la prochaine fois.
              </p>
            </section>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Retours">
              <Chip
                selected={vibrations}
                leading={<Vibrate size={16} aria-hidden="true" />}
                onClick={() => {
                  setHapticsEnabled(!vibrations);
                  setVibrations(!vibrations);
                }}
              >
                Vibrations
              </Chip>
              <Chip
                selected={sounds}
                leading={<Volume2 size={16} aria-hidden="true" />}
                onClick={() => {
                  setSoundEnabled(!sounds);
                  setSounds(!sounds);
                  if (!sounds) playSound("chime");
                }}
              >
                Sons doux
              </Chip>
            </div>

            <div className="mt-auto pt-2">
              <Button3D size="lg" block icon={<Play size={22} />} onClick={begin}>
                Commencer
              </Button3D>
              <p className="mt-2 text-center text-sm font-bold text-onsky-2">L'écran reste allumé pendant la séance.</p>
            </div>
          </motion.div>
        ) : null}

        {step === "session" ? (
          <motion.div key="session" className="flex flex-1 flex-col gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }} transition={springSoft}>
            <header className="flex items-center justify-between gap-3">
              <BackButton onClick={askLeave} label="Arrêter la séance" />
              <h1 className="sr-only">Séance de cohérence cardiaque</h1>
              <Pill tone="glass" icon={<RotateCcw />}>
                {patternLabel(pattern)}
              </Pill>
            </header>

            <div className="mt-4">
              <Orb rootRef={rootRef} look={orbLook} reduced={reduced} showProgress label="Cercle de respiration : il gonfle quand tu inspires, reste plein quand tu retiens, rétrécit quand tu expires" />
            </div>
            <p aria-hidden="true" className="mt-2 text-center font-display text-3xl font-bold text-onsky">
              {label}
            </p>
            <div className="text-center">
              <p className="font-display text-5xl font-bold tabular-nums text-onsky" aria-hidden="true">
                {formatClock(view.remainingSec ?? totalMs / 1000)}
              </p>
              <p className="text-sm font-extrabold text-onsky-2">
                <span className="sr-only">Temps restant : {spokenDuration(view.remainingSec ?? totalMs / 1000)}. </span>
                {view.status === "paused" ? "En pause, reprends quand tu veux" : "restantes"}
              </p>
            </div>

            <div className="mt-auto flex flex-col gap-1 pt-4">
              <Button3D variant="lavender" size="lg" block icon={view.status === "paused" ? <Play size={22} /> : <Pause size={22} />} onClick={togglePause}>
                {view.status === "paused" ? "Reprendre" : "Pause"}
              </Button3D>
              <Button3D
                variant="ghost"
                block
                onClick={() => {
                  if (getElapsedMs() < MIN_LOG_SEC * 1000) {
                    logged.current = true;
                    stop();
                    setStep("setup");
                    toast("Pas de souci, on recommence quand tu veux.");
                    return;
                  }
                  stop();
                }}
              >
                Terminer ici
              </Button3D>
            </div>
          </motion.div>
        ) : null}

        {step === "done" && result ? (
          <motion.div key="done" className="flex flex-1 flex-col items-center justify-center gap-4 text-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={springBouncy}>
            <div className="w-[min(54vw,210px)]">
              <Souffle mood={result.complete ? "cheer" : "happy"} form={look?.form.creatureId} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} bounceKey={result.complete ? "ok" : undefined} label="Souffle sourit" />
            </div>
            <h1 className="font-display text-4xl font-bold text-onsky">{result.complete ? "Séance terminée" : "Bien respiré"}</h1>
            <p className="max-w-xs text-lg font-bold text-onsky">
              {result.complete ? "Belle séance : tu as pris ce temps pour toi. Souffle est content." : "Même une courte pause fait du bien. Tu peux y revenir quand tu veux."}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Pill tone="glass">{spokenDuration(result.elapsedMs / 1000)}</Pill>
              <Pill tone="glass">{result.cycles} respirations</Pill>
              <Pill tone="glass">Rythme {patternLabel(result.pattern)}</Pill>
            </div>
            {result.logged ? (
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-onsky-2">
                <Check size={16} aria-hidden="true" /> Séance enregistrée dans ton parcours
              </p>
            ) : (
              <p className="max-w-xs text-sm font-extrabold text-onsky-2">Sous 30 secondes, on n'enregistre pas la séance : c'était un essai.</p>
            )}
            <div className="mt-3 flex w-full max-w-sm flex-col gap-1">
              <Button3D size="lg" block icon={<Home size={22} />} onClick={onHome}>
                Retour à l'accueil
              </Button3D>
              <Button3D
                variant="ghost"
                block
                icon={<RotateCcw size={20} />}
                onClick={() => {
                  setResult(null);
                  setStep("setup");
                }}
              >
                Refaire une séance
              </Button3D>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Dialog
        open={leaveAsk}
        onClose={() => {
          setLeaveAsk(false);
          resume();
        }}
        title="Arrêter la séance ?"
        description="Ta respiration jusqu'ici sera quand même notée."
        actions={
          <>
            <Button3D
              variant="lavender"
              block
              onClick={() => {
                setLeaveAsk(false);
                resume();
              }}
            >
              Reprendre
            </Button3D>
            <Button3D
              variant="ghost"
              block
              onClick={() => {
                setLeaveAsk(false);
                stop();
              }}
            >
              Terminer ici
            </Button3D>
          </>
        }
      />
    </>
  );
}

function ChoiceTile({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => {
        haptics.select();
        onSelect();
      }}
      className={`tap-none relative flex min-h-[80px] flex-col items-center justify-center gap-1 rounded-card border-2 px-2 py-3 text-ink transition-all duration-200 ease-spring active:scale-95 ${
        selected ? "scale-[1.03] border-lav-d bg-surface shadow-float" : "border-white/50 bg-surface/70 hover:bg-surface/85"
      }`}
    >
      {children}
      {selected ? (
        <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-lav text-lav-ink shadow-card">
          <Check size={14} strokeWidth={3} />
        </span>
      ) : null}
    </button>
  );
}
