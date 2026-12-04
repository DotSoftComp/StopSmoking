"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, Heart, Pin, PinOff, Shirt, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { MOODS, Souffle } from "@/art";
import type { Mood } from "@/art";
import { lineageOf } from "@/data";
import { useApp, useCollection, useSouffle } from "@/store";
import type { CreatureEntry } from "@/store";
import { Button3D, Card, Chip, Pill, RarityChip, RARITIES, TYPE_COLORS, TypeChip, cn, springBouncy, springSnappy, toast } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";
import { MOOD_NAMES, acquisitionText, arrivalText, cleanHint, findEventWindow, frDate, leafLine, plural } from "./format";
import { NO_OUTFIT, OutfitPicker } from "./OutfitPicker";
import type { Worn } from "./OutfitPicker";
import type { Slot } from "./format";

interface Props {
  id: string;
  /** Ouvre une autre créature (lignée). */
  onSelect: (id: string) => void;
  variant: "sheet" | "page";
}

/** Contenu d'une fiche de créature : dessin habillable, identité, histoire, lignée, comment l'obtenir, actions. */
export function CreatureDetail(props: Props) {
  // Une clé par créature : l'humeur, les tenues essayées et le panneau repartent de zéro quand on change de fiche.
  return <DetailInner key={props.id} {...props} />;
}

function DetailInner({ id, onSelect, variant }: Props) {
  const col = useCollection();
  const sv = useSouffle();
  const entry = col?.creatures.find((c) => c.id === id) ?? null;

  const [mood, setMood] = useState<Mood | null>(null);
  const [worn, setWorn] = useState<Worn>(NO_OUTFIT);
  const [tryOn, setTryOn] = useState(false);

  // On retire le marqueur « Nouveau » dès que la fiche est ouverte.
  const isNew = entry?.isNew ?? false;
  useEffect(() => {
    if (isNew) useApp.getState().markSeen(id);
  }, [id, isNew]);

  const lineage = useMemo(() => lineageOf(id), [id]);

  if (!col || !entry) return null;
  const owned = entry.state === "discovered" || entry.state === "evolved";
  const cr = entry.creature;
  const color = entry.type ? (TYPE_COLORS[entry.type] ?? "#B8C4DA") : "#B8C4DA";
  const name = entry.displayName ?? "???";
  const shownMood: Mood = mood ?? cr.visual.expression;
  const isToday = sv?.look.form.creatureId === id;
  const lookOf = () => ({
    form: { creatureId: id, level: cr.stage },
    hat: worn.hat,
    face: worn.face,
    neck: worn.neck,
    held: worn.held,
  });
  const fav = sv?.favorite ?? null;
  const isFavorite = !!fav && fav.form.creatureId === id && fav.hat === worn.hat && fav.face === worn.face && fav.neck === worn.neck && fav.held === worn.held;

  const wear = (slot: Slot, outfitId: string) => setWorn((w) => ({ ...w, [slot]: outfitId }));
  const members = lineage.map((m) => col.creatures.find((c) => c.id === m.id)).filter((m): m is CreatureEntry => !!m);

  const putToday = () => {
    try {
      useApp.getState().setTodayLook(lookOf());
      toast({ message: `${name} sera ton Souffle d'aujourd'hui.`, tone: "success" });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Impossible de changer le look.");
    }
  };
  const togglePin = () => {
    try {
      if (isFavorite) {
        useApp.getState().unpinLook();
        toast("Look favori retiré.");
      } else {
        useApp.getState().pinLook(lookOf());
        toast({ message: "Look favori épinglé. Souffle te le montrera de temps en temps.", tone: "success" });
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Impossible d'épingler ce look.");
    }
  };

  const win = cr.acquisition.mode === "milestone" ? findEventWindow(cr.acquisition.unlockWhen) : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Scène */}
      <div
        className="relative overflow-hidden rounded-sheet px-4 pb-4 pt-5"
        style={{ background: owned || entry.state === "preview" ? `linear-gradient(180deg, ${color}55 0%, ${color}1f 62%, transparent 100%)` : undefined }}
      >
        {!owned && entry.state !== "preview" ? <div aria-hidden="true" className="absolute inset-0 bg-mist/60" /> : null}
        <div className="relative flex flex-col items-center">
          <div className="flex w-full items-start justify-between">
            <span className="font-display text-lg font-bold text-ink-2">#{entry.num}</span>
            <div className="flex flex-wrap justify-end gap-1.5">
              {isToday ? (
                <Pill tone="sun" icon={<Sparkles />}>
                  Souffle du jour
                </Pill>
              ) : null}
              {owned && entry.stage > 1 ? <Pill tone="lavender">{"✦".repeat(entry.stage - 1)} Niveau {entry.stage}</Pill> : null}
            </div>
          </div>
          <motion.div
            key={`${id}-${shownMood}`}
            initial={{ scale: 0.88, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            transition={springBouncy}
            className="my-1"
          >
            {entry.state === "locked" ? (
              <div className="flex h-[168px] w-[168px] items-center justify-center rounded-full bg-mist font-display text-7xl font-bold text-ink-2/60" aria-hidden="true">
                ?
              </div>
            ) : (
              <Souffle
                form={id}
                mood={shownMood}
                hat={owned ? worn.hat : undefined}
                face={owned ? worn.face : undefined}
                neck={owned ? worn.neck : undefined}
                held={owned ? worn.held : undefined}
                locked={!owned}
                size={variant === "page" ? 230 : 200}
                label={owned ? `${name}, ${MOOD_NAMES[shownMood].toLowerCase()}` : `Silhouette de la créature numéro ${entry.num}`}
              />
            )}
          </motion.div>
          {owned ? (
            <div role="group" aria-label="Humeur" className="mt-2 flex flex-wrap justify-center gap-1.5">
              {MOODS.map((m) => (
                <Chip key={m} selected={shownMood === m} onClick={() => setMood(m)} className="!min-h-[44px] !px-3">
                  {MOOD_NAMES[m]}
                </Chip>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Identité */}
      <div className="text-center">
        {variant === "page" ? (
          <h1 className="font-display text-3xl font-bold leading-tight">{name}</h1>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {entry.type ? <TypeChip type={entry.type} /> : null}
          {entry.rarity ? <RarityChip rarity={entry.rarity} /> : null}
          {owned && cr.habitat ? <span className="text-sm font-bold text-ink-2">Habitat : {cr.habitat}</span> : null}
        </div>
        {owned ? <p className="mx-auto mt-3 max-w-sm text-lg font-bold leading-snug">« {cr.flavor} »</p> : null}
      </div>

      {/* Histoire / arrivée */}
      {owned && entry.owned ? (
        <Card tone="solid" as="section" aria-label="Son histoire">
          <h2 className="font-display text-lg font-semibold">Son histoire</h2>
          <p className="mt-1 text-base leading-relaxed text-ink-2">{cr.lore}</p>
          <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
            <p className="flex items-center gap-2 font-bold">
              <CalendarDays size={16} aria-hidden="true" className="shrink-0 text-mint-text" />
              {arrivalText(entry.owned)}
            </p>
            {entry.owned.souvenir ? <p className="text-ink-2">Souvenir : {entry.owned.souvenir}</p> : null}
            {entry.owned.companionDays > 0 ? (
              <p className="text-ink-2">
                Souffle du jour pendant {plural(entry.owned.companionDays, "jour", "jours")}.
              </p>
            ) : null}
          </div>
        </Card>
      ) : (
        <HowTo entry={entry} windowText={win ? `Ce défi de saison court du ${frDate(win.from)} au ${frDate(win.to)}, et reste possible ensuite.` : null} />
      )}

      {/* Lignée */}
      {members.length > 1 ? (
        <Card tone="solid" as="section" aria-label="Sa lignée">
          <h2 className="font-display text-lg font-semibold">Sa lignée</h2>
          <ol className="mt-3 flex items-center justify-center gap-1">
            {members.map((m, i) => {
              const have = m.state === "discovered" || m.state === "evolved";
              const current = m.id === id;
              return (
                <li key={m.id} className="flex items-center gap-1">
                  {i > 0 ? <ArrowRight size={18} aria-hidden="true" className="text-ink-2" /> : null}
                  <button
                    type="button"
                    onClick={() => !current && onSelect(m.id)}
                    aria-current={current ? "true" : undefined}
                    aria-label={`Niveau ${m.stage} : ${have ? m.displayName : "pas encore découverte"}${current ? ", affichée" : ""}`}
                    className={cn(
                      "tap-none flex min-h-[44px] w-[92px] flex-col items-center rounded-2xl border-2 px-1 pb-1.5 pt-1 transition-transform duration-200 ease-spring active:scale-95",
                      current ? "border-mint-d bg-mint-soft" : "border-transparent bg-surface-2",
                    )}
                  >
                    {m.state === "locked" ? (
                      <span aria-hidden="true" className="my-2 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-mist font-display text-xl font-bold text-ink-2/70">
                        ?
                      </span>
                    ) : (
                      <Souffle form={m.id} locked={!have} size={64} animated={false} label={false} mood={have ? m.creature.visual.expression : "calm"} />
                    )}
                    <span className="line-clamp-1 w-full font-display text-xs font-semibold">{have ? m.displayName : "???"}</span>
                    <span className="text-[0.6875rem] font-bold text-sun-text">{"✦".repeat(m.stage - 1) || "Niv. 1"}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>
      ) : null}

      {/* Essayer des tenues */}
      {owned ? (
        <Card tone="solid" as="section" aria-label="Essayer des tenues" padding="none">
          <button
            type="button"
            onClick={() => setTryOn((v) => !v)}
            aria-expanded={tryOn}
            aria-controls={`tryon-${id}`}
            className="tap-none flex min-h-[56px] w-full items-center gap-3 px-4 text-left"
          >
            <Shirt size={20} aria-hidden="true" className="text-lav-text" />
            <span className="flex-1 font-display text-lg font-semibold">Essayer des tenues</span>
            <ChevronDown size={20} aria-hidden="true" className={cn("text-ink-2 transition-transform duration-300 ease-spring", tryOn && "rotate-180")} />
          </button>
          {tryOn ? (
            <motion.div id={`tryon-${id}`} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={springSnappy} className="px-4 pb-4">
              <OutfitPicker outfits={col.outfits} worn={worn} onWear={wear} showLocked={false} idBase={`try-${id}`} />
              <Link href="/dex?tab=wardrobe" className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 font-display text-sm font-semibold text-mint-text underline-offset-4 hover:underline">
                <Shirt size={15} aria-hidden="true" />
                Ouvrir toute la garde-robe
              </Link>
            </motion.div>
          ) : null}
        </Card>
      ) : null}

      {/* Actions */}
      {owned ? (
        <div className="flex flex-col gap-1.5">
          <Button3D size="lg" block icon={<Sparkles size={20} />} onClick={putToday} haptic="success">
            La mettre aujourd'hui
          </Button3D>
          <Button3D variant={isFavorite ? "ghost" : "sun"} block icon={isFavorite ? <PinOff size={20} /> : <Pin size={20} />} onClick={togglePin}>
            {isFavorite ? "Retirer des favoris" : "Épingler ce look en favori"}
          </Button3D>
          <p className="flex items-start gap-2 text-sm text-ink-2">
            <Heart size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-lav-text" />
            Un look favori revient environ un jour sur quatre. Il ne retire rien aux autres.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function HowTo({ entry, windowText }: { entry: CreatureEntry; windowText: string | null }) {
  const cr = entry.creature;
  const lines = entry.leaves.map(leafLine);
  const color = entry.rarity ? RARITIES[entry.rarity].color : undefined;
  if (entry.state === "locked") {
    return (
      <Card tone="mist" as="section" aria-label="Comment l'obtenir">
        <h2 className="font-display text-lg font-semibold">Une créature secrète</h2>
        <p className="mt-1 text-base text-ink-2">
          Elle se dévoilera d'elle-même au fil de ton parcours : un indice apparaît quand tu t'en approches. Pas de date limite.
        </p>
      </Card>
    );
  }
  return (
    <Card tone="solid" as="section" aria-label="Comment l'obtenir">
      <h2 className="font-display text-lg font-semibold">Comment l'obtenir</h2>
      {entry.inEgg ? (
        <p className="mt-1 text-base text-ink-2">Elle est dans ton œuf en ce moment. Continue de le réchauffer, il fera le reste.</p>
      ) : (
        <>
          <p className="mt-1 text-base font-bold" style={{ borderLeft: `4px solid ${color ?? "transparent"}`, paddingLeft: 10 }}>
            {cleanHint(entry.hint) ?? acquisitionText(cr)}
          </p>
          {lines.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-3">
              {lines.map((l, i) => (
                <li key={i}>
                  <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-bold">
                    <span>{l.text}</span>
                    {l.remaining ? <span className="text-ink-2">{l.remaining}</span> : <span className="text-mint-text">C'est fait</span>}
                  </div>
                  <MeterBar value={l.ratio} tone="lav" height={10} label={l.text} />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
      {entry.parentId && entry.hint && /\(après /.test(entry.hint) ? (
        <p className="mt-3 text-sm text-ink-2">Elle ne se réveille qu'après la créature qui la précède dans sa lignée.</p>
      ) : null}
      {windowText ? <p className="mt-3 rounded-2xl bg-lav-soft p-3 text-sm font-bold text-lav-text">{windowText}</p> : null}
      <p className="mt-3 text-sm text-ink-2">Pas de date limite. Tu peux y aller à ton rythme.</p>
    </Card>
  );
}
