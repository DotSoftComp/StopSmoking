"use client";

import { useState } from "react";
import { CalendarDays, Check, Flame, ListChecks, Target } from "lucide-react";
import { motion } from "motion/react";
import { CATALOG } from "@/data";
import type { Quest } from "@/data";
import type { Leaf } from "@/engine";
import { StoreError, useApp } from "@/store";
import type { QuestView } from "@/store";
import { Button3D, Card, Pill, Sheet, cn, riseIn, toast } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";
import { leafLine } from "@/features/dex/format";

interface Props {
  quest: { day: QuestView | null; week: QuestView | null; dayOffer: QuestView[] };
  leaves: ReadonlyMap<string, Leaf[]>;
}

function progressText(leaves: Leaf[] | undefined): string | null {
  if (!leaves || leaves.length === 0) return null;
  return leaves.map((l) => leafLine(l).text).join(" · ");
}

function QuestCard({ q, leaves, cadence, action, offer = false }: { q: QuestView; leaves?: Leaf[]; cadence: "day" | "week"; action?: React.ReactNode; offer?: boolean }) {
  const txt = progressText(leaves);
  return (
    <div className={cn("rounded-2xl border-2 p-3", q.done ? "border-mint-d bg-mint-soft" : "border-transparent bg-surface-2")}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full", q.done ? "bg-mint text-mint-ink" : cadence === "week" ? "bg-lav-soft text-lav-text" : "bg-sun-soft text-sun-text")}
        >
          {q.done ? <Check size={20} strokeWidth={3.5} /> : cadence === "week" ? <CalendarDays size={18} /> : <Target size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-semibold leading-tight">{q.quest.title}</p>
          <p className="mt-0.5 text-sm text-ink-2">{q.quest.text}</p>
        </div>
        <Pill tone="sun" icon={<Flame />} className="shrink-0">
          +{q.heat}
          <span className="sr-only"> de chaleur</span>
        </Pill>
      </div>
      {offer ? null : (
        <div className="mt-2.5">
          <MeterBar value={q.done ? 1 : q.progress} tone={q.done ? "mint" : "sun"} height={8} label={`${q.quest.title} : ${Math.round((q.done ? 1 : q.progress) * 100)} pour cent`} />
          <p className="mt-1 text-xs font-bold text-ink-2">{q.done ? "Terminée, bravo !" : (txt ?? "Facultative, à ton rythme")}</p>
        </div>
      )}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Quêtes du jour (trois propositions, facultatives) et de la semaine, avec leur progression. Jamais « ratées ». */
export function Quests({ quest, leaves }: Props) {
  const [all, setAll] = useState(false);
  const choose = (id: string) => {
    try {
      useApp.getState().chooseDayQuest(id);
      toast({ message: "Quête choisie. Sans pression : tu peux aussi l'ignorer.", tone: "success" });
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible de choisir cette quête.");
    }
  };

  return (
    <Card tone="glass" padding="lg" as="section" aria-label="Les quêtes">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">Les quêtes</h2>
        <Button3D size="sm" variant="ghost" icon={<ListChecks size={16} />} onClick={() => setAll(true)} aria-label="Voir les dix quêtes">
          Les 10
        </Button3D>
      </div>
      <p className="mb-3 text-sm text-ink-2">Des petits gestes qui réchauffent l'œuf. Aucune n'est obligatoire, aucune n'est jamais « ratée ».</p>

      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-widest text-ink-2">Aujourd'hui</h3>
      {quest.day ? (
        <QuestCard q={quest.day} cadence="day" leaves={leaves.get(quest.day.quest.id)} />
      ) : quest.dayOffer.length > 0 ? (
        <>
          <p className="mb-2 text-sm font-bold">Choisis-en une, ou aucune.</p>
          <ul className="flex flex-col gap-2">
            {quest.dayOffer.map((o, i) => (
              <motion.li key={o.quest.id} variants={riseIn} custom={i} initial="hidden" animate="show">
                <QuestCard
                  q={o}
                  cadence="day"
                  offer
                  action={
                    <Button3D size="sm" variant="ghost" block onClick={() => choose(o.quest.id)}>
                      Choisir cette quête
                    </Button3D>
                  }
                />
              </motion.li>
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">Pas de quête proposée pour l'instant.</p>
      )}

      <h3 className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-widest text-ink-2">Cette semaine</h3>
      {quest.week ? (
        <QuestCard q={quest.week} cadence="week" leaves={leaves.get(quest.week.quest.id)} />
      ) : (
        <p className="rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">La quête de la semaine arrive avec ton premier jour suivi.</p>
      )}

      <Sheet open={all} onClose={() => setAll(false)} title="Les dix quêtes">
        <p className="mb-3 text-sm text-ink-2">Chaque jour, trois d'entre elles te sont proposées. Chaque semaine, une t'attend.</p>
        <QuestList title="Du jour" quests={CATALOG.quests.filter((q) => q.cadence === "day")} />
        <QuestList title="De la semaine" quests={CATALOG.quests.filter((q) => q.cadence === "week")} />
      </Sheet>
    </Card>
  );
}

function QuestList({ title, quests }: { title: string; quests: Quest[] }) {
  return (
    <section className="mb-4">
      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-widest text-ink-2">{title}</h3>
      <ul className="flex flex-col gap-2">
        {quests.map((q) => (
          <li key={q.id} className="rounded-2xl bg-surface-2 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-base font-semibold leading-tight">{q.title}</p>
              <span className="shrink-0 font-display text-sm font-semibold text-sun-text">+{q.reward.heat}</span>
            </div>
            <p className="mt-0.5 text-sm text-ink-2">{q.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
