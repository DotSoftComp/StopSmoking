"use client";

import { useState } from "react";
import { Pin, PinOff, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Souffle } from "@/art";
import { CREATURES_BY_ID, OUTFITS_BY_ID } from "@/data";
import { useApp, useSouffle } from "@/store";
import type { SouffleView } from "@/store";
import type { SouffleLook } from "@/engine";
import { Button3D, Card, Pill, RarityChip, Sheet, TypeChip, haptics, riseIn, springBouncy, toast } from "@/ui";
import { cap, frDateLong, frWeekday, plural } from "./format";

function describeLook(look: SouffleLook): string {
  const cr = CREATURES_BY_ID[look.form.creatureId];
  const parts = [look.hat, look.face, look.neck, look.held].filter((x) => x !== "none").map((x) => OUTFITS_BY_ID[x]?.name?.toLowerCase());
  return `${cr?.name ?? "Souffle"}${parts.length ? `, avec ${parts.join(", ")}` : ""}`;
}

function sameLook(a: SouffleLook | null, b: SouffleLook): boolean {
  return !!a && a.form.creatureId === b.form.creatureId && a.hat === b.hat && a.face === b.face && a.neck === b.neck && a.held === b.held;
}

function LookArt({ look, size, mood }: { look: SouffleLook; size: number; mood?: SouffleView["mood"] }) {
  return (
    <Souffle
      form={look.form.creatureId}
      hat={look.hat}
      face={look.face}
      neck={look.neck}
      held={look.held}
      mood={mood ?? CREATURES_BY_ID[look.form.creatureId]?.visual.expression ?? "happy"}
      size={size}
      animated={mood !== undefined}
      label={describeLook(look)}
    />
  );
}

/** Souffle du jour : la forme et la tenue d'aujourd'hui, le look favori, l'aperçu (non garanti) des 7 prochains jours. */
export function TodayTab() {
  const sv = useSouffle();
  const [pick, setPick] = useState<SouffleView["preview"][number] | null>(null);
  if (!sv) return null;
  const cr = sv.creature;
  const favToday = sameLook(sv.favorite, sv.look);

  const pin = (look: SouffleLook) => {
    try {
      useApp.getState().pinLook(look);
      toast({ message: "Look favori épinglé. Il reviendra de temps en temps.", tone: "success" });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Impossible d'épingler ce look.");
    }
  };
  const unpin = () => {
    useApp.getState().unpinLook();
    toast("Look favori retiré.");
  };

  return (
    <div className="flex flex-col gap-4">
      <Card tone="glass" padding="lg" as="section" aria-label="Ton Souffle du jour" className="text-center">
        <p className="text-xs font-extrabold uppercase tracking-widest text-ink-2">{cap(frDateLong(sv.dayKey))}</p>
        <motion.div initial={{ scale: 0.85, rotate: -4, y: 10 }} animate={{ scale: 1, rotate: 0, y: 0 }} transition={springBouncy} className="flex justify-center py-1">
          <LookArt look={sv.look} size={220} mood={sv.mood} />
        </motion.div>
        <h2 className="font-display text-2xl font-bold">{cr.name}</h2>
        <div className="mt-1.5 flex flex-wrap justify-center gap-1.5">
          <TypeChip type={cr.type} />
          <RarityChip rarity={cr.rarity} />
          {favToday ? (
            <Pill tone="lavender" icon={<Pin />}>
              Favori
            </Pill>
          ) : null}
        </div>
        <p className="mx-auto mt-2 max-w-xs text-base text-ink-2">« {cr.flavor} »</p>
        {sv.companionDays > 0 ? (
          <p className="mt-1 text-sm text-ink-2">Elle t'accompagne depuis {plural(sv.companionDays, "jour", "jours")}.</p>
        ) : null}
        <div className="mx-auto mt-3 max-w-xs">
          {favToday ? (
            <Button3D variant="ghost" block icon={<PinOff size={20} />} onClick={unpin}>
              Retirer des favoris
            </Button3D>
          ) : (
            <Button3D variant="sun" block icon={<Pin size={20} />} onClick={() => pin(sv.look)}>
              Épingler ce look
            </Button3D>
          )}
        </div>
      </Card>

      <p className="rounded-2xl bg-surface/70 p-3 text-sm text-ink-2">
        Chaque jour, Souffle prend une forme et une tenue parmi ce que tu as débloqué. Elles restent les mêmes toute la journée, et la prochaine bascule suit
        ta fin de journée, pas minuit.
      </p>

      {sv.favorite && !favToday ? (
        <Card tone="lavender" as="section" aria-label="Look favori" padding="md">
          <div className="flex items-center gap-3">
            <LookArt look={sv.favorite} size={84} />
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-semibold">Ton look favori</p>
              <p className="line-clamp-2 text-sm text-ink-2">{describeLook(sv.favorite)}</p>
            </div>
            <Button3D size="sm" variant="ghost" onClick={unpin} aria-label="Retirer le look favori" icon={<PinOff size={18} />} />
          </div>
        </Card>
      ) : null}

      <section aria-label="Les 7 prochains jours">
        <h2 className="mb-1 font-display text-lg font-semibold">Les 7 prochains jours</h2>
        <p className="mb-2 text-sm text-onsky-2">Un aperçu, pas une promesse : il peut changer quand tu débloques quelque chose. Touche un jour pour épingler son look.</p>
        <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-3">
          {sv.preview.map((p, i) => (
            <motion.li key={p.dayKey} variants={riseIn} custom={i} initial="hidden" animate="show" className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  haptics.select();
                  setPick(p);
                }}
                aria-label={`${cap(frDateLong(p.dayKey))} : ${describeLook(p.look)}`}
                className="tap-none flex w-[104px] flex-col items-center rounded-[22px] bg-surface px-2 pb-2.5 pt-2 shadow-card transition-transform duration-200 ease-spring active:scale-95"
              >
                <span className="font-display text-xs font-bold uppercase tracking-wide text-ink-2">{i === 0 ? "Demain" : frWeekday(p.dayKey)}</span>
                <LookArt look={p.look} size={78} />
                <span className="mt-0.5 line-clamp-1 w-full text-center font-display text-xs font-semibold">{CREATURES_BY_ID[p.look.form.creatureId]?.name}</span>
              </button>
            </motion.li>
          ))}
        </ul>
      </section>

      <Sheet open={!!pick} onClose={() => setPick(null)} title={pick ? cap(frDateLong(pick.dayKey)) : "Aperçu"}>
        {pick ? (
          <div className="flex flex-col items-center gap-2 text-center">
            <LookArt look={pick.look} size={200} />
            <p className="font-display text-xl font-bold">{CREATURES_BY_ID[pick.look.form.creatureId]?.name}</p>
            <p className="text-sm text-ink-2">{describeLook(pick.look)}</p>
            <p className="text-sm text-ink-2">Aperçu non garanti : il peut changer d'ici là.</p>
            <div className="mt-2 w-full">
              {sameLook(sv.favorite, pick.look) ? (
                <Button3D variant="ghost" block icon={<PinOff size={20} />} onClick={() => { unpin(); setPick(null); }}>
                  Retirer des favoris
                </Button3D>
              ) : (
                <Button3D variant="sun" block icon={<Sparkles size={20} />} onClick={() => { pin(pick.look); setPick(null); }}>
                  Épingler ce look
                </Button3D>
              )}
            </div>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
