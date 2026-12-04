"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Star, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Souffle } from "@/art";
import { CREATURES_BY_ID, OUTFITS_BY_ID, QUESTS_BY_ID, RARITY_INFO } from "@/data";
import type { Celebration } from "@/engine";
import { StoreError, useApp } from "@/store";
import { EggArt, RarityChip, TYPE_COLORS, TypeChip, cn, haptics, springBouncy, springSoft, toast, useConfetti } from "@/ui";
import { Frame } from "./Frame";

type Of<K extends Celebration["kind"]> = Extract<Celebration, { kind: K }>;

const none = (id: string | undefined) => (id && id !== "none" ? id : undefined);
const SLOT_NAME: Record<string, string> = { hat: "Chapeau", face: "Visage", neck: "Cou", held: "À la main" };

function accentOf(id: string): string {
  const c = CREATURES_BY_ID[id];
  return c ? (RARITY_INFO[c.rarity]?.color ?? "#FFC53D") : "#FFC53D";
}

/** Nom, puces et phrase d'une créature : le bloc commun des deux révélations. */
function CreatureCard({ id, souvenir }: { id: string; souvenir?: string }) {
  const c = CREATURES_BY_ID[id];
  if (!c) return null;
  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...springSoft, delay: 0.35 }}
        className="flex flex-wrap items-center justify-center gap-2 text-ink"
      >
        <span className="rounded-full bg-white/15 px-3 py-0.5 font-display text-sm font-semibold text-white/90">n° {c.num}</span>
        <RarityChip rarity={c.rarity} />
        <TypeChip type={c.type} />
        {c.stage > 1 ? <span className="rounded-full bg-white/15 px-3 py-0.5 font-display text-sm font-semibold text-white/90">Niveau {c.stage}</span> : null}
      </motion.div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="max-w-xs text-lg font-bold italic leading-snug text-white/95"
      >
        « {c.flavor} »
      </motion.p>
      {souvenir ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="max-w-xs rounded-2xl bg-white/12 px-4 py-2 text-sm font-bold leading-snug text-white/90"
        >
          <Sparkles size={14} className="mr-1 inline -translate-y-px" aria-hidden /> {souvenir}
        </motion.p>
      ) : null}
    </>
  );
}

/** La créature qui apparaît, avec un bond et un éclat. */
function CreatureArt({ id, size = 220, locked = false }: { id: string; size?: number; locked?: boolean }) {
  return (
    <motion.div
      initial={{ scale: 0.2, rotate: -14, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 150, damping: 11 }}
    >
      <Souffle mood="cheer" form={id} size={size} locked={locked} label={locked ? "Une créature se dévoile" : CREATURES_BY_ID[id]?.name ?? "Nouvelle créature"} />
    </motion.div>
  );
}

// ───────────────────────── Nouvelle créature (hors éclosion) ─────────────────────────

export function CreatureView({ c, onDone }: { c: Of<"creature">; onDone: () => void }) {
  const creature = CREATURES_BY_ID[c.creatureId];
  const souvenir = useApp((s) => s.collection?.creatures[c.creatureId]?.souvenir);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(false);
  const [confetti, fire] = useConfetti(70);

  useEffect(() => {
    const t = window.setTimeout(
      () => {
        setShown(true);
        fire();
        haptics.success();
      },
      reduce ? 80 : 700,
    );
    return () => window.clearTimeout(t);
  }, [fire, reduce]);

  if (!creature) return null;
  const eyebrow = c.via === "starter" ? "Ton premier compagnon" : c.via === "event" ? "Créature d'événement !" : "Nouvelle créature !";
  return (
    <>
      {confetti}
      <Frame
        eyebrow={eyebrow}
        title={shown ? creature.name : "Quelqu'un arrive…"}
        accent={shown ? accentOf(creature.id) : "#8E7CFF"}
        hideCta={!shown}
        onDone={onDone}
        art={
          shown ? (
            <CreatureArt id={creature.id} />
          ) : (
            <motion.div animate={{ rotate: [-4, 4, -4], scale: [1, 1.04, 1] }} transition={{ duration: 0.6, repeat: Infinity }}>
              <Souffle form={creature.id} locked size={200} label="Une créature mystérieuse" />
            </motion.div>
          )
        }
      >
        {shown ? <CreatureCard id={creature.id} souvenir={souvenir} /> : null}
      </Frame>
    </>
  );
}

// ───────────────────────── Éclosion ─────────────────────────

/** L'œuf craque (trois fissures), éclate, et la créature apparaît. */
export function HatchView({ c, onDone }: { c: Of<"creature">; onDone: () => void }) {
  const creature = CREATURES_BY_ID[c.creatureId];
  const souvenir = useApp((s) => s.collection?.creatures[c.creatureId]?.souvenir);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0); // 0..3 = fissures, 4 = éclosion
  const [confetti, fire] = useConfetti(140);

  useEffect(() => {
    const at = reduce ? [150, 300, 450, 700] : [900, 1700, 2500, 3300];
    const timers = at.map((ms, i) =>
      window.setTimeout(() => {
        setStep(i + 1);
        if (i < 3) haptics.pattern([12 + i * 8, 40, 12 + i * 8]);
        else {
          haptics.success();
          fire();
        }
      }, ms),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [fire, reduce]);

  const tint = useMemo(() => (creature ? (TYPE_COLORS[creature.type] ?? "#FFC53D") : "#FFC53D"), [creature]);
  if (!creature) return null;
  const hatched = step >= 4;
  const cracks = Math.min(3, step) as 0 | 1 | 2 | 3;

  return (
    <>
      {confetti}
      <Frame
        eyebrow={hatched ? "Éclosion !" : "Quelque chose se passe…"}
        title={hatched ? creature.name : "Ça craque !"}
        accent={hatched ? accentOf(creature.id) : "#FFC53D"}
        hideCta={!hatched}
        onDone={onDone}
        art={
          <div className="relative flex h-[230px] w-[230px] items-center justify-center">
            <AnimatePresence mode="wait">
              {!hatched ? (
                <motion.div key="egg" exit={{ scale: 1.5, opacity: 0, transition: { duration: 0.25 } }} style={{ width: 170 }}>
                  <motion.div
                    animate={reduce ? undefined : { x: [0, -5 - step * 2, 5 + step * 2, 0], rotate: [0, -3 - step * 2, 3 + step * 2, 0], scale: [1, 1.03, 1] }}
                    transition={{ duration: 0.55 - step * 0.05, repeat: Infinity }}
                  >
                    <EggArt heat={1} cracks={cracks} glow tint={tint} animated={false} label="Un œuf qui craque" />
                  </motion.div>
                </motion.div>
              ) : (
                <motion.div key="creature" className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    aria-hidden="true"
                    className="absolute h-24 w-24 rounded-full bg-white"
                    initial={{ scale: 0.3, opacity: 0.95 }}
                    animate={{ scale: 5, opacity: 0 }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                  />
                  <CreatureArt id={creature.id} size={220} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        }
      >
        {hatched ? <CreatureCard id={creature.id} souvenir={souvenir} /> : <p className="text-base font-bold text-white/80">Garde les yeux ouverts…</p>}
      </Frame>
    </>
  );
}

// ───────────────────────── L'œuf est prêt ─────────────────────────

export function EggReadyView({ onDone }: { c?: Of<"egg_ready">; onDone: () => void }) {
  const egg = useApp((s) => s.collection?.egg);
  const [busy, setBusy] = useState(false);
  const creature = egg?.creatureId ? CREATURES_BY_ID[egg.creatureId] : undefined;
  const tint = creature ? (TYPE_COLORS[creature.type] ?? "#FFC53D") : "#FFC53D";

  const touch = () => {
    if (busy) return;
    setBusy(true);
    haptics.pattern([18, 50, 18, 50, 30]);
    try {
      useApp.getState().hatch(); // ajoute la célébration « créature » (éclosion), jouée juste après celle-ci
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "L'œuf n'est pas encore prêt.");
    }
    onDone();
  };

  return (
    <Frame
      eyebrow="Ton œuf est prêt"
      title="Quelque chose bouge !"
      accent="#FFC53D"
      cta="Toucher l'œuf"
      onDone={touch}
      secondary={{ label: "Plus tard", onClick: onDone }}
      art={
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={springBouncy}
          style={{ width: 190 }}
          whileTap={{ scale: 0.94 }}
          onClick={touch}
        >
          <EggArt heat={1} cracks={1} glow tint={tint} label="Ton œuf, prêt à éclore" />
        </motion.div>
      }
    >
      <p className="max-w-xs text-lg font-bold leading-snug text-white/95">Tu l&apos;as bien couvé. L&apos;éclosion, c&apos;est toi qui la déclenches, quand tu veux : l&apos;œuf attend.</p>
    </Frame>
  );
}

// ───────────────────────── Évolution ─────────────────────────

export function EvolutionView({ c, onDone }: { c: Of<"evolution">; onDone: () => void }) {
  const after = CREATURES_BY_ID[c.creatureId];
  const before = CREATURES_BY_ID[c.fromId];
  const souvenir = useApp((s) => s.collection?.creatures[c.creatureId]?.souvenir);
  const reduce = useReducedMotion();
  const [done, setDone] = useState(false);
  const [confetti, fire] = useConfetti(90);

  useEffect(() => {
    const t = window.setTimeout(
      () => {
        setDone(true);
        fire();
        haptics.success();
      },
      reduce ? 150 : 2000,
    );
    return () => window.clearTimeout(t);
  }, [fire, reduce]);

  if (!after) return null;
  return (
    <>
      {confetti}
      <Frame
        eyebrow="Évolution !"
        title={done ? `${after.name} !` : `${before?.name ?? "Ta créature"} change…`}
        accent={accentOf(after.id)}
        hideCta={!done}
        onDone={onDone}
        art={
          <div className="relative flex h-[230px] w-full items-center justify-center">
            <AnimatePresence mode="wait">
              {!done ? (
                <motion.div key="before" exit={{ scale: 1.6, opacity: 0, filter: "brightness(3)", transition: { duration: 0.3 } }} style={{ width: 170 }}>
                  <motion.div
                    animate={reduce ? undefined : { scale: [1, 1.08, 1], filter: ["brightness(1)", "brightness(1.8)", "brightness(1)"] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                  >
                    <Souffle mood="happy" form={before?.id ?? "base"} size={170} label={before?.name ?? "Avant l'évolution"} />
                  </motion.div>
                </motion.div>
              ) : (
                <motion.div key="after" className="flex items-center justify-center">
                  <motion.div
                    aria-hidden="true"
                    className="absolute h-24 w-24 rounded-full bg-white"
                    initial={{ scale: 0.3, opacity: 0.95 }}
                    animate={{ scale: 5, opacity: 0 }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                  />
                  <CreatureArt id={after.id} size={230} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        }
      >
        {done ? (
          <>
            {before ? <p className="text-base font-bold text-white/85">{before.name} a grandi grâce à toi.</p> : null}
            <CreatureCard id={after.id} souvenir={souvenir} />
          </>
        ) : (
          <p className="text-base font-bold text-white/80">Regarde bien…</p>
        )}
      </Frame>
    </>
  );
}

// ───────────────────────── Palier franchi ─────────────────────────

export function StepView({ c, onDone }: { c: Of<"step">; onDone: () => void }) {
  const [confetti, fire] = useConfetti(80);
  useEffect(() => {
    const t = window.setTimeout(() => {
      fire();
      haptics.success();
    }, 350);
    return () => window.clearTimeout(t);
  }, [fire]);
  const steps = Array.from({ length: 8 }, (_, i) => i + 1);
  return (
    <>
      {confetti}
      <Frame
        eyebrow="Palier franchi"
        title={`Palier ${c.step} !`}
        accent="#2EC4A6"
        onDone={onDone}
        variant="sun"
        art={
          <div className="flex flex-col items-center gap-3">
            <Souffle mood="cheer" size={150} label="Souffle fête ton palier" />
            <ol aria-label={`Palier ${c.step} sur 8`} className="flex items-end gap-1.5">
              {steps.map((n) => (
                <motion.li
                  key={n}
                  initial={{ scaleY: 0.2, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ ...springBouncy, delay: 0.15 + n * 0.06 }}
                  style={{ height: 12 + n * 6, transformOrigin: "bottom" }}
                  className={cn("w-5 rounded-t-lg", n <= c.step ? (n === c.step ? "bg-sun" : "bg-mint") : "bg-white/20")}
                />
              ))}
            </ol>
          </div>
        }
      >
        {c.budget !== null ? (
          <p className="text-xl font-bold leading-snug">
            Ton nouveau repère : <b className="font-display text-3xl text-sun">{c.budget}</b> {c.budget > 1 ? "cigarettes" : "cigarette"} par jour.
          </p>
        ) : (
          <p className="text-xl font-bold leading-snug">Tu avances de palier en palier, à ton rythme.</p>
        )}
        <p className="max-w-xs text-base font-bold text-white/80">Un repère, jamais une limite. Chaque jour noté compte.</p>
      </Frame>
    </>
  );
}

// ───────────────────────── Objectif atteint ─────────────────────────

export function GoalView({ onDone }: { c: Of<"goal">; onDone: () => void }) {
  const [confetti, fire] = useConfetti(160);
  useEffect(() => {
    const ts = [200, 1500, 2800].map((ms, i) =>
      window.setTimeout(() => {
        fire();
        if (i === 0) haptics.success();
      }, ms),
    );
    return () => ts.forEach(window.clearTimeout);
  }, [fire]);
  return (
    <>
      {confetti}
      <Frame
        eyebrow="Objectif atteint"
        title="Tu l'as fait !"
        accent="#FFC53D"
        onDone={onDone}
        art={
          <motion.div initial={{ scale: 0.4, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 140, damping: 10 }} className="relative">
            <Star aria-hidden size={46} className="absolute -left-6 top-2 fill-sun text-sun" />
            <Star aria-hidden size={30} className="absolute -right-4 top-0 fill-sun text-sun" />
            <Souffle mood="cheer" hat="crown" size={220} label="Souffle couronné" />
          </motion.div>
        }
      >
        <p className="max-w-xs text-xl font-bold leading-snug">Ton objectif est atteint. Prends un instant pour être fier de ce chemin parcouru.</p>
        <p className="max-w-xs text-base font-bold text-white/80">Un Souffle légendaire t&apos;attend dans ta collection.</p>
      </Frame>
    </>
  );
}

// ───────────────────────── Nouvelle tenue ─────────────────────────

export function OutfitView({ c, onDone }: { c: Of<"outfit">; onDone: () => void }) {
  const outfit = OUTFITS_BY_ID[c.outfitId];
  const [confetti, fire] = useConfetti(60);
  useEffect(() => {
    const t = window.setTimeout(() => {
      fire();
      haptics.success();
    }, 400);
    return () => window.clearTimeout(t);
  }, [fire]);
  if (!outfit) return null;
  const wear = { [outfit.slot]: outfit.id } as Partial<Record<"hat" | "face" | "neck" | "held", string>>;
  return (
    <>
      {confetti}
      <Frame
        eyebrow="Nouvelle tenue !"
        title={outfit.name}
        accent={RARITY_INFO[outfit.rarity]?.color ?? "#FFC53D"}
        onDone={onDone}
        art={
          <CreatureArtWithOutfit wear={wear} />
        }
      >
        <div className="flex flex-wrap items-center justify-center gap-2">
          <RarityChip rarity={outfit.rarity} />
          <span className="rounded-full bg-white/15 px-3 py-0.5 font-display text-sm font-semibold text-white/90">{SLOT_NAME[outfit.slot] ?? "Tenue"}</span>
        </div>
        <p className="max-w-xs text-base font-bold text-white/85">Tu pourras la faire porter à Souffle depuis ta collection.</p>
      </Frame>
    </>
  );
}

function CreatureArtWithOutfit({ wear }: { wear: Partial<Record<"hat" | "face" | "neck" | "held", string>> }): ReactNode {
  return (
    <motion.div initial={{ scale: 0.3, rotate: -10, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 150, damping: 11 }}>
      <Souffle mood="cheer" hat={none(wear.hat)} face={none(wear.face)} neck={none(wear.neck)} held={none(wear.held)} size={220} label="Souffle avec sa nouvelle tenue" />
    </motion.div>
  );
}

// ───────────────────────── Quête, retour ─────────────────────────

export function QuestView({ c, onDone }: { c: Of<"quest">; onDone: () => void }) {
  const quest = QUESTS_BY_ID[c.questId];
  const [confetti, fire] = useConfetti(40);
  useEffect(() => {
    const t = window.setTimeout(fire, 300);
    return () => window.clearTimeout(t);
  }, [fire]);
  return (
    <>
      {confetti}
      <Frame
        calm
        eyebrow="Quête réussie"
        title={quest?.title ?? "Bien joué !"}
        accent="#2EC4A6"
        onDone={onDone}
        art={<Souffle mood="cheer" size={170} label="Souffle est content" />}
      >
        <p className="max-w-xs text-lg font-bold leading-snug text-white/95">C&apos;est fait, bien joué ! Souffle est fier de ta constance.</p>
        <div className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-display text-base font-semibold">
          <EggArt size={22} heat={1} animated={false} label={false} /> +{c.heat} de chaleur pour ton œuf
        </div>
      </Frame>
    </>
  );
}

export function WelcomeView({ onDone }: { c: Of<"welcome">; onDone: () => void }) {
  return (
    <Frame
      calm
      eyebrow="Te revoilà"
      title="Souffle est content de te revoir"
      accent="#8CD3FF"
      onDone={onDone}
      variant="mint"
      art={<Souffle mood="happy" size={190} label="Souffle te sourit" />}
    >
      <p className="max-w-xs text-lg font-bold leading-snug text-white/95">Ta place t&apos;attendait, ton œuf est resté au chaud. Rien ne s&apos;est perdu : on repart d&apos;ici.</p>
    </Frame>
  );
}
