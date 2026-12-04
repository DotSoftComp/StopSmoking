"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { BookHeart, ChartColumn, ChevronRight, DoorOpen, Footprints, HeartPulse, LifeBuoy, Route } from "lucide-react";
import { Souffle } from "@/art";
import type { Feeling, OutingSuggestion } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Card, Screen, Skeleton, SpeechBubble, haptics, springSoft, toast } from "@/ui";
import { useCheckin, useLadder, useOngoingOuting, useOutingPlan, useWellbeing } from "./hooks";
import { useSouffleLook } from "./look";
import { BlockTitle, Disclaimer, FaceScale } from "./parts";
import { PickSheet } from "./PickSheet";
import { ProgressRing } from "./ProgressRing";
import { SosSheet, type SosTab } from "./SosSheet";
import { SuggestionCard } from "./SuggestionCards";

const MOOD_LINE: Record<Feeling, string> = {
  1: "Merci de me le dire. Aujourd'hui, on reste tout près de chez toi, sans rien à prouver.",
  2: "D'accord, une journée plus lourde. On y va tout doux.",
  3: "Un jour moyen : on reste simple.",
  4: "Chouette. Les propositions suivent ton élan, à ton rythme.",
  5: "Ça fait plaisir. Garde ton rythme, tu n'as rien à forcer.",
};

/** /outings : check-in du matin, sortie du jour, progression et accès au reste du module. */
export function OutingsHub() {
  const router = useRouter();
  const profile = useApp((s) => s.profile);
  const w = useWellbeing();
  const plan = useOutingPlan();
  const checkin = useCheckin();
  const { level, progress } = useLadder();
  const ongoing = useOngoingOuting();
  const look = useSouffleLook();
  const [sos, setSos] = useState<{ open: boolean; tab: SosTab }>({ open: false, tab: "breath" });
  const [pick, setPick] = useState(false);

  if (!profile || !plan) {
    return (
      <Screen title="Mes sorties">
        <Skeleton shape="block" className="h-40" />
      </Screen>
    );
  }

  const intro = w.settings.introSeenAt === undefined;
  const badDay = !!checkin?.badDay;
  const hasOuting = plan.suggestions.some((s) => s.kind !== "home");

  const run = (fn: () => void) => {
    try {
      fn();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Quelque chose n'a pas marché. Réessaie.");
    }
  };

  const go = (s: OutingSuggestion) => {
    if (s.kind === "home") {
      if (s.homeId === "carnet") return;
      setSos({ open: true, tab: s.homeId === "grounding" ? "grounding" : "breath" });
      return;
    }
    run(() => {
      const id = useApp.getState().prepareOuting({ itemId: s.itemId });
      router.push(`/outings/go/${id}`);
    });
  };
  const another = (s: OutingSuggestion) => {
    haptics.select();
    run(() => useApp.getState().anotherIdea(s.kind));
  };

  const notToday = () => {
    run(() => {
      useApp.getState().setCheckin({ badDay: true });
      toast({
        message: "C'est noté : pas aujourd'hui. C'est un vrai choix.",
        tone: "lavender",
        action: { label: "Annuler", onAction: () => useApp.getState().setCheckin({ badDay: false }) },
      });
    });
  };

  return (
    <Screen title="Mes sorties" eyebrow="Bien-être et sorties" className="pb-28" right={<HelpButton />}>
      <div className="flex flex-col gap-4">
        {intro ? (
          <Card tone="lavender" padding="lg" as="section" aria-label="Bienvenue dans Mes sorties" className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-16 shrink-0">
                <Souffle mood="happy" form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} label={false} />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold leading-tight">Bienvenue dans Mes sorties</h2>
                <p className="text-sm font-bold text-ink-2">Un petit coin pour avancer vers l&apos;extérieur à ton rythme, avec Souffle.</p>
              </div>
            </div>
            <ul className="flex flex-col gap-1 text-sm font-bold">
              <li>Tu construis une échelle de situations, du plus doux au plus exigeant.</li>
              <li>Chaque jour, Souffle te propose une idée, jamais une obligation.</li>
              <li>« Pas aujourd&apos;hui » est toujours un choix, sans conséquence.</li>
              <li>Tout reste sur ton téléphone.</li>
            </ul>
            <Disclaimer tone="solid" />
            <div className="flex flex-col gap-1">
              <Button3D variant="lavender" size="lg" block onClick={() => run(() => useApp.getState().markOutingsIntroSeen())}>
                Compris, on y va
              </Button3D>
              <Link href="/outings/help" className="tap-none inline-flex min-h-tap items-center justify-center font-display text-base font-semibold text-lav-text underline underline-offset-4">
                Voir les numéros utiles
              </Link>
            </div>
          </Card>
        ) : null}

        {ongoing ? (
          <Card tone="sun" padding="md" as="section" aria-label="Sortie en cours" className="flex items-center gap-3">
            <DoorOpen size={26} className="shrink-0 text-sun-text" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm font-bold leading-snug">
              Ta sortie « {ongoing.label} » {ongoing.endedAt ? "attend son petit bilan." : "est en cours."}
            </p>
            <Link href={`/outings/go/${ongoing.id}`} className="btn3d btn3d--sm btn3d--sun no-underline">
              {ongoing.endedAt ? "Faire le bilan" : "Reprendre"}
            </Link>
          </Card>
        ) : null}

        {/* check-in du matin */}
        <Card tone="solid" padding="lg" as="section" aria-labelledby="checkin-t">
          <h2 id="checkin-t" className="font-display text-xl font-semibold">
            Comment tu te sens aujourd&apos;hui ?
          </h2>
          <p className="mb-3 text-sm font-bold text-ink-2">Un toucher suffit. Les propositions s&apos;adaptent à toi.</p>
          <FaceScale
            label="Comment tu te sens aujourd'hui, de 1 à 5"
            value={checkin?.feeling ?? null}
            allowClear
            onChange={(f) => run(() => useApp.getState().setCheckin({ feeling: f }))}
          />
          {checkin?.feeling ? <p className="mt-1 text-center text-sm font-bold text-lav-text">{MOOD_LINE[checkin.feeling]}</p> : null}
        </Card>

        {/* sortie du jour */}
        <section aria-labelledby="today-t" className="flex flex-col gap-3">
          <BlockTitle id="today-t" icon={<Route />}>
            Ma sortie du jour
          </BlockTitle>
          {plan.message ? (
            <div className="flex items-end gap-3">
              <div className="w-14 shrink-0">
                <Souffle mood={badDay || plan.ambition === 0 ? "comfort" : "calm"} form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} animated={false} label={false} />
              </div>
              <SpeechBubble tail="left" tone="lavender" pop={false} className="flex-1 !text-left !text-sm" live>
                {plan.message}
              </SpeechBubble>
            </div>
          ) : null}

          {badDay ? (
            <Card tone="lavender" padding="md" className="flex flex-col gap-2">
              <p className="text-base font-bold">Voici de quoi prendre soin de toi à la maison. Aucune sortie n&apos;est attendue aujourd&apos;hui.</p>
              <Button3D variant="ghost" size="sm" onClick={() => run(() => useApp.getState().setCheckin({ badDay: false }))}>
                Finalement, voir les propositions
              </Button3D>
            </Card>
          ) : null}

          {w.ladder.length === 0 && !badDay ? (
            <Card tone="solid" padding="md" className="flex flex-col items-center gap-2 text-center">
              <p className="text-base font-bold">Pour que Souffle te propose une sortie, choisis quelques situations dans ton échelle.</p>
              <Link href="/outings/ladder" className="btn3d btn3d--lavender no-underline">
                Construire mon échelle
              </Link>
            </Card>
          ) : null}

          <ul className="flex list-none flex-col gap-3 p-0">
            {plan.suggestions.map((s, i) => (
              <SuggestionCard key={s.id} s={s} index={i} onGo={go} onAnother={another} />
            ))}
          </ul>

          <div className="flex flex-col gap-1">
            {hasOuting && !badDay ? (
              <Button3D variant="ghost" block onClick={notToday}>
                Pas aujourd&apos;hui
              </Button3D>
            ) : null}
            {w.ladder.length > 0 ? (
              <Button3D variant="ghost" block icon={<Footprints size={20} aria-hidden="true" />} onClick={() => setPick(true)}>
                Je choisis moi-même
              </Button3D>
            ) : null}
          </div>
        </section>

        {/* progression */}
        <Card tone="solid" padding="lg" as="section" aria-labelledby="prog-t" className="flex items-center gap-4">
          <ProgressRing acquired={progress.acquired} total={progress.total} />
          <div className="min-w-0 flex-1">
            <h2 id="prog-t" className="font-display text-xl font-semibold leading-tight">
              Mon échelle
            </h2>
            {progress.total > 0 ? (
              <>
                <p className="text-base font-bold text-ink-2">
                  {progress.acquired} situation{progress.acquired > 1 ? "s" : ""} apprivoisée{progress.acquired > 1 ? "s" : ""} sur {progress.total}.
                </p>
                <p className="text-sm font-bold text-ink-2">
                  {level === null ? "Ton niveau confortable apparaîtra après tes premières sorties." : `Niveau confortable en ce moment : ${level} sur 10.`}
                </p>
              </>
            ) : (
              <p className="text-base font-bold text-ink-2">Elle est vide pour l&apos;instant. Quelques situations suffisent pour commencer.</p>
            )}
            <Link href="/outings/ladder" className="tap-none mt-1 inline-flex min-h-tap items-center gap-1 font-display text-base font-semibold text-lav-text underline-offset-4 hover:underline">
              {progress.total > 0 ? "Voir mon échelle" : "Construire mon échelle"} <ChevronRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </Card>

        {/* accès */}
        <nav aria-label="Le reste du module" className="flex flex-col gap-2">
          <NavRow href="/outings/episode" icon={<HeartPulse />} title="Un moment difficile ?" text="Le noter en 20 secondes, respirer avec Souffle." />
          <NavRow href="/outings/carnet" icon={<BookHeart />} title="Mon carnet" text="Écrire librement. Rien ne quitte ton téléphone." />
          <NavRow href="/outings/stats" icon={<ChartColumn />} title="Mes statistiques" text="Des repères doux, jamais des notes." />
          <NavRow href="/outings/help" icon={<LifeBuoy />} title="Besoin d'aide ?" text="Numéros utiles et ressources." />
        </nav>

        <Disclaimer />
      </div>

      <SosSheet open={sos.open} onClose={() => setSos((s) => ({ ...s, open: false }))} tab={sos.tab} onTab={(tab) => setSos({ open: true, tab })} />
      <PickSheet open={pick} onClose={() => setPick(false)} />
    </Screen>
  );
}

function HelpButton() {
  return (
    <Link
      href="/outings/help"
      aria-label="Aide et numéros utiles"
      className="tap-none inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface text-lav-text shadow-card transition-transform active:scale-90"
    >
      <LifeBuoy size={24} aria-hidden="true" />
    </Link>
  );
}

function NavRow({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={springSoft}>
      <Link href={href} className="tap-none block rounded-card no-underline focus-visible:outline-focus">
        <Card tone="solid" padding="md" interactive className="flex items-center gap-3">
          <span aria-hidden="true" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lav-soft text-lav-text [&>svg]:h-5 [&>svg]:w-5">
            {icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-semibold leading-tight">{title}</span>
            <span className="block text-sm font-bold text-ink-2">{text}</span>
          </span>
          <ChevronRight size={22} className="shrink-0 text-ink-2" aria-hidden="true" />
        </Card>
      </Link>
    </motion.div>
  );
}
