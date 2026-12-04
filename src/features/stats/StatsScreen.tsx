"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen } from "lucide-react";
import { pricePerCigarette } from "@/engine";
import type { StatsRange } from "@/engine";
import { selectDay, useApp, useInsights, useStats } from "@/store";
import { Button3D, Card, EmptyState, Screen, Skeleton } from "@/ui";
import { Souffle } from "@/art";
import { ChartCard } from "./ChartCard";
import { CurveChart } from "./CurveChart";
import { HoursChart } from "./HoursChart";
import { MorningChart } from "./MorningChart";
import { Milestones } from "./Milestones";
import { SavingsChart } from "./SavingsChart";
import type { SavingsPoint } from "./SavingsChart";
import { Segmented } from "./Segmented";
import { SummaryCards } from "./SummaryCards";
import { WhySection } from "./WhySection";
import { fmt0, fmt1, fmt2, fmtAuto } from "./chart";

type Period = "7d" | "30d" | "all";

const OPTIONS: ReadonlyArray<{ value: Period; label: string }> = [
  { value: "7d", label: "7 jours" },
  { value: "30d", label: "30 jours" },
  { value: "all", label: "Tout" },
];
const RANGE_LABEL: Record<Period, string> = { "7d": "7 derniers jours", "30d": "30 derniers jours", all: "depuis le début" };

/** /stats : synthèse en haut, graphiques en dessous, états d'attente encourageants quand il y a peu de données. */
export function StatsScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<Period>("30d");
  const range: StatsRange = period;
  const stats = useStats(range);
  const why = useInsights(range);
  const profile = useApp((s) => s.profile);
  const rev = useApp((s) => s.rev);

  const savings = useMemo<SavingsPoint[]>(() => {
    if (!stats || !profile) return [];
    const state = useApp.getState();
    const price = pricePerCigarette(profile);
    let cig = 0;
    return stats.curve.map((c) => {
      const complete = c.dayKey < stats.to || selectDay(state, c.dayKey)?.status === "clos";
      if (c.followed && !c.off && c.count !== null && complete) cig += Math.max(0, profile.baseline - c.count);
      return { dayKey: c.dayKey, cig, money: Math.round(cig * price * 100) / 100 };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, profile, rev]);

  // Lien d'ancre (/stats#pourquoi depuis l'accueil) : la zone qui défile est interne, on y amène la section.
  const ready = !!stats && !!why;
  useEffect(() => {
    if (!ready) return;
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }), 350);
    return () => window.clearTimeout(t);
  }, [ready]);

  const journalButton = (
    <Button3D size="sm" variant="ghost" icon={<BookOpen size={18} />} onClick={() => router.push("/journal")}>
      Journal
    </Button3D>
  );

  if (!stats || !profile) {
    return (
      <Screen title="Stats" eyebrow="Ton chemin" tone="paper">
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton shape="block" className="h-12" />
          <Skeleton shape="block" className="h-40" />
          <Skeleton shape="block" className="h-56" />
        </div>
      </Screen>
    );
  }

  const followedPts = stats.curve.filter((c) => c.count !== null).length;
  const hasMoney = profile.packPrice > 0 && profile.packSize > 0;
  const lastSavings = savings[savings.length - 1];
  const savingsReady = !!lastSavings && lastSavings.cig > 0 && savings.length >= 2;
  const morningReady = stats.firstMorning.series.length >= 3 && stats.firstMorning.averageMin !== null;
  const startHour = Math.floor(profile.cutoffMin / 60);

  const veryEarly = stats.daysFollowed < 2 && stats.totalSmoked < 3;

  return (
    <Screen title="Stats" eyebrow="Ton chemin" tone="paper" right={journalButton}>
      <Segmented label="Période" value={period} options={OPTIONS} onChange={setPeriod} />

      {veryEarly ? (
        <div className="mt-4 flex flex-col gap-4">
          <Card tone="mint" padding="lg">
            <EmptyState
              className="!px-0 !py-2"
              mood="happy"
              art={<div className="w-36"><Souffle mood="happy" label="Souffle t'encourage" /></div>}
              title="Ta courbe se dessine bientôt"
              description="Note quelques jours et Souffle trace ici ton chemin : tes heures sensibles, ce que tu économises, ton rythme au réveil."
              action={
                <Button3D icon={<BookOpen size={20} />} onClick={() => router.push("/journal")}>
                  Ouvrir le journal
                </Button3D>
              }
            />
            <p className="mt-1 text-center text-sm font-bold text-ink-2">3 jours notés suffisent pour voir la courbe.</p>
          </Card>
          <ChartCard title="Séries et repères" ready>
            <Milestones streak={stats.streak} milestones={stats.milestones} disclaimer={stats.disclaimer} />
          </ChartCard>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <SummaryCards stats={stats} baseline={profile.baseline} packPrice={profile.packPrice} />

          <ChartCard
            title="Réel contre plan"
            subtitle={`Cigarettes par jour, ${RANGE_LABEL[period]}`}
            ready={followedPts >= 3}
            progress={{ have: followedPts, need: 3 }}
            waiting="La courbe apparaît dès 3 jours notés. Chaque jour noté, même une journée sans cigarette, compte."
          >
            <CurveChart curve={stats.curve} rangeLabel={RANGE_LABEL[period]} />
          </ChartCard>

          <ChartCard
            title="Tes heures sensibles"
            subtitle="À quelles heures tu fumes le plus"
            ready={stats.totalSmoked >= 6}
            progress={{ have: stats.totalSmoked, need: 6 }}
            waiting="Quelques cigarettes de plus notées, et Souffle te montre tes moments à risque."
          >
            <HoursChart byHour={stats.byHour} startHour={startHour} total={stats.totalSmoked} />
          </ChartCard>

          {why ? <WhySection why={why} rangeLabel={RANGE_LABEL[period]} /> : null}

          <ChartCard
            title={hasMoney ? "Ta cagnotte" : "Cigarettes évitées"}
            subtitle={hasMoney ? `${fmtAuto(lastSavings?.cig ?? 0)} cigarettes évitées = ${fmt2(lastSavings?.money ?? 0)} € gardés` : "Cumul par rapport à ta consommation de départ"}
            ready={savingsReady}
            waiting={
              stats.avoided > 0
                ? "Encore un peu de recul et la courbe de ce que tu gardes apparaît."
                : `Chaque cigarette en moins que tes ${profile.baseline} du départ se transforme ici ${hasMoney ? "en euros" : "en cigarettes évitées"}.`
            }
          >
            <SavingsChart points={savings} useMoney={hasMoney} />
          </ChartCard>

          <ChartCard
            title="Première cigarette du matin"
            subtitle="Combien de temps tu patientes après le réveil"
            ready={morningReady}
            progress={{ have: stats.firstMorning.series.length, need: 3 }}
            waiting="Avec 3 matins notés, on voit si tu patientes un peu plus longtemps. Chaque minute gagnée compte."
          >
            {morningReady ? <MorningChart series={stats.firstMorning.series} from={stats.from} to={stats.to} average={stats.firstMorning.averageMin ?? 0} declared={profile.firstDelay} /> : null}
          </ChartCard>

          <ChartCard title="Séries et repères" ready>
            <Milestones streak={stats.streak} milestones={stats.milestones} disclaimer={stats.disclaimer} />
          </ChartCard>

          <Card as="section" tone="mist" padding="md" aria-label="En chiffres">
            <h2 className="font-display text-xl font-semibold">En chiffres</h2>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <Fact label="Cigarettes notées" value={fmtAuto(stats.totalSmoked)} />
              <Fact label="Moyenne par jour" value={stats.averagePerDay === null ? "-" : fmt1(stats.averagePerDay)} />
              <Fact label="Jours suivis" value={fmt0(stats.daysFollowed)} />
              <Fact label="Jours off" value={fmt0(stats.daysOff)} />
              <Fact label="Bilans du soir" value={fmt0(stats.reviews)} />
              <Fact label="Respiration" value={`${fmt0(stats.breathing.minutes)} min`} />
            </dl>
          </Card>
        </div>
      )}
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-extrabold uppercase tracking-wider text-ink-2">{label}</dt>
      <dd className="font-display text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
