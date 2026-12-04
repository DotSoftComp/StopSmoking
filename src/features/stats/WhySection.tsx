"use client";

import Link from "next/link";
import { Lightbulb, Sparkles } from "lucide-react";
import type { Insight, InsightsResult } from "@/engine";
import { Souffle } from "@/art";
import { Card, ProgressDots, cn } from "@/ui";
import { ChartCard } from "./ChartCard";
import { TriggersChart } from "./TriggersChart";
import { AutomaticChart, EmotionIntensityChart, HeatChart } from "./WhyCharts";

/** Une carte de constat : un chiffre clé, un titre, une phrase prudente. */
function InsightCard({ insight }: { insight: Insight }) {
  const good = insight.tone === "good";
  return (
    <Card as="li" tone={good ? "mint" : "lavender"} padding="md" className="flex items-start gap-3">
      <div className={cn("flex min-w-[4.5rem] max-w-[6.5rem] shrink-0 flex-col items-center rounded-2xl bg-surface/80 px-2 py-2 text-center", good ? "text-mint-text" : "text-lav-text")}>
        <span className="font-display text-xl font-bold leading-tight">{insight.figure}</span>
      </div>
      <div className="min-w-0">
        <h3 className="font-display text-base font-semibold leading-snug">{insight.title}</h3>
        <p className="mt-0.5 text-sm font-bold leading-snug text-ink-2">{insight.text}</p>
      </div>
    </Card>
  );
}

/** Section « Pourquoi je fume » de l'écran Stats : constats prudents, graphiques lisibles, idées. */
export function WhySection({ why, rangeLabel }: { why: InsightsResult; rangeLabel: string }) {
  const { charts } = why;
  const triggerSum = charts.triggers.reduce((a, t) => a + t.count, 0);
  const heatReady = why.charts.heatTrigger.rows.length > 0 || why.charts.heatEmotion.rows.length > 0;
  const waiting = why.state === "waiting";
  const autoTotal = charts.automatic.buckets.reduce((a, b) => a + b.automatic, 0);
  const emoReady = charts.emotionIntensity.length > 0;

  return (
    <section id="pourquoi" aria-labelledby="pourquoi-t" className="flex scroll-mt-4 flex-col gap-4">
      <div>
        <h2 id="pourquoi-t" className="font-display text-2xl font-bold">
          Pourquoi je fume
        </h2>
        <p className="text-sm font-bold text-ink-2">Ce que tes cigarettes racontent, {rangeLabel}. Des pistes, jamais des verdicts.</p>
      </div>

      {waiting ? (
        <Card tone="mint" padding="md">
          <div className="flex items-center gap-3">
            <div className="w-20 shrink-0">
              <Souffle mood="happy" animated={false} label={false} />
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold leading-snug">Souffle apprend à te connaître</p>
              <p className="mt-0.5 text-sm font-bold text-ink-2">
                Après « J&apos;ai fumé », touche ce qui l&apos;a déclenchée, ou « Plus de détails » (ce que tu ressens, où, avec qui). Avec {why.need} cigarettes détaillées, les premières pistes apparaissent.
              </p>
            </div>
          </div>
          <div className="mt-3">
            <ProgressDots total={why.need} used={Math.min(why.detailed, why.need)} size="sm" showNext={false} className="!justify-start" label={`${Math.min(why.detailed, why.need)} cigarettes détaillées sur ${why.need}`} />
            <p className="mt-1 text-xs font-bold text-ink-2">
              {why.detailed} sur {why.need}{" "}détaillées. Rien n&apos;est obligatoire : chaque détail aide, c&apos;est tout.
            </p>
          </div>
        </Card>
      ) : why.items.length > 0 ? (
        <ul className="flex flex-col gap-3" aria-label="Constats">
          {why.items.map((it) => (
            <InsightCard key={it.id} insight={it} />
          ))}
        </ul>
      ) : (
        <Card tone="mist" padding="md" className="flex items-start gap-3">
          <Sparkles size={22} className="mt-0.5 shrink-0 text-lav-text" aria-hidden="true" />
          <p className="text-sm font-bold leading-snug text-ink-2">
            Pas de tendance nette pour l&apos;instant : tes cigarettes se répartissent sans motif qui domine vraiment. C&apos;est normal, et ça peut changer en continuant à noter. Souffle n&apos;affirme rien sans au moins 5 cas qui se ressemblent.
          </p>
        </Card>
      )}

      {why.alternatives.length > 0 ? (
        <Card as="section" tone="sun" padding="md" aria-label="Des idées pour ces moments">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
            <Lightbulb size={20} className="text-sun-text" aria-hidden="true" /> Des idées pour ces moments
          </h3>
          <ul className="mt-2 flex flex-col gap-3">
            {why.alternatives.map((a) => (
              <li key={a.id}>
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink-2">{a.forLabel}</p>
                <p className="text-sm font-bold leading-snug">{a.text}</p>
                {a.link ? (
                  <Link href={a.link.href} className="tap-none mt-0.5 inline-flex min-h-tap items-center font-display text-sm font-semibold text-mint-text underline underline-offset-4">
                    {a.link.label}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs font-bold text-ink-2">À essayer, à ton rythme. Ce ne sont que des pistes.</p>
        </Card>
      ) : null}

      <ChartCard
        title="Répartition des motifs"
        subtitle="Ce qui accompagne tes cigarettes"
        ready={triggerSum >= 4 && charts.triggers.length > 0}
        progress={{ have: Math.floor(triggerSum), need: 4 }}
        waiting="Quand tu notes une cigarette, tu peux ajouter ce qui l'a déclenchée : café, stress, pause… Ici, ça devient une carte."
      >
        <TriggersChart rows={charts.triggers} unknown={Math.max(0, why.smokes - why.detailed)} />
      </ChartCard>

      <ChartCard
        title="Heure et motif"
        subtitle="À quel moment chaque motif revient"
        ready={heatReady && !waiting}
        progress={{ have: why.detailed, need: why.need }}
        waiting="La carte se dessine avec quelques cigarettes détaillées : un motif ou une émotion, et l'heure vient toute seule."
      >
        <HeatChart trigger={charts.heatTrigger} emotion={charts.heatEmotion} />
      </ChartCard>

      <ChartCard
        title="Les cigarettes automatiques"
        subtitle={charts.automatic.unit === "day" ? "Par jour, avec la part de réflexe" : "Par semaine, avec la part de réflexe"}
        ready={autoTotal > 0 || (!waiting && charts.automatic.buckets.some((b) => b.detailed > 0))}
        waiting="Quand une cigarette est un pur réflexe, coche « Automatique / réflexe » dans « Plus de détails ». Ici, tu verras si elles diminuent."
      >
        <AutomaticChart buckets={charts.automatic.buckets} unit={charts.automatic.unit} />
      </ChartCard>

      <ChartCard
        title="Émotion et envie"
        subtitle="Quelle émotion s'accompagne des envies les plus fortes"
        ready={emoReady}
        waiting="Note ce que tu ressens et l'intensité de l'envie (de 1 à 5) : on verra quelle émotion pousse le plus fort."
      >
        <EmotionIntensityChart rows={charts.emotionIntensity} />
      </ChartCard>
    </section>
  );
}
