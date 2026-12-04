"use client";

import { motion } from "motion/react";
import { BookOpen, Cigarette, Flame, Lightbulb, MoonStar, ShieldCheck, Sparkles, Wind } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Souffle } from "@/art";
import { formatDuration } from "@/engine";
import { clockOf, StoreError, useApp, useBackupDue, useToday } from "@/store";
import type { TodayView } from "@/store";
import { Button3D, Card, Counter, cigarettes, Dialog, EggArt, glyph, ProgressDots, Screen, Skeleton, SpeechBubble, cn, haptics, springBouncy, springSoft, toast } from "@/ui";
import { suspendCelebrations } from "@/features/celebrations/gate";
import { AfterSmoke } from "./AfterSmoke";
import type { PostedSmoke } from "./AfterSmoke";
import { EveningReview } from "./EveningReview";
import { Frise } from "./Frise";
import { HomeOutingCard } from "@/features/outings/HomeOutingCard";
import { pickMessage } from "./messages";
import type { MessageContext } from "./messages";

const LAST_KEY = "nuageou:last-message";

function readLast(): string | null {
  try {
    return window.sessionStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}
function writeLast(id: string): void {
  try {
    window.sessionStorage.setItem(LAST_KEY, id);
  } catch {
    /* ignoré */
  }
}

/** La situation du moment, de la plus prioritaire à la plus générale. */
function contextOf(t: TodayView, tz: string | undefined, daysAway: number): MessageContext {
  const { timer, day } = t;
  const minutes = (() => {
    const [h, m] = clockOf(t.now, tz).split(":").map(Number);
    return h * 60 + m;
  })();
  const sinceWake = (t.now - timer.wakeAt) / 60_000;
  if (day.off) return "off";
  if (t.reviewed) return "closed";
  if (t.dayNumber === 1 && t.count === 0) return "first";
  if (daysAway >= 2 && t.count === 0) return "return";
  if (t.egg.phase === "ready" && t.count === 0) return "egg_ready";
  if (t.eveningSoon && t.canReview) return "evening";
  if (day.over) return "over";
  if (t.egg.phase === "ready") return "egg_ready";
  if (t.budget === null) return "preparing";
  if (t.budget === 0) return "zero_budget";
  if (timer.status === "budget_reached") return "budget_reached";
  if (t.count > 0 && t.remaining <= 2) return "near_budget";
  if (timer.status === "open") return "window_open";
  if (timer.status === "early" && timer.nextWindowAt !== null && timer.msUntilOpen <= 15 * 60_000) return "window_soon";
  if (minutes < 300 || minutes >= 23 * 60) return "night";
  if (t.count === 0 && sinceWake >= 0 && sinceWake < 180) return "morning";
  if (t.count === 0) return "quiet";
  if (minutes >= 13 * 60 && minutes < 19 * 60) return "afternoon";
  if (timer.status === "early" || timer.status === "free") return "waiting";
  return "generic";
}

/** La phrase de la fenêtre : un repère, jamais une interdiction. */
function windowLine(t: TodayView): string {
  const { timer } = t;
  if (t.day.off) return "Jour off : rien n'est compté aujourd'hui.";
  if (timer.status === "no_budget") return t.windowText;
  if (timer.status === "free") return `Il te reste ${glyph(timer.remaining)} sur ${t.budget} aujourd'hui, à ton rythme.`;
  if (timer.status === "budget_reached")
    return timer.over ? "Tu es au-dessus du budget aujourd'hui. C'est noté, sans reproche." : "Ton budget du jour est atteint. Tu peux tenir jusqu'à demain.";
  if (timer.status === "open") return "C'est ouvert, tu peux attendre encore un peu.";
  if (timer.nextWindowAt !== null) return `La prochaine fenêtre s'ouvre dans ${formatDuration(timer.msUntilOpen)}.`;
  return "Plus de fenêtre prévue aujourd'hui : la journée touche à sa fin.";
}

function EggChip({ egg }: { egg: TodayView["egg"] }) {
  if (egg.phase === "none" || egg.phase === "resting") return null;
  const ready = egg.phase === "ready";
  const label = ready ? "Prêt à éclore !" : egg.phase === "choose" ? "Choisis ton œuf" : "Ton œuf";
  return (
    <Link
      href="/dex"
      aria-label={ready ? "Ton œuf est prêt à éclore, ouvrir le Nuagédex" : egg.phase === "choose" ? "Choisir un œuf dans le Nuagédex" : "Ton œuf, ouvrir le Nuagédex"}
      className={cn(
        "tap-none inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface/90 py-1 pl-2 pr-3.5 font-display text-sm font-semibold text-ink shadow-card transition-transform duration-200 ease-spring active:scale-95",
        ready && "ring-2 ring-sun",
      )}
    >
      <EggArt size={26} heat={egg.ratio} cracks={ready ? 2 : 0} glow={ready} animated={ready} label={false} />
      <span className="flex flex-col leading-tight">
        <span>{label}</span>
        {egg.phase === "incubating" ? (
          <span aria-hidden="true" className="mt-0.5 h-1.5 w-14 overflow-hidden rounded-full bg-mist">
            <motion.span
              className="block h-full rounded-full bg-sun"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(6, egg.ratio * 100)}%` }}
              transition={springSoft}
            />
          </span>
        ) : null}
      </span>
    </Link>
  );
}

/** Écran d'accueil : Souffle, budget en bulles, frise de la journée, « J'ai envie » et « J'ai fumé ». */
export function HomeScreen() {
  const router = useRouter();
  const today = useToday(20_000);
  const profile = useApp((s) => s.profile);
  const journal = useApp((s) => s.journal);
  const storageWarning = useApp((s) => s.storageWarning);
  const backupDue = useBackupDue();
  const migration = useApp((s) => s.migration);
  const [posted, setPosted] = useState<PostedSmoke | null>(null);
  const [review, setReview] = useState(false);
  const [reopen, setReopen] = useState(false);
  const presses = useRef(0);
  const lastPressAt = useRef(-1000);

  // Pendant que la carte « Annuler » est là, les célébrations attendent : on ne cache jamais l'annulation.
  useEffect(() => (posted ? suspendCelebrations() : undefined), [posted]);

  useEffect(() => {
    router.prefetch("/craving");
    router.prefetch("/journal");
  }, [router]);

  // « On a repris tes données » : une seule fois par session.
  useEffect(() => {
    if (migration?.status !== "migrated" || migration.smokes <= 0) return;
    try {
      if (window.sessionStorage.getItem("nuageou:migration-toast")) return;
      window.sessionStorage.setItem("nuageou:migration-toast", "1");
    } catch {
      /* ignoré */
    }
    toast({ message: "On a repris tes données", tone: "success" });
  }, [migration]);

  // Jours sans rien noter (retour après une absence).
  const lastActivity = useMemo(() => {
    let m = profile?.createdAt ?? 0;
    for (const s of journal.smokes) if (s.ts > m) m = s.ts;
    for (const c of journal.cravings) if (c.startedAt > m) m = c.startedAt;
    for (const b of journal.breathing) if (b.ts > m) m = b.ts;
    for (const r of journal.reviews) if (r.ts > m) m = r.ts;
    return m;
  }, [journal, profile?.createdAt]);
  const daysAway = today ? Math.floor((today.now - lastActivity) / 86_400_000) : 0;

  const ctx: MessageContext | null = today ? contextOf(today, profile?.tz, daysAway) : null;
  const seed = today ? `${today.dayKey}|${Math.floor((today.now - today.timer.wakeAt) / (3 * 3_600_000))}|${today.count}|${today.day.status}` : "";
  const lastId = useRef<string | null>(null);
  const message = useMemo(() => {
    if (!ctx) return null;
    return pickMessage(ctx, profile?.name ?? "", seed, lastId.current ?? readLast());
  }, [ctx, seed, profile?.name]);
  useEffect(() => {
    if (message) {
      lastId.current = message.id;
      writeLast(message.id);
    }
  }, [message]);

  if (!today || !profile) {
    return (
      <Screen className="flex flex-col items-center gap-4 pt-10">
        <h1 className="sr-only">Aujourd&apos;hui</h1>
        <Skeleton shape="block" className="h-14 w-4/5" />
        <Skeleton shape="circle" className="h-36 w-36" />
        <Skeleton shape="line" className="h-10 w-1/3" />
        <Skeleton shape="block" className="h-16" />
      </Screen>
    );
  }

  const { count, budget, day } = today;
  const over = day.over;
  const mood = ctx === "first" ? "cheer" : today.mood;
  const look = today.look;
  const none = (id: string) => (id && id !== "none" ? id : undefined);
  const bubbleTone = ctx === "over" || ctx === "return" ? "lavender" : "white";

  const smoke = () => {
    // Double-toucher involontaire : un second appui dans la foulée n'est pas une vraie seconde cigarette.
    const t = performance.now();
    if (t - lastPressAt.current < 700) return;
    lastPressAt.current = t;
    try {
      const id = useApp.getState().logSmoke();
      presses.current += 1;
      setPosted({ id, n: presses.current });
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de noter cette cigarette.");
    }
  };

  const eveningNudge = today.eveningSoon && today.canReview && !today.reviewed;

  return (
    <Screen className="flex flex-col gap-2.5 pb-28">
      <h1 className="sr-only">Aujourd&apos;hui</h1>

      {/* puces : série et œuf */}
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-surface/90 px-3.5 py-1 font-display text-sm font-semibold text-ink shadow-card"
          aria-label={today.streak.current > 0 ? `Série de ${today.streak.current} jour${today.streak.current > 1 ? "s" : ""}` : "Ta série commence aujourd'hui"}
        >
          <Flame size={20} className={today.streak.current > 0 ? "text-sun-text" : "text-ink-2"} aria-hidden />
          {today.streak.current > 0 ? `${today.streak.current} jour${today.streak.current > 1 ? "s" : ""}` : "Série à lancer"}
        </span>
        <EggChip egg={today.egg} />
      </div>

      {storageWarning ? (
        <Card tone="lavender" padding="sm" role="status" className="text-sm font-bold leading-snug">
          {storageWarning}{" "}
          <Link href="/me" className="underline underline-offset-2">
            Exporter une sauvegarde
          </Link>
        </Card>
      ) : null}

      {backupDue && !storageWarning ? (
        <Card tone="mist" padding="sm" role="status" className="flex items-center gap-3 text-sm font-bold leading-snug">
          <ShieldCheck size={20} className="shrink-0 text-mint-text" aria-hidden />
          <span className="min-w-0 flex-1">
            Pense à sauvegarder tes données : un fichier, et tu peux tout retrouver.{" "}
            <Link href="/me#sauvegarde" className="underline underline-offset-2">
              Sauvegarder
            </Link>
          </span>
          <button
            type="button"
            onClick={() => useApp.getState().snoozeBackupReminder(3)}
            className="tap-none inline-flex min-h-tap shrink-0 items-center rounded-2xl px-2 font-display text-sm font-semibold text-ink-2 underline underline-offset-2"
          >
            Plus tard
          </button>
        </Card>
      ) : null}

      {/* Souffle et sa bulle */}
      <section aria-label="Souffle" className="flex flex-col items-center">
        {message ? (
          <SpeechBubble key={message.id} live tone={bubbleTone} tail="bottom" className="max-w-[21rem]">
            {message.text}
          </SpeechBubble>
        ) : null}
        <motion.div
          // Sur les petits écrans (iPhone SE : 667 px de haut) Souffle rétrécit pour que « J'ai fumé » reste visible sans défiler.
          className="mt-3 w-[clamp(104px,18dvh,160px)] [@media(max-height:700px)]:mt-1 [@media(max-height:700px)]:w-[84px]"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={springBouncy}
        >
          <Souffle
            mood={mood}
            form={look.form.creatureId}
            hat={none(look.hat)}
            face={none(look.face)}
            neck={none(look.neck)}
            held={none(look.held)}
            label={`Souffle du jour, ${mood === "sleepy" ? "endormi" : "content"}`}
          />
        </motion.div>
      </section>

      {/* budget en bulles */}
      <section aria-label="Budget du jour" className="flex flex-col items-center gap-1.5">
        <p className="font-display leading-none">
          <span className="sr-only">{budget === null ? `${cigarettes(count)} aujourd'hui` : `${cigarettes(count)} sur ${budget}`}</span>
          <span aria-hidden="true" className={cn("text-[3.5rem] font-bold [@media(max-height:700px)]:text-5xl", over ? "text-lav-text" : "text-onsky")}>
            <Counter value={count} format={(v) => glyph(Math.round(v * 4) / 4)} />
          </span>
          {budget !== null ? (
            <span aria-hidden="true" className="ml-1.5 text-3xl font-semibold text-onsky-2">
              / {budget}
            </span>
          ) : (
            <span aria-hidden="true" className="ml-2 text-xl font-semibold text-onsky-2">
              aujourd&apos;hui
            </span>
          )}
        </p>
        {budget !== null ? (
          <ProgressDots total={budget} used={count} size="lg" label={`${cigarettes(count)} sur ${budget}`} className="max-w-xs" />
        ) : null}
        {over && budget !== null ? (
          <span className="rounded-full bg-lav-soft px-3 py-0.5 font-display text-sm font-semibold text-lav-text">
            +{glyph(count - budget)} au-dessus du budget, sans reproche
          </span>
        ) : null}
        <p aria-live="polite" className="max-w-xs text-center text-base font-bold leading-snug text-onsky-2">
          {windowLine(today)}
        </p>
      </section>

      <Card tone="glass" padding="sm" className="pb-2.5 pt-1.5">
        <Frise today={today} tz={profile.tz} />
      </Card>

      {/* les deux gestes */}
      {/* Écran court (iPhone SE) : les deux boutons côte à côte pour que « J'ai fumé » reste visible sans défiler. */}
      <div className="flex flex-col gap-1 [@media(max-height:700px)]:flex-row [@media(max-height:700px)]:gap-2 [@media(max-height:700px)]:[&>button]:min-w-0 [@media(max-height:700px)]:[&>button]:flex-1 [@media(max-height:700px)]:[&>button]:whitespace-nowrap [@media(max-height:700px)]:[&>button]:!px-2">
        <Button3D variant="lavender" size="lg" block icon={<Wind size={24} aria-hidden />} onClick={() => router.push("/craving")}>
          J&apos;ai envie
        </Button3D>
        <Button3D variant="ghost" size="lg" block haptic="soft" icon={<Cigarette size={24} aria-hidden />} onClick={smoke}>
          J&apos;ai fumé
        </Button3D>
      </div>

      {/* états de la journée */}
      {day.off ? (
        <Card tone="mist" padding="md" className="flex flex-col gap-2">
          <p className="font-display text-lg font-semibold">Journée off</p>
          <p className="text-sm font-bold text-ink-2">Elle ne compte ni dans tes stats, ni dans ton plan, ni dans ta série. Tu peux quand même noter si tu veux.</p>
          <Button3D
            size="sm"
            variant="ghost"
            onClick={() => {
              try {
                useApp.getState().setDayStatus(today.dayKey, "suivi");
                toast({ message: "Journée remise en suivi.", tone: "success" });
              } catch (e) {
                toast(e instanceof StoreError ? e.message : "Impossible de changer ce jour.");
              }
            }}
          >
            Remettre en suivi
          </Button3D>
        </Card>
      ) : null}

      {today.reviewed && !day.off ? (
        <Card tone="mint" padding="md" className="flex items-center gap-3">
          <MoonStar size={26} className="shrink-0 text-mint-text" aria-hidden />
          <p className="min-w-0 flex-1 text-sm font-bold leading-snug">Journée bouclée : le bilan est fait. Tu peux encore noter si besoin.</p>
          <Button3D size="sm" variant="ghost" onClick={() => setReopen(true)}>
            Rouvrir
          </Button3D>
        </Card>
      ) : null}

      {today.dayNumber === 1 && count === 0 && !day.off ? (
        <Card tone="glass" padding="sm" className="flex items-start gap-3 text-sm font-bold leading-snug">
          <Sparkles size={20} className="mt-0.5 shrink-0 text-sun-text" aria-hidden />
          <span>
            Touche « J&apos;ai fumé » juste après une cigarette : un seul geste. Tu pourras l&apos;annuler ou ajouter le contexte ensuite.
          </span>
        </Card>
      ) : null}

      {eveningNudge ? (
        <Card tone="lavender" padding="md" className="flex items-center gap-3">
          <MoonStar size={26} className="shrink-0 text-lav-text" aria-hidden />
          <p className="min-w-0 flex-1 text-sm font-bold leading-snug">Ta journée se termine bientôt. Un petit bilan ?</p>
          <Button3D size="sm" variant="lavender" onClick={() => setReview(true)}>
            Faire le bilan
          </Button3D>
        </Card>
      ) : null}

      <HomeOutingCard />

      {/* accès discrets */}
      <nav aria-label="Aujourd'hui, autres accès" className="flex flex-wrap items-center justify-between gap-x-2 px-1">
        <Link
          href="/journal"
          className="tap-none inline-flex min-h-tap items-center gap-2 rounded-2xl px-2 whitespace-nowrap font-display text-sm font-semibold text-onsky-2 underline-offset-4 hover:underline"
        >
          <BookOpen size={18} aria-hidden /> Journal du jour
        </Link>
        <Link
          href="/stats#pourquoi"
          className="tap-none inline-flex min-h-tap items-center gap-2 rounded-2xl px-2 whitespace-nowrap font-display text-sm font-semibold text-onsky-2 underline-offset-4 hover:underline"
        >
          <Lightbulb size={18} aria-hidden /> Comprendre mes cigarettes
        </Link>
        {today.canReview && !eveningNudge ? (
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setReview(true);
            }}
            className="tap-none inline-flex min-h-tap items-center gap-2 whitespace-nowrap rounded-2xl px-2 font-display text-sm font-semibold text-onsky-2 underline-offset-4 hover:underline"
          >
            <MoonStar size={18} aria-hidden /> {today.reviewed ? "Refaire mon bilan" : "Terminer ma journée"}
          </button>
        ) : null}
      </nav>

      <AfterSmoke posted={posted} onClose={() => setPosted(null)} />
      <EveningReview open={review} onClose={() => setReview(false)} today={today} wakeMin={profile.wakeMin} tz={profile.tz} />
      <Dialog
        open={reopen}
        onClose={() => setReopen(false)}
        title="Rouvrir la journée ?"
        description="Ton bilan du soir sera effacé : tu pourras le refaire quand tu veux."
        actions={
          <>
            <Button3D
              onClick={() => {
                try {
                  useApp.getState().setDayStatus(today.dayKey, "suivi");
                } catch (e) {
                  toast(e instanceof StoreError ? e.message : "Impossible de rouvrir ce jour.");
                }
                setReopen(false);
              }}
            >
              Oui, rouvrir
            </Button3D>
            <Button3D variant="ghost" onClick={() => setReopen(false)}>
              Non, laisser comme ça
            </Button3D>
          </>
        }
      />
    </Screen>
  );
}
