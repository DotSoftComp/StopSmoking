"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BookHeart, Footprints, HeartPulse } from "lucide-react";
import type { StatInsight } from "@/engine";
import { useApp } from "@/store";
import { ChartCard } from "@/features/stats/ChartCard";
import { Card, Pill, Screen, Skeleton } from "@/ui";
import { useOutingStats } from "./hooks";
import { AnticipationChart, ComfortChart, HBars, WeeksChart } from "./OutingCharts";
import { BackLink } from "./parts";
import { ProgressRing } from "./ProgressRing";

function Insight({ i }: { i: StatInsight | null }) {
  if (!i) return null;
  return (
    <div className="mt-3 rounded-2xl bg-lav-soft p-3">
      <p className="font-display text-base font-semibold text-lav-text">{i.title}</p>
      <p className="text-sm font-bold leading-snug text-ink">{i.text}</p>
    </div>
  );
}

function SubTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-1 mt-4 font-display text-base font-semibold">{children}</h3>;
}

/** /outings/stats : des repères doux (jamais des notes), avec un état d'attente encourageant quand il y a peu de données. */
export function OutingStatsScreen() {
  const ready = useApp((s) => s.ready);
  const s = useOutingStats();
  if (!ready || !s) {
    return (
      <Screen title="Mes repères" tone="paper">
        <Skeleton shape="block" className="h-48" />
      </Screen>
    );
  }
  const none = s.attempted === 0 && s.episodes === 0 && s.carnet === 0;

  return (
    <Screen title="Mes repères" eyebrow="Des repères, pas des notes" tone="paper">
      <BackLink />
      <p className="mb-3 text-base font-bold text-ink-2">
        Ces graphiques te montrent ton chemin, sans jamais te juger. Ils parlent de ce que tu as tenté, pas de ce que tu « aurais dû » faire.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        <Pill tone="lavender" icon={<Footprints />}>
          {s.attempted} sortie{s.attempted > 1 ? "s" : ""} tentée{s.attempted > 1 ? "s" : ""} ou faite{s.attempted > 1 ? "s" : ""}
        </Pill>
        <Pill tone="mint" icon={<HeartPulse />}>
          {s.episodes} moment{s.episodes > 1 ? "s" : ""} noté{s.episodes > 1 ? "s" : ""}
        </Pill>
        <Pill tone="sun" icon={<BookHeart />}>
          {s.carnet} page{s.carnet > 1 ? "s" : ""} écrite{s.carnet > 1 ? "s" : ""}
        </Pill>
      </div>

      {none ? (
        <Card tone="solid" padding="lg" className="mb-4 text-center">
          <p className="font-display text-xl font-semibold">Les repères arrivent avec tes premières sorties</p>
          <p className="mt-1 text-base font-bold text-ink-2">Même une sortie tentée suffit pour commencer. Rien ne presse.</p>
          <Link href="/outings" className="btn3d btn3d--lavender mt-3 no-underline">
            Voir ma sortie du jour
          </Link>
        </Card>
      ) : null}

      <div className="flex flex-col gap-4">
        <ChartCard title="Mes sorties par semaine" subtitle="Tentées ou faites, elles comptent pareil" ready={s.attempted >= 1} progress={{ have: s.attempted, need: 1 }} waiting="Ta première sortie, même courte, fera apparaître ce graphique.">
          <WeeksChart weeks={s.weeks} />
          {s.duration.avgMin !== null ? (
            <p className="mt-2 text-sm font-bold text-ink-2">
              Durée moyenne dehors : {s.duration.avgMin} min (sur {s.duration.n} sorties).
            </p>
          ) : null}
        </ChartCard>

        <ChartCard title="Ma progression sur l'échelle" subtitle="Le niveau auquel tu te sens à l'aise" ready={s.progress.ready} progress={{ have: s.attempted, need: 3 }} waiting="Après trois sorties, je te montre comment ton niveau confortable évolue.">
          <div className="mb-2 flex items-center gap-3">
            <ProgressRing acquired={s.progress.acquired} total={s.progress.total} size={64} />
            <p className="text-sm font-bold text-ink-2">
              {s.progress.acquired} situation{s.progress.acquired > 1 ? "s" : ""} apprivoisée{s.progress.acquired > 1 ? "s" : ""} sur {s.progress.total}.{" "}
              {s.progress.comfort === null ? "" : `Niveau confortable : ${s.progress.comfort} sur 10.`}
            </p>
          </div>
          <ComfortChart series={s.progress.series} />
        </ChartCard>

        <ChartCard title="Prévu et vécu" subtitle="Ce que tu anticipais, ce qui s'est passé" ready={s.anticipation.ready} progress={{ have: s.anticipation.n, need: 5 }} waiting="Après 5 sorties avec ton anxiété prévue et ton pic, je te montre comment l'attente se compare à la réalité.">
          <AnticipationChart points={s.anticipation.points} avgBefore={s.anticipation.avgBefore} avgPeak={s.anticipation.avgPeak} />
          <Insight i={s.anticipation.insight} />
        </ChartCard>

        <ChartCard title="Ce qui m'aide" subtitle="Ce que tu notes le plus souvent" ready={s.helps.ready} progress={{ have: s.helps.total, need: 5 }} waiting="Quand tu auras noté ce qui aide 5 fois, tu le verras ici.">
          <HBars items={s.helps.items} title="Ce qui aide le plus" />
          <Insight i={s.helps.insight} />
        </ChartCard>

        <ChartCard title="Mes moments difficiles" subtitle="Quand, où, après quoi" ready={s.hours.ready} progress={{ have: s.episodes, need: 5 }} waiting="Après 5 moments notés, des repères apparaissent. Pour l'instant, c'est juste ton journal.">
          {s.triggers.items.length ? (
            <>
              <SubTitle>Ce que tu repères</SubTitle>
              <HBars items={s.triggers.items} title="Déclencheurs notés" unit="épisodes" />
              <Insight i={s.triggers.insight} />
            </>
          ) : null}
          {s.hours.items.length ? (
            <>
              <SubTitle>Moments de la journée</SubTitle>
              <HBars items={s.hours.items} title="Épisodes par moment de la journée" unit="épisodes" />
              <Insight i={s.hours.insight} />
            </>
          ) : null}
          {s.places.items.length ? (
            <>
              <SubTitle>Où</SubTitle>
              <HBars items={s.places.items} title="Épisodes par lieu" unit="épisodes" />
              <Insight i={s.places.insight} />
            </>
          ) : null}
        </ChartCard>

        <ChartCard
          title="Cigarettes et moments d'anxiété"
          subtitle="Un repère, jamais une cause"
          ready={s.tobacco.week.text !== null || s.tobacco.around.total > 0}
          waiting="Quand tu auras noté des cigarettes et des sorties, ce lien apparaîtra ici, avec douceur."
        >
          {s.tobacco.week.text ? <p className="text-base font-bold leading-snug">{s.tobacco.week.text}</p> : null}
          <Insight i={s.tobacco.range.insight} />
          {s.tobacco.around.total > 0 ? (
            <>
              <SubTitle>Autour de tes sorties</SubTitle>
              <HBars
                tone="mint"
                title="Cigarettes avant, pendant et après les sorties"
                unit="cigarettes"
                items={[
                  { id: "before", label: "Avant de partir", count: s.tobacco.around.before },
                  { id: "during", label: "Pendant", count: s.tobacco.around.during },
                  { id: "after", label: "Après le retour", count: s.tobacco.around.after },
                ]}
              />
              <Insight i={s.tobacco.around.insight} />
            </>
          ) : null}
          <p className="mt-3 text-xs font-bold text-ink-2">Ces chiffres rapprochent des heures, rien de plus. Ils ne disent pas qu&apos;une chose cause l&apos;autre, et ne remplacent pas l&apos;avis d&apos;un professionnel.</p>
        </ChartCard>
      </div>
    </Screen>
  );
}
