"use client";

import { useState } from "react";
import { Check, Flame, History } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Souffle } from "@/art";
import { StoreError, useApp } from "@/store";
import type { CollectionView, CreatureEntry } from "@/store";
import { Button3D, Card, Pill, TYPE_COLORS, haptics, springBouncy, springSnappy, toast } from "@/ui";
import { EggArt } from "@/ui/EggArt";
import { MeterBar } from "@/ui/MeterBar";
import { SLOT_LABEL } from "./format";

const TIER_LABEL: Record<string, string> = { tutorial: "Œuf de départ", speckled: "Œuf tacheté", iridescent: "Œuf irisé" };
const OUTFIT_TINT = "#FFC53D";

function warmth(ratio: number): string {
  if (ratio >= 1) return "Prêt";
  if (ratio >= 0.85) return "Brûlant";
  if (ratio >= 0.5) return "Chaud";
  if (ratio >= 0.2) return "Tiède";
  return "Frais";
}
function cracksOf(ratio: number): 0 | 1 | 2 | 3 {
  if (ratio >= 1) return 3;
  if (ratio >= 0.85) return 2;
  if (ratio >= 0.6) return 1;
  return 0;
}

interface Props {
  egg: CollectionView["egg"];
  creatures: CreatureEntry[];
  onHistory: () => void;
}

/** Le Nid : choix des trois œufs, couvaison (chaleur, indices), œuf prêt à toucher, nid au repos. */
export function EggCard({ egg, creatures, onHistory }: Props) {
  return (
    <Card tone="sun" padding="lg" aria-label="Le nid" as="section" className="relative overflow-hidden">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-sun-text">Le nid</p>
          <h2 className="font-display text-xl font-bold leading-tight">
            {egg.phase === "choose"
              ? "Choisis ton prochain œuf"
              : egg.phase === "ready"
                ? "Il bouge !"
                : egg.phase === "incubating"
                  ? "Ton œuf se réchauffe"
                  : "Le nid se repose"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onHistory}
          aria-label="Mon histoire en créatures"
          className="tap-none -mr-2 -mt-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-sun-text hover:bg-sun/20"
        >
          <History size={22} aria-hidden="true" />
        </button>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={egg.phase}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={springSnappy}
        >
          {egg.phase === "choose" ? <Choose egg={egg} /> : null}
          {egg.phase === "incubating" ? <Incubating egg={egg} creatures={creatures} /> : null}
          {egg.phase === "ready" ? <Ready egg={egg} /> : null}
          {egg.phase === "resting" || egg.phase === "none" ? <Resting /> : null}
        </motion.div>
      </AnimatePresence>
    </Card>
  );
}

function Choose({ egg }: { egg: CollectionView["egg"] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      useApp.getState().chooseEgg(id);
      haptics.success();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de choisir cet œuf.");
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="mb-3 text-sm text-ink-2">Chaque œuf porte la couleur d'un type. Ce qui se cache dedans reste une surprise.</p>
      <div role="radiogroup" aria-label="Les trois œufs proposés" className="grid grid-cols-3 gap-2">
        {egg.offers.map((o, i) => {
          const outfit = o.kind === "outfit";
          const color = outfit ? OUTFIT_TINT : (TYPE_COLORS[o.type ?? ""] ?? "#2EC4A6");
          const selected = picked === o.id;
          const title = outfit ? "Tenue" : (o.type ?? "Mystère");
          const sub = outfit && o.slot ? SLOT_LABEL[o.slot] : (TIER_LABEL[o.tier] ?? "Œuf");
          return (
            <motion.button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${title}, ${sub}`}
              onClick={() => {
                haptics.select();
                setPicked(o.id);
              }}
              initial={{ opacity: 0, y: 18, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: selected ? 1.05 : 1 }}
              transition={{ ...springBouncy, delay: i * 0.06 }}
              whileTap={{ scale: 0.94 }}
              className="tap-none flex min-h-[44px] flex-col items-center rounded-[20px] border-2 bg-surface px-1.5 pb-2 pt-3 text-center shadow-card"
              style={{ borderColor: selected ? color : "transparent", boxShadow: selected ? `0 0 0 3px ${color}55` : undefined }}
            >
              <EggArt size={54} tint={color} heat={selected ? 0.4 : 0.1} animated={selected} label={false} />
              <span className="mt-1.5 flex items-center gap-1 font-display text-sm font-semibold leading-tight">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: color }} />
                {title}
              </span>
              <span className="text-[0.6875rem] font-bold text-ink-2">{sub}</span>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <Button3D variant="sun" size="lg" block disabled={!picked || busy} onClick={() => picked && go(picked)} haptic="success">
          Couver cet œuf
        </Button3D>
        <Button3D variant="ghost" size="sm" block disabled={busy} onClick={() => go("auto")}>
          Laisser Souffle choisir
        </Button3D>
      </div>
    </div>
  );
}

function Incubating({ egg, creatures }: { egg: CollectionView["egg"]; creatures: CreatureEntry[] }) {
  const cur = egg.current;
  if (!cur) return null;
  const inside = creatures.find((c) => c.inEgg);
  const outfitEgg = cur.kind === "outfit";
  const tint = egg.revealType ? (TYPE_COLORS[egg.revealType] ?? "#2EC4A6") : "#2EC4A6";
  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <EggArt size={92} heat={cur.ratio} cracks={cracksOf(cur.ratio)} tint={tint} label={`Œuf à ${Math.round(cur.ratio * 100)} % de chaleur`} />
          {inside && egg.reveal !== "none" ? (
            <span className="absolute -bottom-1 -right-3 rounded-full bg-surface/90 p-0.5 shadow-card">
              <Souffle form={inside.id} locked size={40} animated={false} label={false} />
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-bold leading-none">
            {warmth(cur.ratio)} <span className="text-base font-semibold text-ink-2">· {cur.heat} sur {cur.cost}</span>
          </p>
          <MeterBar value={cur.ratio} tone="sun" height={12} className="mt-2" label={`Chaleur de l'œuf : ${cur.heat} sur ${cur.cost}`} />
          <p className="mt-2 text-sm text-ink-2">
            {outfitEgg
              ? "Une tenue se cache dans cet œuf."
              : egg.reveal === "name" && egg.partialName
                ? `Quelqu'un se dessine : « ${egg.partialName} »`
                : egg.reveal === "silhouette"
                  ? `Une silhouette de type ${egg.revealType} apparaît sous la coquille.`
                  : "Rien ne presse : l'œuf ne refroidit jamais."}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-surface/70 p-3">
        <div className="mb-1.5 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold">Ce qui le réchauffe aujourd'hui</h3>
          <Pill tone="sun" icon={<Flame />}>
            {egg.heatToday} / {egg.heatCap}
          </Pill>
        </div>
        <ul className="flex flex-col">
          {egg.gestures.map((g) => (
            <li key={g.id} className="flex min-h-[36px] items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className={g.done ? "flex h-5 w-5 items-center justify-center rounded-full bg-mint text-mint-ink" : "h-5 w-5 rounded-full border-2 border-line"}
              >
                {g.done ? <Check size={13} strokeWidth={3.5} /> : null}
              </span>
              <span className={g.done ? "flex-1 text-ink-2 line-through decoration-ink-2/40" : "flex-1 font-bold"}>{g.label}</span>
              <span className="font-display text-sm font-semibold text-sun-text">
                {g.done ? "fait" : `+${g.heat}`}
                <span className="sr-only"> de chaleur</span>
              </span>
            </li>
          ))}
        </ul>
        {egg.carry > 0 ? <p className="mt-1 text-xs text-ink-2">Chaleur gardée au chaud pour le suivant : {egg.carry}</p> : null}
      </div>
    </div>
  );
}

function Ready({ egg }: { egg: CollectionView["egg"] }) {
  const [busy, setBusy] = useState(false);
  const tint = egg.revealType ? (TYPE_COLORS[egg.revealType] ?? "#2EC4A6") : "#2EC4A6";
  const touch = () => {
    if (busy) return;
    setBusy(true);
    // Une petite secousse avant l'éclosion : la cérémonie plein écran est gérée ailleurs (file des célébrations).
    window.setTimeout(() => {
      try {
        useApp.getState().hatch();
        haptics.success();
      } catch (e) {
        toast(e instanceof StoreError ? e.message : "L'œuf n'est pas encore prêt.");
        setBusy(false);
      }
    }, 420);
  };
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <motion.button
        type="button"
        onClick={touch}
        aria-label="Toucher l'œuf pour le faire éclore"
        animate={busy ? { rotate: [0, -9, 9, -7, 7, 0], scale: [1, 1.06, 1.1] } : undefined}
        transition={busy ? { duration: 0.42 } : undefined}
        whileTap={{ scale: 0.94 }}
        className="tap-none rounded-full p-2"
      >
        <EggArt size={132} heat={1} cracks={3} glow tint={tint} label={false} />
      </motion.button>
      <p className="max-w-[18rem] text-sm text-ink-2">Quelque chose bouge dans l'œuf. Tu l'as bien couvé. Il attend autant que tu veux.</p>
      <Button3D variant="sun" size="lg" block loading={busy} onClick={touch} haptic="success">
        Toucher l'œuf
      </Button3D>
    </div>
  );
}

function Resting() {
  return (
    <div className="flex items-center gap-4">
      <Souffle mood="sleepy" size={96} label={false} />
      <p className="text-sm text-ink-2">
        Plus d'œuf pour l'instant : tu as presque tout trouvé. Le nid se repose, de nouvelles créatures arrivent bientôt.
      </p>
    </div>
  );
}
