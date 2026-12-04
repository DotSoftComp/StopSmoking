"use client";

import { useMemo, useState } from "react";
import { Dices, Pin, PinOff, RotateCcw, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Souffle } from "@/art";
import { useApp, useSouffle } from "@/store";
import type { CollectionView } from "@/store";
import { Button3D, Card, Pill, RarityChip, TypeChip, cn, haptics, springBouncy, toast } from "@/ui";
import { SLOT_ORDER } from "./format";
import type { Slot } from "./format";
import { NO_OUTFIT, OutfitPicker } from "./OutfitPicker";
import type { Worn } from "./OutfitPicker";
import { useOutfitLeaves } from "./useOutfitProgress";

/** Garde-robe : habiller une créature avec les tenues débloquées, voir celles qui restent à gagner, enregistrer le look. */
export function WardrobeTab({ col }: { col: CollectionView }) {
  const sv = useSouffle();
  const leaves = useOutfitLeaves();
  const ownedCreatures = useMemo(() => col.creatures.filter((c) => c.owned), [col.creatures]);

  const today = sv?.look;
  const wornToday: Worn = today ? { hat: today.hat, face: today.face, neck: today.neck, held: today.held } : NO_OUTFIT;
  const [formId, setFormId] = useState<string>(today?.form.creatureId ?? "base");
  const [worn, setWorn] = useState<Worn>(wornToday);

  const entry = ownedCreatures.find((c) => c.id === formId) ?? ownedCreatures[0];
  const id = entry?.id ?? "base";
  const lookNow = { form: { creatureId: id, level: entry?.stage ?? 1 }, ...worn };
  const fav = sv?.favorite ?? null;
  const same = (a: Worn, b: Worn) => SLOT_ORDER.every((s) => a[s] === b[s]);
  const isFav = !!fav && fav.form.creatureId === id && same(worn, { hat: fav.hat, face: fav.face, neck: fav.neck, held: fav.held });
  const isToday = !!today && today.form.creatureId === id && same(worn, wornToday);

  const wear = (slot: Slot, outfitId: string) => setWorn((w) => ({ ...w, [slot]: outfitId }));

  const surprise = () => {
    haptics.soft();
    const next: Worn = { ...NO_OUTFIT };
    for (const s of SLOT_ORDER) {
      const mine = col.outfits.filter((o) => o.owned && o.slot === s);
      next[s] = mine.length > 0 && Math.random() < 0.65 ? mine[Math.floor(Math.random() * mine.length)].id : "none";
    }
    setWorn(next);
  };

  const putToday = () => {
    try {
      useApp.getState().setTodayLook(lookNow);
      toast({ message: "Voilà ton Souffle d'aujourd'hui !", tone: "success" });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Impossible de changer le look.");
    }
  };
  const pin = () => {
    try {
      if (isFav) {
        useApp.getState().unpinLook();
        toast("Look favori retiré.");
      } else {
        useApp.getState().pinLook(lookNow);
        toast({ message: "Look favori enregistré.", tone: "success" });
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Impossible d'enregistrer ce look.");
    }
  };

  if (!entry) return null;
  const cr = entry.creature;

  return (
    <div className="flex flex-col gap-4">
      <Card tone="glass" padding="lg" as="section" aria-label="Aperçu en direct">
        <div className="flex flex-col items-center gap-1">
          <motion.div key={`${id}`} initial={{ scale: 0.9, y: 6 }} animate={{ scale: 1, y: 0 }} transition={springBouncy}>
            <Souffle
              form={id}
              mood={sv?.mood ?? cr.visual.expression}
              hat={worn.hat}
              face={worn.face}
              neck={worn.neck}
              held={worn.held}
              size={210}
              label={`${entry.displayName ?? "Souffle"} habillé`}
            />
          </motion.div>
          <p className="font-display text-2xl font-bold leading-tight">{entry.displayName}</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {entry.type ? <TypeChip type={entry.type} /> : null}
            {entry.rarity ? <RarityChip rarity={entry.rarity} /> : null}
            {isToday ? <Pill tone="sun" icon={<Sparkles />}>Look du jour</Pill> : null}
            {isFav ? <Pill tone="lavender" icon={<Pin />}>Favori</Pill> : null}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-3">
          <Button3D size="sm" variant="ghost" block icon={<Dices size={18} />} onClick={surprise}>
            Surprise
          </Button3D>
          <Button3D size="sm" variant="ghost" block icon={<RotateCcw size={18} />} onClick={() => { setFormId(today?.form.creatureId ?? "base"); setWorn(wornToday); }}>
            Look du jour
          </Button3D>
        </div>
      </Card>

      <section aria-label="Choisir la créature">
        <h2 className="mb-2 font-display text-lg font-semibold">Qui habiller ?</h2>
        <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
          {ownedCreatures.map((c) => (
            <li key={c.id} className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  haptics.select();
                  setFormId(c.id);
                }}
                aria-pressed={c.id === id}
                aria-label={c.displayName ?? c.id}
                className={cn(
                  "tap-none flex h-[72px] w-[72px] items-center justify-center rounded-2xl border-2 bg-surface shadow-card transition-transform duration-200 ease-spring active:scale-90",
                  c.id === id ? "border-mint-d bg-mint-soft" : "border-transparent",
                )}
              >
                <Souffle form={c.id} mood={c.creature.visual.expression} size={56} animated={false} label={false} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Card tone="solid" as="section" aria-label="Les tenues">
        <h2 className="mb-3 font-display text-lg font-semibold">Les tenues</h2>
        <OutfitPicker outfits={col.outfits} worn={worn} onWear={wear} leaves={leaves} idBase="wardrobe" />
        <p className="mt-3 text-sm text-ink-2">
          {col.outfitsOwned} tenue{col.outfitsOwned > 1 ? "s" : ""} possédée{col.outfitsOwned > 1 ? "s" : ""} sur {col.outfits.length}. Un look ne se perd jamais.
        </p>
      </Card>

      <div className="flex flex-col gap-1.5">
        <Button3D size="lg" block icon={<Sparkles size={20} />} onClick={putToday} haptic="success" disabled={isToday}>
          {isToday ? "C'est ton look du jour" : "La mettre aujourd'hui"}
        </Button3D>
        <Button3D variant={isFav ? "ghost" : "sun"} block icon={isFav ? <PinOff size={20} /> : <Pin size={20} />} onClick={pin}>
          {isFav ? "Retirer le look favori" : "Enregistrer comme look favori"}
        </Button3D>
      </div>
    </div>
  );
}
