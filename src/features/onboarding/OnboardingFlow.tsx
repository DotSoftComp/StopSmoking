"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Souffle } from "@/art";
import type { Mood } from "@/art";
import { randomId } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Sheet, SpeechBubble, haptics, springSnappy, toast, useConfetti, useInstall } from "@/ui";
import { DELAYS, cutoffValid, makeDraft, parseNumber, previewOffers, toInput } from "./draft";
import type { Draft, StepId } from "./draft";
import { CostStep, CountStep, DelayStep, EggStep, FinalStep, GoalStep, InstallStep, NameStep, ReasonStep, RhythmStep, WelcomeStep } from "./steps";

const STORE_KEY = "nuageou:onboarding-draft";

interface Saved {
  step: StepId;
  draft: Draft;
}

function load(): Saved | null {
  try {
    const raw = window.sessionStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}
function save(s: Saved | null): void {
  try {
    if (s) window.sessionStorage.setItem(STORE_KEY, JSON.stringify(s));
    else window.sessionStorage.removeItem(STORE_KEY);
  } catch {
    /* ignoré */
  }
}

const MOODS: Record<StepId, Mood> = {
  welcome: "cheer",
  install: "happy",
  name: "happy",
  reason: "calm",
  count: "happy",
  cost: "happy",
  delay: "calm",
  goal: "cheer",
  rhythm: "calm",
  egg: "cheer",
  final: "cheer",
};

/** Ce que Souffle dit à chaque étape (le titre de l'écran, lu par les lecteurs d'écran). */
function lineFor(step: StepId, d: Draft, platformIos: boolean): string {
  const n = d.name.trim();
  switch (step) {
    case "welcome":
      return "Coucou ! Moi, c'est Souffle. Je vais t'accompagner à ton rythme, sans jamais te juger.";
    case "install":
      return platformIos ? "Avant de commencer : installe-moi sur ton écran d'accueil, c'est important sur iPhone." : "Avant de commencer : installe-moi sur ton écran d'accueil.";
    case "name":
      return n ? `Enchanté, ${n} !` : "Comment je peux t'appeler ?";
    case "reason":
      return "Pourquoi veux-tu arrêter ? Je te le rappellerai dans les moments où l'envie est forte.";
    case "count":
      return "Combien de cigarettes fumes-tu, un jour normal ?";
    case "cost":
      return "Et un paquet, ça coûte combien ? On comptera ce que tu économises.";
    case "delay": {
      const found = DELAYS.find((x) => x.id === d.firstDelay);
      return found ? found.note : "Combien de temps après le réveil allumes-tu la première ? Facultatif.";
    }
    case "goal":
      return "Quel est ton plan ? Réduire doucement, ou arrêter un jour précis ?";
    case "rhythm":
      return "À quoi ressemble ta journée ? Ça m'aide à placer les repères au bon moment.";
    case "egg":
      return "Dernière étape : choisis un œuf à couver. Ce qui en sortira, c'est une surprise !";
    case "final":
      return n ? `C'est parti, ${n} ! Voici ton premier jour.` : "C'est parti ! Voici ton premier jour.";
  }
}

/** Fenêtre d'import d'une sauvegarde (lien « J'ai déjà une sauvegarde »). */
function ImportSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const pick = async (file: File) => {
    setBusy(true);
    setErrors([]);
    const report = await useApp.getState().importBackup(file, "replace");
    setBusy(false);
    if (report.ok) {
      haptics.success();
      onDone();
    } else {
      setErrors(report.errors.length ? report.errors : ["Ce fichier n'a pas pu être lu."]);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Retrouver ma sauvegarde">
      <p className="text-base text-ink-2">Choisis le fichier .json que tu as exporté depuis Nuageou. Tes cigarettes, ton plan et ta collection reviennent tels quels.</p>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Fichier de sauvegarde"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void pick(f);
        }}
      />
      <Button3D block className="mt-4" loading={busy} icon={<FileUp size={20} aria-hidden />} onClick={() => input.current?.click()}>
        Choisir mon fichier
      </Button3D>
      {errors.length ? (
        <div role="alert" className="mt-3 rounded-2xl bg-lav-soft px-3 py-2 text-sm font-bold text-lav-text">
          {errors.slice(0, 3).map((e) => (
            <p key={e}>{e}</p>
          ))}
          <p className="mt-1">Rien n&apos;a été modifié. Tu peux réessayer ou continuer l&apos;inscription.</p>
        </div>
      ) : null}
      <Button3D variant="ghost" block className="mt-3" onClick={onClose}>
        Non, je commence de zéro
      </Button3D>
    </Sheet>
  );
}

const variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 48 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -48 }),
};

/** Onboarding conversationnel : Souffle pose les questions, on répond, l'inscription se termine par le choix de l'œuf. */
export function OnboardingFlow() {
  const router = useRouter();
  const { standalone, platform, canPrompt, promptInstall } = useInstall();
  const profile = useApp((s) => s.profile);
  const migration = useApp((s) => s.migration);
  const storageMode = useApp((s) => s.storageMode);
  const storageWarning = useApp((s) => s.storageWarning);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [stepId, setStepId] = useState<StepId>("welcome");
  const [dir, setDir] = useState(1);
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confetti, fire] = useConfetti(90);
  const finishing = useRef(false);

  // Restaure les réponses d'une session interrompue (rechargement), sinon démarre une nouvelle inscription.
  useEffect(() => {
    const saved = load();
    if (saved && saved.draft?.installSalt) {
      setDraft(saved.draft);
      setStepId(saved.step);
    } else {
      setDraft(makeDraft(randomId("s")));
    }
  }, []);

  useEffect(() => {
    if (draft) save({ step: stepId, draft });
  }, [draft, stepId]);

  // Déjà inscrite (ou sauvegarde importée, ou migration de l'ancienne version) : direction l'accueil.
  useEffect(() => {
    if (profile && !finishing.current) router.replace("/");
  }, [profile, router]);

  useEffect(() => {
    if (migration?.status === "migrated" && migration.smokes > 0) toast({ message: "On a repris tes données", tone: "success" });
  }, [migration]);

  const showInstall = !standalone;
  const steps = useMemo<StepId[]>(
    () => ["welcome", ...(showInstall ? (["install"] as const) : []), "name", "reason", "count", "cost", "delay", "goal", "rhythm", "egg", "final"],
    [showInstall],
  );
  const index = Math.max(0, steps.indexOf(stepId));
  const offers = useMemo(() => (draft ? previewOffers(draft.installSalt) : []), [draft?.installSalt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Si l'étape d'installation disparaît (l'app vient d'être installée), on ne reste pas sur une étape absente.
  useEffect(() => {
    if (!steps.includes(stepId)) setStepId("name");
  }, [steps, stepId]);

  const set = useCallback((patch: Partial<Draft>) => setDraft((prev) => (prev ? { ...prev, ...patch } : prev)), []);

  const go = useCallback(
    (to: StepId, direction: number) => {
      setDir(direction);
      setError(null);
      setStepId(to);
      document.getElementById("contenu")?.scrollTo({ top: 0 });
    },
    [],
  );

  const next = useCallback(() => go(steps[Math.min(steps.length - 1, index + 1)], 1), [go, steps, index]);
  const back = useCallback(() => {
    if (index > 0) go(steps[index - 1], -1);
  }, [go, steps, index]);

  const finish = async () => {
    if (!draft || busy) return;
    setBusy(true);
    setError(null);
    finishing.current = true;
    try {
      const api = useApp.getState();
      api.completeOnboarding(toInput(draft));
      // Demande au navigateur de ne pas purger les données (sans attendre : un refus ne bloque rien).
      void api.requestPersistence();
      // L'œuf : même proposition que l'aperçu (graine identique) ; sinon on retombe sur « Souffle choisit ».
      try {
        const real = useApp.getState().collection?.eggOffers ?? [];
        const wanted = offers.find((o) => o.id === draft.eggChoice);
        const match = draft.eggChoice === "auto" || !wanted ? undefined : (real.find((o) => o.id === wanted.id) ?? real.find((o) => o.type && o.type === wanted.type));
        if (real.length > 0) useApp.getState().chooseEgg(match?.id ?? "auto");
      } catch {
        /* l'œuf pourra se choisir depuis le Nuagédex */
      }
      // Le Souffle de départ et le reste des bonus d'accueil sont déjà fêtés par cet écran.
      // L'œuf de départ, lui, garde sa célébration : c'est le premier moment fort de l'accueil.
      for (const c of useApp.getState().pendingCelebrations) if (c.kind !== "egg_ready") useApp.getState().ackCelebration(c.id);
      save(null);
      fire();
      haptics.success();
      window.setTimeout(() => router.replace("/"), 1700);
    } catch (e) {
      finishing.current = false;
      setBusy(false);
      setError(e instanceof StoreError ? e.message : "Quelque chose n'a pas marché. Réessaie dans un instant.");
    }
  };

  if (!draft) return null;

  // ── validation douce ──
  let valid = true;
  let hint: string | null = null;
  if (stepId === "cost") {
    const price = parseNumber(draft.packPrice);
    const size = parseNumber(draft.packSize);
    if ((price !== null && price < 0) || (size !== null && size < 1 && draft.packSize !== "")) valid = false;
  }
  if (stepId === "rhythm" && !cutoffValid(draft.cutoff)) {
    valid = false;
    hint = "Choisis une fin de journée entre minuit et midi.";
  }
  if (stepId === "goal" && draft.goalMode === "stop") {
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(draft.stopDay);
    if (!ok) {
      valid = false;
      hint = "Choisis le jour de l'arrêt.";
    }
  }

  // ── bouton principal ──
  let cta = "Continuer";
  let onCta: () => void = next;
  let variant: "mint" | "sun" = "mint";
  if (stepId === "welcome") cta = "C'est parti";
  if (stepId === "install") {
    if (canPrompt) {
      cta = "Installer Nuageou";
      onCta = () => {
        void promptInstall().then((r) => r === "accepted" && toast({ message: "Installé ! Ouvre Nuageou depuis ton écran d'accueil.", tone: "success" }));
      };
    } else cta = "Continuer sans installer";
  }
  if (stepId === "name" && draft.name.trim() === "") cta = "Passer";
  if (stepId === "reason" && draft.reason.trim() === "") cta = "Je la dirai plus tard";
  if (stepId === "delay" && !draft.firstDelay) cta = "Passer";
  if (stepId === "egg") {
    if (draft.eggChoice) cta = draft.eggChoice === "auto" ? "Souffle choisit pour moi" : "Je prends celui-ci";
    else {
      cta = "Laisser Souffle choisir";
      onCta = () => {
        set({ eggChoice: "auto" });
        next();
      };
    }
  }
  if (stepId === "final") {
    cta = busy ? "On y est…" : "Commencer mon premier jour";
    variant = "sun";
    onCta = () => void finish();
  }

  const line = lineFor(stepId, draft, platform === "ios");
  const big = stepId === "welcome" || stepId === "final";
  const progress = steps.length > 1 ? index / (steps.length - 1) : 0;

  let body: React.ReactNode = null;
  switch (stepId) {
    case "welcome":
      body = <WelcomeStep />;
      break;
    case "install":
      body = <InstallStep onImport={() => setImporting(true)} />;
      break;
    case "name":
      body = <NameStep d={draft} set={set} />;
      break;
    case "reason":
      body = <ReasonStep d={draft} set={set} />;
      break;
    case "count":
      body = <CountStep d={draft} set={set} />;
      break;
    case "cost":
      body = <CostStep d={draft} set={set} />;
      break;
    case "delay":
      body = <DelayStep d={draft} set={set} />;
      break;
    case "goal":
      body = <GoalStep d={draft} set={set} />;
      break;
    case "rhythm":
      body = <RhythmStep d={draft} set={set} />;
      break;
    case "egg":
      body = <EggStep d={draft} set={set} offers={offers} />;
      break;
    case "final":
      body = <FinalStep d={draft} offers={offers} />;
      break;
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) onCta();
      }}
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pt-[max(12px,env(safe-area-inset-top))]"
    >
      {confetti}

      {/* Barre du haut : retour + progression */}
      <div className="flex min-h-[44px] items-center gap-3">
        <button
          type="button"
          onClick={back}
          disabled={index === 0 || busy}
          aria-label="Revenir à l'étape précédente"
          className="tap-none -ml-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-onsky transition-opacity hover:bg-surface/40 disabled:pointer-events-none disabled:opacity-0"
        >
          <ArrowLeft size={26} strokeWidth={2.6} aria-hidden />
        </button>
        <div
          role="progressbar"
          aria-label="Avancement de l'inscription"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={index + 1}
          aria-valuetext={`Étape ${index + 1} sur ${steps.length}`}
          className="h-3.5 flex-1 overflow-hidden rounded-full bg-surface/60 shadow-[inset_0_2px_0_rgb(var(--ink)/0.12)]"
        >
          <motion.div
            className="h-full rounded-full bg-mint shadow-[inset_0_-3px_0_rgb(var(--mint-d)),inset_0_3px_0_rgb(255_255_255/0.35)]"
            animate={{ width: `${Math.max(6, progress * 100)}%` }}
            transition={springSnappy}
          />
        </div>
        <span aria-hidden="true" className="w-9 text-right font-display text-sm font-semibold text-onsky-2">
          {index + 1}/{steps.length}
        </span>
      </div>

      {storageMode === "memory" ? (
        <p role="alert" className="mt-2 rounded-2xl bg-sun-soft px-3 py-2 text-sm font-bold leading-snug text-sun-text">
          {storageWarning ?? "Ton navigateur ne permet pas d'enregistrer ici : ce que tu notes serait perdu à la fermeture."} Ouvre Nuageou dans une fenêtre normale (pas privée), ou installe-le sur ton écran d'accueil.
        </p>
      ) : null}

      <div className="flex-1 pb-4 pt-3">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={stepId}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={springSnappy}
          >
            {big ? (
              <div className="flex flex-col items-center gap-2 pt-2 text-center">
                <SpeechBubble live tail="bottom" className="max-w-[20rem]" key={line}>
                  <h1 className="font-display text-lg font-semibold leading-snug">{line}</h1>
                </SpeechBubble>
                <motion.div
                  initial={{ scale: 0.6, y: 20, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 180, damping: 13, delay: 0.1 }}
                  className="mt-1"
                >
                  <Souffle mood={MOODS[stepId]} size={stepId === "welcome" ? "clamp(130px, 24dvh, 190px)" : "clamp(110px, 17dvh, 130px)"} label="Souffle" />
                </motion.div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <motion.div
                  className="shrink-0"
                  initial={{ scale: 0.7, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 12 }}
                >
                  <Souffle mood={MOODS[stepId]} size={88} label={false} bounceKey={stepId} />
                </motion.div>
                <SpeechBubble live tail="left" className="flex-1 !text-left" key={line}>
                  <h1 className="font-display text-base font-semibold leading-snug">{line}</h1>
                </SpeechBubble>
              </div>
            )}
            <div className="mt-4">{body}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bouton principal, toujours en bas */}
      <div className="sticky bottom-0 isolate -mx-4 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 backdrop-blur-md [-webkit-mask-image:linear-gradient(to_top,#000_55%,transparent)] [mask-image:linear-gradient(to_top,#000_55%,transparent)]"
        />
        {error ? (
          <p role="alert" className="mb-2 rounded-2xl bg-lav-soft px-3 py-2 text-center text-sm font-bold text-lav-text">
            {error}
          </p>
        ) : hint ? (
          <p role="status" className="mb-2 text-center text-sm font-bold text-lav-text">
            {hint}
          </p>
        ) : null}
        {stepId === "install" && canPrompt ? (
          <Button3D variant="ghost" block className="mb-2" onClick={next}>
            Continuer sans installer
          </Button3D>
        ) : null}
        <Button3D type="submit" size="lg" block variant={variant} disabled={!valid} loading={busy} haptic={stepId === "final" ? false : "tap"}>
          {cta}
        </Button3D>
      </div>

      <ImportSheet
        open={importing}
        onClose={() => setImporting(false)}
        onDone={() => {
          setImporting(false);
          toast({ message: "Sauvegarde retrouvée. Bon retour !", tone: "success" });
          router.replace("/");
        }}
      />
    </form>
  );
}
