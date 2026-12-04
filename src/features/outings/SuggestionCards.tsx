"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Anchor, BookHeart, Footprints, Shuffle, Sprout, TrendingUp, Undo2, Wind } from "lucide-react";
import type { OutingSuggestion } from "@/engine";
import { Button3D, Card, cn, springSoft } from "@/ui";
import { DifficultyDots } from "./parts";

const LABEL_TONE: Record<OutingSuggestion["kind"], string> = {
  gentle: "bg-mint-soft text-mint-text",
  step: "bg-sun-soft text-sun-text",
  home: "bg-lav-soft text-lav-text",
};

function KindIcon({ s }: { s: OutingSuggestion }) {
  const size = 18;
  if (s.kind === "home") {
    if (s.homeId === "breath") return <Wind size={size} aria-hidden="true" />;
    if (s.homeId === "grounding") return <Anchor size={size} aria-hidden="true" />;
    return <BookHeart size={size} aria-hidden="true" />;
  }
  if (s.mode === "stretch") return <TrendingUp size={size} aria-hidden="true" />;
  if (s.mode === "down" || s.mode === "repeat") return <Undo2 size={size} aria-hidden="true" />;
  if (s.mode === "start") return <Sprout size={size} aria-hidden="true" />;
  return <Footprints size={size} aria-hidden="true" />;
}

export interface SuggestionCardProps {
  s: OutingSuggestion;
  index: number;
  onGo: (s: OutingSuggestion) => void;
  onAnother: (s: OutingSuggestion) => void;
}

/** Une carte de la sortie du jour : étiquette, titre, phrase douce, « J'essaie » et « Autre idée ». */
export function SuggestionCard({ s, index, onGo, onAnother }: SuggestionCardProps) {
  const isHome = s.kind === "home";
  const cta = s.kind === "home" ? (s.homeId === "carnet" ? "Écrire" : s.homeId === "breath" ? "Respirer" : "Commencer") : s.mode === "repeat" ? "La refaire" : "J'essaie";
  return (
    <motion.li initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springSoft, delay: Math.min(index, 3) * 0.06 }}>
      <Card tone="solid" padding="md" as="article" aria-label={`${s.label} : ${s.title}`}>
        <div className="flex items-center justify-between gap-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-sm font-semibold", LABEL_TONE[s.kind])}>
            <KindIcon s={s} />
            {s.label}
          </span>
          {s.difficulty !== undefined ? <DifficultyDots value={s.difficulty} /> : null}
        </div>
        <h3 className="mt-2 font-display text-xl font-semibold leading-tight">{s.title}</h3>
        <p className="mt-1 text-base font-bold leading-snug text-ink-2">{s.text}</p>
        {s.accompanied !== undefined && !isHome ? (
          <p className="mt-1 text-sm font-extrabold text-ink-2">{s.accompanied ? "Prévue accompagnée" : "Prévue seule"}</p>
        ) : null}
        <div className="mt-3 flex items-center gap-2">
          {s.homeId === "carnet" ? (
            <Link href="/outings/carnet" className="btn3d btn3d--lavender no-underline">
              {cta}
            </Link>
          ) : (
            <Button3D variant={s.kind === "home" ? "lavender" : "mint"} onClick={() => onGo(s)}>
              {cta}
            </Button3D>
          )}
          {s.alternatives > 0 ? (
            <Button3D variant="ghost" size="sm" icon={<Shuffle size={18} aria-hidden="true" />} onClick={() => onAnother(s)}>
              Autre idée
            </Button3D>
          ) : null}
        </div>
      </Card>
    </motion.li>
  );
}
