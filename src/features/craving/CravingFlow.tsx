"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Heart, Home, Timer, Wind } from "lucide-react";
import { Souffle } from "@/art";
import { TRIGGERS, mergeContext } from "@/engine";
import type { BreathingPattern, ContextPatch, Portion, SmokeContext } from "@/engine";
import { StoreError, useApp, useToday } from "@/store";
import { Button3D, Card, Chip, Dialog, Pill, Sheet, SpeechBubble, haptics, playSound, springBouncy, springSoft, toast, useConfetti } from "@/ui";
import { BackButton } from "./BackButton";
import { DEFAULT_PATTERN, formatClock, patternLabel, phaseText, spokenDuration } from "./breath";
import { DetailsBlock, PortionPicker } from "@/features/context/ContextFields";
import { CRAVING_MS, DISTRACTIONS, phraseAt } from "./copy";
import { Orb } from "./Orb";
import { useBreathSession } from "./useBreathSession";
import { useSecondClock } from "./useSecondClock";
import { useWakeLock } from "./useWakeLock";

export interface CravingFlowProps {
  cravingId: string;
  startedAt: number;
  resumed?: boolean;
  /** Quitter l'écran sans rien noter. */
  onLeave: () => void;
  onHome: () => void;
  /** Enchaîner sur une séance de cohérence cardiaque seule. */
  onBreathe: () => void;
}

type Stage = { kind: "active" } | { kind: "won"; cravingId: string; durationSec: number; todayCount: number } | { kind: "smoked"; durationSec: number };

function messageOf(e: unknown): string {
  return e instanceof StoreError ? e.message : "Oups, ça n'a pas pu être enregistré. Réessaie dans un instant.";
}

/** Le flux « J'ai envie » : cohérence cardiaque, compte à rebours, raison, distractions, puis issue (tenu / fumé). */
export function CravingFlow({ cravingId, startedAt, resumed = false, onLeave, onHome, onBreathe }: CravingFlowProps) {
  const reduced = useReducedMotion() ?? false;
  const today = useToday();
  const reason = useApp((s) => s.profile?.reason ?? "");
  // Le rythme mémorisé (profil) : le même que dans la séance seule.
  const pattern: BreathingPattern = useApp((s) => s.profile?.breathingPattern) ?? DEFAULT_PATTERN;

  const [stage, setStage] = useState<Stage>({ kind: "active" });
  const [done, setDone] = useState<string[]>([]);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [smokeSheet, setSmokeSheet] = useState(false);
  const [trigger, setTrigger] = useState<string | null>(null);
  /** Détails (émotion, lieu, avec qui, intensité, note) de la cigarette fumée quand même. */
  const [smokeContext, setSmokeContext] = useState<SmokeContext>({});
  const [smokePortion, setSmokePortion] = useState<Portion>(1);
  /** Détails de l'envie tenue, ajoutés après coup. */
  const [wonContext, setWonContext] = useState<SmokeContext>({});
  /** Déclencheur ajouté après coup à une envie tenue (facultatif). */
  const [wonTrigger, setWonTrigger] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confetti, fire] = useConfetti(70);

  const active = stage.kind === "active";
  const session = useBreathSession({ pattern });
  const { start, stop, getElapsedMs, view, rootRef } = session;
  useWakeLock(active);

  useEffect(() => {
    start();
  }, [start]);

  const now = useSecondClock(active);
  const elapsedSec = now > 0 ? Math.max(0, (now - startedAt) / 1000) : 0;
  const remainingSec = Math.max(0, Math.ceil((CRAVING_MS - elapsedSec * 1000) / 1000));
  const passed = elapsedSec * 1000 >= CRAVING_MS;
  const progress = Math.min(1, (elapsedSec * 1000) / CRAVING_MS);

  const look = today?.look;
  const orbLook = look
    ? { form: look.form.creatureId, hat: look.hat, face: look.face, neck: look.neck, held: look.held }
    : undefined;

  const label = phaseText(view);

  /** Séance de respiration vécue pendant l'envie : comptée comme cohérence cardiaque si elle a duré. */
  const logBreath = (): boolean => {
    const sec = Math.round(getElapsedMs() / 1000);
    if (sec >= 30) {
      try {
        useApp.getState().logBreathing({ durationSec: sec, pattern, cravingId });
        return true;
      } catch {
        /* la respiration n'est pas essentielle : on ne bloque pas l'issue de l'envie */
      }
    }
    return false;
  };

  /** Ce qui a occupé l'envie (idées touchées + respiration guidée), pour savoir plus tard ce qui aide. */
  const activitiesOf = (breathed: boolean): string[] => [...done, ...(breathed ? ["breath"] : [])];

  const finishHeld = () => {
    if (saving) return;
    setSaving(true);
    try {
      const breathed = logBreath();
      const res = useApp.getState().finishCraving("resisted", undefined, { activities: activitiesOf(breathed) });
      const st = useApp.getState();
      const cr = st.journal.cravings.find((c) => c.id === res.cravingId);
      const todayCount = cr ? st.journal.cravings.filter((c) => c.dayKey === cr.dayKey && c.outcome === "resisted").length : 1;
      stop();
      fire();
      haptics.success();
      playSound("success");
      setStage({ kind: "won", cravingId: res.cravingId, durationSec: res.durationSec, todayCount });
    } catch (e) {
      toast(messageOf(e));
    } finally {
      setSaving(false);
    }
  };

  const finishSmoked = () => {
    if (saving) return;
    setSaving(true);
    try {
      const breathed = logBreath();
      const res = useApp.getState().finishCraving("smoked", trigger ?? undefined, { context: smokeContext, portion: smokePortion, activities: activitiesOf(breathed) });
      stop();
      setSmokeSheet(false);
      setStage({ kind: "smoked", durationSec: res.durationSec });
    } catch (e) {
      toast(messageOf(e));
    } finally {
      setSaving(false);
    }
  };

  const askLeave = () => {
    if (elapsedSec < 15) {
      useApp.getState().cancelCraving();
      onLeave();
      return;
    }
    setLeaveAsk(true);
  };

  const quitWithoutNoting = () => {
    useApp.getState().cancelCraving();
    setLeaveAsk(false);
    onLeave();
  };

  const toggleDistraction = (id: string) =>
    setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));

  return (
    <>
      {confetti}
      <AnimatePresence mode="wait" initial={false}>
        {stage.kind === "active" ? (
          <motion.div
            key="active"
            className="flex flex-1 flex-col gap-2.5"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
            transition={springSoft}
          >
            <header className="flex items-center justify-between gap-3">
              <BackButton onClick={askLeave} label="Quitter l'envie" />
              <h1 className="sr-only">Envie en cours</h1>
              <p className="sr-only" role="status">
                Respiration guidée lancée. Inspire quand le cercle grandit, retiens quand il reste plein, expire quand il rétrécit.
              </p>
              <Pill tone="glass" icon={<Wind />}>
                Cohérence {patternLabel(pattern)}
              </Pill>
            </header>

            <SpeechBubble key={phraseAt(elapsedSec)} tail="none" live className="mx-auto max-w-[22rem] !px-4 !py-2 !text-[0.9rem]">
              {resumed && elapsedSec < 5 ? "Tu es de retour, on reprend ensemble." : phraseAt(elapsedSec)}
            </SpeechBubble>

            <div>
              <Orb
                rootRef={rootRef}
                look={orbLook}
                reduced={reduced}
                sizeClass="w-[min(62vw,27dvh,236px)]"
                label="Cercle de respiration : il gonfle quand tu inspires, reste plein quand tu retiens, rétrécit quand tu expires"
              />
              <p aria-hidden="true" className="mt-1 text-center font-display text-3xl font-bold text-onsky">
                {label}
              </p>
            </div>

            <Card tone="glass" padding="sm" className="py-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-display text-base font-semibold">
                  <Timer size={18} aria-hidden="true" />
                  {passed ? "Cinq minutes déjà, bravo !" : "Cette envie va passer"}
                </span>
                <span className="font-display text-xl font-bold tabular-nums" aria-hidden="true">
                  {passed ? "5:00+" : formatClock(remainingSec)}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Temps depuis le début de l'envie"
                aria-valuemin={0}
                aria-valuemax={5}
                aria-valuenow={Math.min(5, Math.floor(elapsedSec / 60))}
                aria-valuetext={passed ? "Plus de cinq minutes se sont écoulées" : `Environ ${Math.ceil(remainingSec / 60)} minute${remainingSec > 60 ? "s" : ""} restantes`}
                className="mt-2 h-2.5 overflow-hidden rounded-full bg-mist"
              >
                <div className="h-full rounded-full bg-lav transition-[width] duration-1000 ease-linear" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
            </Card>

            <Card tone="glass" padding="sm" className="flex items-center gap-3 py-2.5">
              <Heart size={22} className="shrink-0 text-lav-text" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-lav-text">Ma raison</p>
                <p className="font-display text-base font-semibold leading-snug">
                  {reason.trim() ? `« ${reason.trim()} »` : "Pense à ce qui compte vraiment pour toi."}
                </p>
              </div>
            </Card>

            <section aria-label="Idées pour t'occuper">
              <ul className="grid grid-cols-3 gap-2">
                {DISTRACTIONS.map(({ id, label: text, Icon }) => {
                  const on = done.includes(id);
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          haptics.select();
                          toggleDistraction(id);
                        }}
                        className={`tap-none flex min-h-[72px] w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1.5 py-2 text-center font-body text-[0.8rem] font-extrabold leading-tight text-ink transition-all duration-200 ease-spring active:scale-95 ${
                          on ? "border-mint-d bg-mint-soft" : "border-white/50 bg-surface/80"
                        }`}
                      >
                        {on ? <Check size={20} className="text-mint-text" strokeWidth={3} aria-hidden="true" /> : <Icon size={20} className="text-lav-text" aria-hidden="true" />}
                        {text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="mt-auto flex flex-col gap-1 pt-2">
              <Button3D variant="sun" size="lg" block haptic="success" icon={<Check size={22} />} loading={saving} onClick={finishHeld}>
                J'ai tenu
              </Button3D>
              <Button3D variant="ghost" block onClick={() => setSmokeSheet(true)}>
                J'ai fumé quand même
              </Button3D>
            </div>
          </motion.div>
        ) : null}

        {stage.kind === "won" ? (
          <motion.div
            key="won"
            className="flex flex-1 flex-col items-center justify-center gap-4 text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={springBouncy}
          >
            <div className="w-[min(58vw,230px)]">
              <Souffle
                mood="cheer"
                form={look?.form.creatureId}
                hat={look?.hat}
                face={look?.face}
                neck={look?.neck}
                held={look?.held}
                bounceKey="won"
                label="Souffle fait la fête"
              />
            </div>
            <h1 className="font-display text-4xl font-bold text-onsky">Tu as tenu !</h1>
            <p className="max-w-xs text-lg font-bold text-onsky">
              {stage.durationSec >= 60 ? `Tu as traversé cette envie en ${spokenDuration(stage.durationSec)}.` : "Tu as choisi de la laisser passer, bravo."} Souffle est super fier de toi.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Pill tone="glass" icon={<Timer />}>
                {spokenDuration(stage.durationSec)}
              </Pill>
              <Pill tone="glass" icon={<Check />}>
                {stage.todayCount === 1 ? "1re envie tenue aujourd'hui" : `${stage.todayCount}e envie tenue aujourd'hui`}
              </Pill>
            </div>
            <div className="w-full max-w-sm rounded-card bg-surface/85 p-3 text-left text-ink">
              <p className="mb-2 text-sm font-extrabold">Qu'est-ce qui a déclenché cette envie ? (facultatif)</p>
              <ul className="flex flex-wrap justify-center gap-2">
                {TRIGGERS.map((t) => (
                  <li key={t.id}>
                    <Chip
                      selected={wonTrigger === t.id}
                      onClick={() => {
                        const next = wonTrigger === t.id ? null : t.id;
                        try {
                          useApp.getState().setCravingTrigger(stage.cravingId, next);
                          setWonTrigger(next);
                        } catch (e) {
                          toast(messageOf(e));
                        }
                      }}
                    >
                      {t.label}
                    </Chip>
                  </li>
                ))}
              </ul>
              <div className="mt-1">
                <DetailsBlock
                  context={wonContext}
                  showAutomatic={false}
                  onChange={(patch: ContextPatch) => {
                    try {
                      useApp.getState().setCravingContext(stage.cravingId, patch);
                      setWonContext((c) => mergeContext(c, patch) ?? {});
                    } catch (e) {
                      toast(messageOf(e));
                    }
                  }}
                />
              </div>
            </div>
            <div className="mt-2 flex w-full max-w-sm flex-col gap-1">
              <Button3D size="lg" block icon={<Home size={22} />} onClick={onHome}>
                Retour à l'accueil
              </Button3D>
            </div>
          </motion.div>
        ) : null}

        {stage.kind === "smoked" ? (
          <motion.div
            key="smoked"
            className="flex flex-1 flex-col items-center justify-center gap-4 text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={springSoft}
          >
            <div className="w-[min(52vw,200px)]">
              <Souffle
                mood="comfort"
                form={look?.form.creatureId}
                hat={look?.hat}
                face={look?.face}
                neck={look?.neck}
                held={look?.held}
                label="Souffle te réconforte"
              />
            </div>
            <h1 className="font-display text-3xl font-bold text-onsky">C'est noté. Rien n'est perdu.</h1>
            <p className="max-w-xs text-lg font-bold text-onsky">
              {stage.durationSec >= 60
                ? `Tu as attendu ${spokenDuration(stage.durationSec)} avant : c'est du temps gagné, et ça compte.`
                : "Tu as essayé, et ça compte."}{" "}
              Rien de ce que tu as gagné ne t'est retiré. On repart d'ici, doucement.
            </p>
            <div className="mt-4 flex w-full max-w-sm flex-col gap-1">
              <Button3D size="lg" block icon={<Home size={22} />} onClick={onHome}>
                Retour à l'accueil
              </Button3D>
              <Button3D variant="ghost" block icon={<Wind size={20} />} onClick={onBreathe}>
                Respirer encore un peu
              </Button3D>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Sheet open={smokeSheet} onClose={() => setSmokeSheet(false)} title="C'est noté, sans reproche">
        <div className="flex items-center gap-3">
          <div className="w-20 shrink-0">
            <Souffle mood="comfort" form={look?.form.creatureId} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} animated={false} label={false} />
          </div>
          <p className="text-base text-ink-2">Une cigarette ne défait pas ce que tu as déjà fait. On la note et on avance.</p>
        </div>
        <p className="mb-2 mt-4 font-display text-base font-semibold">Qu'est-ce qui a déclenché l'envie ? (facultatif)</p>
        <ul className="flex flex-wrap gap-2">
          {TRIGGERS.map((t) => (
            <li key={t.id}>
              <Chip selected={trigger === t.id} onClick={() => setTrigger((cur) => (cur === t.id ? null : t.id))}>
                {t.label}
              </Chip>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-3">
          <PortionPicker value={smokePortion} onChange={setSmokePortion} label="Seulement une moitié ?" />
          <DetailsBlock context={smokeContext} onChange={(patch) => setSmokeContext((c) => mergeContext(c, patch) ?? {})} />
        </div>
        <div className="mt-5 flex flex-col gap-1">
          <Button3D variant="lavender" size="lg" block loading={saving} haptic="soft" onClick={finishSmoked}>
            Noter la cigarette
          </Button3D>
          <Button3D variant="ghost" block onClick={() => setSmokeSheet(false)}>
            Retourner à ma respiration
          </Button3D>
        </div>
      </Sheet>

      <Dialog
        open={leaveAsk}
        onClose={() => setLeaveAsk(false)}
        title="Quitter l'envie ?"
        description="Si tu pars maintenant, cette envie ne sera pas notée. Tu peux aussi rester encore un peu : Souffle respire avec toi."
        actions={
          <>
            <Button3D variant="lavender" block onClick={() => setLeaveAsk(false)}>
              Rester avec Souffle
            </Button3D>
            <Button3D variant="ghost" block onClick={quitWithoutNoting}>
              Quitter sans noter
            </Button3D>
          </>
        }
      />
    </>
  );
}
