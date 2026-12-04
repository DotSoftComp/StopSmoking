"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { HeartHandshake, Phone, Wind } from "lucide-react";
import { useRouter } from "next/navigation";
import { Souffle } from "@/art";
import { StoreError, getNow, useApp, useToday } from "@/store";
import { Button3D, Sky, SpeechBubble, springSoft, toast } from "@/ui";
import { BackButton } from "./BackButton";
import { BreathSession } from "./BreathSession";
import { CravingFlow } from "./CravingFlow";

type Mode =
  | { kind: "choose" }
  | { kind: "craving"; id: string; startedAt: number; resumed: boolean }
  | { kind: "breath" };

/** Une envie ouverte depuis plus d'une heure et demie est considérée comme oubliée. */
const STALE_MS = 90 * 60_000;

function initialMode(): Mode {
  const a = useApp.getState().activeCraving;
  if (a && getNow() - a.startedAt < STALE_MS) return { kind: "craving", id: a.id, startedAt: a.startedAt, resumed: true };
  return { kind: "choose" };
}

/** /craving : plein écran, ciel de crépuscule. Choix entre « J'ai envie » et « Juste respirer ». */
export function CravingScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);

  // Une envie restée ouverte il y a longtemps ne doit pas bloquer la suivante.
  useEffect(() => {
    const a = useApp.getState().activeCraving;
    if (a && getNow() - a.startedAt >= STALE_MS) useApp.getState().cancelCraving();
  }, []);

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push("/");
  };
  const goHome = () => router.push("/");

  const startCraving = () => {
    try {
      const id = useApp.getState().startCraving();
      setMode({ kind: "craving", id, startedAt: useApp.getState().activeCraving?.startedAt ?? getNow(), resumed: false });
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de démarrer pour l'instant.");
    }
  };

  return (
    <Sky phase="dusk" className="flex min-h-dvh-safe flex-col">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))]">
        {mode.kind === "choose" ? (
          <Choose onBack={goBack} onCraving={startCraving} onBreathe={() => setMode({ kind: "breath" })} />
        ) : null}
        {mode.kind === "craving" ? (
          <CravingFlow
            key={mode.id}
            cravingId={mode.id}
            startedAt={mode.startedAt}
            resumed={mode.resumed}
            onLeave={() => setMode({ kind: "choose" })}
            onHome={goHome}
            onBreathe={() => setMode({ kind: "breath" })}
          />
        ) : null}
        {mode.kind === "breath" ? <BreathSession onBack={() => setMode({ kind: "choose" })} onHome={goHome} /> : null}
      </div>
    </Sky>
  );
}

function Choose({ onBack, onCraving, onBreathe }: { onBack: () => void; onCraving: () => void; onBreathe: () => void }) {
  const today = useToday();
  const look = today?.look;
  return (
    <motion.div className="flex flex-1 flex-col gap-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={springSoft}>
        <header className="flex items-center gap-3">
          <BackButton onClick={onBack} />
          <h1 className="font-display text-2xl font-bold text-onsky">Je suis là</h1>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <SpeechBubble tail="bottom" className="max-w-[20rem]">
            Respire un coup, je reste avec toi. On fait quoi ?
          </SpeechBubble>
          <div className="w-[min(58vw,230px)]">
            <Souffle mood="calm" form={look?.form.creatureId} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} label="Souffle te tient compagnie" />
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-4">
          <Button3D variant="lavender" size="lg" block className="!h-auto !py-3" haptic="soft" onClick={onCraving}>
            <HeartHandshake size={26} aria-hidden="true" className="shrink-0" />
            <span className="flex flex-col items-start text-left">
              <span>J'ai envie de fumer</span>
              <span className="font-body text-sm font-bold">On la regarde passer, ensemble</span>
            </span>
          </Button3D>
          <Button3D variant="ghost" size="lg" block className="!h-auto !py-3" onClick={onBreathe}>
            <Wind size={26} aria-hidden="true" className="shrink-0 text-lav-text" />
            <span className="flex flex-col items-start text-left">
              <span>Juste respirer</span>
              <span className="font-body text-sm font-bold text-ink-2">Cohérence cardiaque, de 3 à 10 minutes</span>
            </span>
          </Button3D>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-sm font-bold text-onsky-2">
            <Phone size={16} aria-hidden="true" />
            Besoin d'en parler ? Tabac Info Service :{" "}
            <a href="tel:3989" className="underline underline-offset-4">
              39 89
            </a>
          </p>
        </div>
    </motion.div>
  );
}
