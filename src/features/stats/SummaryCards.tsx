"use client";

import { Coins, Flame, Leaf, Wind } from "lucide-react";
import type { StatsResult } from "@/engine";
import { Card, Counter, glyph } from "@/ui";

/** Quatre cartes de synthèse : cigarettes évitées, argent économisé, série, envies tenues. */
export function SummaryCards({ stats, baseline, packPrice }: { stats: StatsResult; baseline: number; packPrice: number }) {
  const { avoided, moneySaved, streak, cravings, breathing } = stats;
  return (
    <section aria-label="En un coup d'œil" className="grid grid-cols-2 gap-3">
      <Card tone="mint" padding="md">
        <Leaf size={20} className="text-mint-text" aria-hidden="true" />
        <Counter value={avoided} format={(v) => glyph(Math.round(v * 4) / 4)} className="mt-1 block font-display text-4xl font-bold leading-none" />
        <p className="mt-1 font-display text-base font-semibold">cigarettes évitées</p>
        <p className="text-xs font-bold text-ink-2">par rapport à tes {baseline} par jour</p>
      </Card>
      <Card tone="sun" padding="md">
        <Coins size={20} className="text-sun-text" aria-hidden="true" />
        {packPrice > 0 ? (
          <>
            <Counter value={moneySaved} decimals={2} suffix=" €" className="mt-1 block font-display text-4xl font-bold leading-none" />
            <p className="mt-1 font-display text-base font-semibold">économisés</p>
            <p className="text-xs font-bold text-ink-2">d'après ton paquet à {packPrice.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €</p>
          </>
        ) : (
          <>
            <p className="mt-1 font-display text-2xl font-bold leading-tight">Économies</p>
            <p className="text-xs font-bold text-ink-2">Indique le prix de ton paquet dans « Moi » pour les voir.</p>
          </>
        )}
      </Card>
      <Card tone="solid" padding="md">
        <Flame size={20} className="text-sun-text" aria-hidden="true" />
        <Counter value={streak.current} className="mt-1 block font-display text-4xl font-bold leading-none" />
        <p className="mt-1 font-display text-base font-semibold">jour{streak.current > 1 ? "s" : ""} de série</p>
        <p className="text-xs font-bold text-ink-2">Ta meilleure : {streak.best}</p>
      </Card>
      <Card tone="lavender" padding="md">
        <Wind size={20} className="text-lav-text" aria-hidden="true" />
        <p className="mt-1 font-display text-4xl font-bold leading-none tabular-nums">
          <Counter value={cravings.resisted} />
          <span className="text-xl font-semibold text-ink-2"> / {cravings.total}</span>
        </p>
        <p className="mt-1 font-display text-base font-semibold">envies tenues</p>
        <p className="text-xs font-bold text-ink-2">
          {breathing.sessions} séance{breathing.sessions > 1 ? "s" : ""} de respiration
        </p>
      </Card>
    </section>
  );
}
