"use client";

import { motion } from "motion/react";
import { CalendarDays, Cloud, Hourglass, Lock, Shuffle, Sparkles, Target, TrendingDown, Wind, Heart, Flame } from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { addDays, dayKeyOf, parseDayKey, PLAN_STEPS_NEW, planBudgets, stepDaysOf } from "@/engine";
import type { EggOffer } from "@/engine";
import {
  Button3D,
  Card,
  Chip,
  Counter,
  EggArt,
  InstallGuide,
  TimeField,
  TYPE_COLORS,
  cn,
  haptics,
  parseHHMM,
  spokenHHMM,
  springBouncy,
  springSnappy,
  useInstall,
} from "@/ui";
import { BigStepper, Field, OptionCard, inputClass } from "./kit";
import { DELAYS, awakeMinutes, cutoffValid, parseNumber, spokenMinutes } from "./draft";
import type { Draft } from "./draft";

export interface StepProps {
  d: Draft;
  set: (patch: Partial<Draft>) => void;
}

const SLOT_LABEL: Record<string, string> = { hat: "un chapeau", face: "un accessoire de visage", neck: "une écharpe ou un collier", held: "un objet à tenir" };

// ───────────────────────── Accueil ─────────────────────────

export function WelcomeStep() {
  const items: Array<[ReactNode, string]> = [
    [<Heart key="h" size={22} aria-hidden />, "Jamais de culpabilité : un écart, ça se note et on repart."],
    [<Lock key="l" size={22} aria-hidden />, "Tout reste sur ton téléphone. Pas de compte, pas de serveur."],
    [<Cloud key="c" size={22} aria-hidden />, "Une mascotte, des œufs et des créatures à découvrir en chemin."],
  ];
  return (
    <ul className="mt-2 flex flex-col gap-2.5">
      {items.map(([icon, text], i) => (
        <motion.li
          key={i}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springSnappy, delay: 0.25 + i * 0.1 }}
        >
          <Card tone="glass" padding="sm" className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-mint text-mint-ink">{icon}</span>
            <span className="text-base font-bold leading-snug">{text}</span>
          </Card>
        </motion.li>
      ))}
    </ul>
  );
}

// ───────────────────────── Installation ─────────────────────────

export function InstallStep({ onImport }: { onImport: () => void }) {
  const { platform } = useInstall();
  return (
    <div className="flex flex-col gap-3">
      <Card tone="sun" padding="md" className="flex gap-3">
        <span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sun text-sun-ink">
          <Sparkles size={20} />
        </span>
        <div className="text-sm font-bold leading-snug text-ink">
          {platform === "ios" ? (
            <>
              <p className="font-display text-base font-semibold">Important sur iPhone</p>
              <p className="mt-1">
                Safari et l&apos;app installée ne partagent <b>pas</b>{" "}
                leurs données. N&apos;écris rien ici : installe d&apos;abord Nuageou, puis ouvre-le
                depuis l&apos;icône et fais ton inscription là-bas.
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-base font-semibold">Mieux vaut installer d&apos;abord</p>
              <p className="mt-1">
                Le navigateur et l&apos;app installée gardent leurs données à part. Installe Nuageou avant de commencer pour ne rien perdre.
              </p>
            </>
          )}
        </div>
      </Card>
      <InstallGuide />
      <button
        type="button"
        onClick={onImport}
        className="tap-none mx-auto mt-1 min-h-tap rounded-2xl px-4 font-display text-base font-semibold text-onsky underline decoration-2 underline-offset-4"
      >
        J&apos;ai déjà une sauvegarde
      </button>
    </div>
  );
}

// ───────────────────────── Prénom ─────────────────────────

export function NameStep({ d, set }: StepProps) {
  return (
    <Field id="ob-name" label="Ton prénom" hint="Juste pour que Souffle te parle comme à quelqu&apos;un de proche. Tu peux le laisser vide.">
      <input
        id="ob-name"
        value={d.name}
        onChange={(e) => set({ name: e.target.value.slice(0, 24) })}
        placeholder="Ton prénom"
        autoComplete="given-name"
        autoCapitalize="words"
        enterKeyHint="next"
        maxLength={24}
        className={inputClass}
      />
    </Field>
  );
}

// ───────────────────────── Raison ─────────────────────────

const REASONS = ["Retrouver mon souffle", "Ma santé", "Mes proches", "Faire des économies", "Me sentir libre", "Être en forme pour mes projets"];

export function ReasonStep({ d, set }: StepProps) {
  const isSuggestion = (t: string) => REASONS.includes(t);
  const pick = (r: string) => {
    if (d.reason.trim() === "" || isSuggestion(d.reason)) set({ reason: r });
    else if (!d.reason.includes(r)) set({ reason: `${d.reason.trim().replace(/[.,;]$/, "")}, ${r.charAt(0).toLowerCase()}${r.slice(1)}`.slice(0, 90) });
  };
  return (
    <div className="flex flex-col gap-3">
      <Field id="ob-reason" label="Ma raison" hint="Courte, à toi. Elle s'affichera quand l'envie sera forte.">
        <textarea
          id="ob-reason"
          value={d.reason}
          onChange={(e) => set({ reason: e.target.value.slice(0, 90) })}
          rows={2}
          maxLength={90}
          placeholder="Ex. courir 5 km sans m'arrêter"
          enterKeyHint="done"
          className={cn(inputClass, "h-auto min-h-[84px] resize-none py-3 leading-snug")}
        />
      </Field>
      <div role="group" aria-label="Idées de raisons" className="flex flex-wrap gap-2">
        {REASONS.map((r) => (
          <Chip key={r} selected={d.reason.includes(r)} onClick={() => pick(r)}>
            {r}
          </Chip>
        ))}
      </div>
    </div>
  );
}

// ───────────────────────── Habitudes ─────────────────────────

export function CountStep({ d, set }: StepProps) {
  const quick = [5, 10, 15, 20, 30];
  return (
    <div className="flex flex-col gap-5">
      <Card tone="glass" padding="md" className="py-6">
        <BigStepper
          id="ob-count"
          value={d.baseline}
          min={1}
          max={60}
          label="Cigarettes par jour"
          unit={d.baseline > 1 ? "cigarettes par jour" : "cigarette par jour"}
          onChange={(baseline) => set({ baseline, target: Math.min(d.target, Math.max(0, baseline - 1)) })}
        />
      </Card>
      <div role="group" aria-label="Valeurs rapides" className="flex flex-wrap justify-center gap-2">
        {quick.map((n) => (
          <Chip key={n} selected={d.baseline === n} onClick={() => set({ baseline: n, target: Math.min(d.target, Math.max(0, n - 1)) })}>
            {n}
          </Chip>
        ))}
      </div>
      <p className="px-2 text-center text-sm font-bold text-onsky-2">Une journée habituelle, à peu près : pas besoin d&apos;être précis.</p>
    </div>
  );
}

export function CostStep({ d, set }: StepProps) {
  const price = parseNumber(d.packPrice);
  const size = parseNumber(d.packSize);
  const perDay = price !== null && size !== null && size >= 1 ? (price / size) * d.baseline : null;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field id="ob-price" label="Prix du paquet">
          <div className="relative">
            <input
              id="ob-price"
              inputMode="decimal"
              value={d.packPrice}
              onChange={(e) => set({ packPrice: e.target.value.replace(/[^0-9.,]/g, "").slice(0, 6) })}
              onFocus={(e) => e.currentTarget.select()}
              autoComplete="off"
              enterKeyHint="next"
              className={cn(inputClass, "pr-10")}
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-display text-xl font-semibold text-ink-2">
              €
            </span>
          </div>
        </Field>
        <Field id="ob-size" label="Cigarettes par paquet">
          <input
            id="ob-size"
            inputMode="numeric"
            pattern="[0-9]*"
            value={d.packSize}
            onChange={(e) => set({ packSize: e.target.value.replace(/\D/g, "").slice(0, 3) })}
            onFocus={(e) => e.currentTarget.select()}
            autoComplete="off"
            enterKeyHint="done"
            className={inputClass}
          />
        </Field>
      </div>
      <Card tone="glass" padding="md" aria-live="polite" className="text-center">
        {perDay !== null ? (
          <>
            <p className="text-sm font-bold text-ink-2">Aujourd&apos;hui, ça te coûte environ</p>
            <p className="font-display text-4xl font-bold text-ink">
              <Counter value={perDay * 30} decimals={0} suffix=" €" /> <span className="text-xl font-semibold text-ink-2">par mois</span>
            </p>
            <p className="mt-1 text-sm font-bold text-mint-text">Chaque cigarette en moins, c&apos;est un peu de ce budget qui te revient.</p>
          </>
        ) : (
          <p className="text-sm font-bold text-ink-2">Mets le prix et la taille du paquet pour voir ce que tu pourras économiser. Tu pourras les corriger plus tard.</p>
        )}
      </Card>
    </div>
  );
}

export function DelayStep({ d, set }: StepProps) {
  return (
    <div role="radiogroup" aria-label="Délai avant la première cigarette" className="flex flex-col gap-2.5">
      {DELAYS.map((o) => (
        <OptionCard key={o.id} selected={d.firstDelay === o.id} title={o.label} onClick={() => set({ firstDelay: d.firstDelay === o.id ? null : o.id })} />
      ))}
      <p className="px-2 pt-1 text-center text-sm font-bold text-onsky-2">Facultatif : tu peux passer cette question.</p>
    </div>
  );
}

// ───────────────────────── Objectif ─────────────────────────

/** Les 8 paliers en escalier, avec le budget de chacun. */
export function PlanPreview({ baseline, target, weeks }: { baseline: number; target: number; weeks: number }) {
  const budgets = useMemo(() => planBudgets(baseline, target, PLAN_STEPS_NEW), [baseline, target]);
  const days = Math.round(stepDaysOf(weeks, PLAN_STEPS_NEW));
  const max = Math.max(1, baseline);
  return (
    <div>
      <ol className="flex h-36 items-end gap-1.5" aria-label={`Les ${PLAN_STEPS_NEW} paliers : ${budgets.join(", ")} cigarettes par jour`}>
        {budgets.map((b, i) => {
          const last = i === budgets.length - 1;
          return (
            <li key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className={cn("font-display text-base font-bold tabular-nums", last ? "text-sun-text" : "text-ink")}>{b}</span>
              <motion.div
                className={cn("w-full rounded-t-xl rounded-b-md", last ? "bg-sun shadow-edge-sun" : "bg-mint shadow-edge-mint")}
                initial={{ height: 6 }}
                animate={{ height: `${Math.max(7, (b / max) * 78)}%` }}
                transition={{ ...springBouncy, delay: i * 0.04 }}
              />
              <span aria-hidden="true" className="mt-1.5 font-display text-xs font-semibold text-ink-2">
                {i + 1}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-center text-sm font-bold text-ink-2">
        Chaque palier dure environ <b className="text-ink">{days} jours suivis</b>. Les jours off ou sans rien noté ne comptent pas.
      </p>
    </div>
  );
}

function dayLabel(key: string): string {
  const { y, m, d } = parseDayKey(key);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
}

export function GoalStep({ d, set }: StepProps) {
  const cutoff = parseHHMM(d.cutoff) ?? 120;
  const today = dayKeyOf(Date.now(), cutoff);
  const isStop = d.goalMode === "stop";
  const maxTarget = Math.max(0, d.baseline - 1);
  const dates: Array<[string, number]> = [
    ["Demain", 1],
    ["Dans 1 semaine", 7],
    ["Dans 2 semaines", 14],
    ["Dans 1 mois", 30],
  ];
  return (
    <div className="flex flex-col gap-3.5">
      <div role="radiogroup" aria-label="Type d'objectif" className="flex flex-col gap-2.5">
        <OptionCard
          selected={!isStop}
          icon={<TrendingDown size={24} aria-hidden />}
          title="Réduire peu à peu"
          description="Un budget par jour, de plus en plus petit, par paliers."
          onClick={() => set({ goalMode: "reduction" })}
        />
        <OptionCard
          selected={isStop}
          icon={<CalendarDays size={24} aria-hidden />}
          title="Arrêter à une date"
          description="Tu choisis le jour J. D'ici là, on se prépare."
          onClick={() => set({ goalMode: "stop", stopDay: d.stopDay || addDays(today, 7) })}
        />
      </div>

      {!isStop ? (
        <>
          <Card tone="glass" padding="md">
            <p className="text-center font-display text-lg font-semibold text-ink">Je veux arriver à</p>
            <BigStepper
              id="ob-target"
              compact
              value={Math.min(d.target, maxTarget)}
              min={0}
              max={maxTarget}
              label="Cigarettes par jour visées"
              unit={d.target === 0 ? "zéro : arrêter complètement" : d.target === 1 ? "cigarette par jour" : "cigarettes par jour"}
              onChange={(target) => set({ target })}
              className="mt-1"
            />
          </Card>
          <div role="radiogroup" aria-label="Durée du plan" className="grid grid-cols-3 gap-2">
            {([8, 10, 12] as const).map((w) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={d.planWeeks === w}
                onClick={() => {
                  haptics.select();
                  set({ planWeeks: w });
                }}
                className={cn(
                  "tap-none min-h-[64px] rounded-card border-2 border-b-4 px-2 py-2 text-center transition-[transform,background-color,border-color] duration-150 ease-spring active:translate-y-0.5 active:border-b-2",
                  d.planWeeks === w ? "border-mint-d bg-mint-soft" : "border-line bg-surface",
                )}
              >
                <span className="block font-display text-2xl font-bold leading-none text-ink">{w}</span>
                <span className="block text-xs font-extrabold uppercase tracking-wider text-ink-2">semaines</span>
              </button>
            ))}
          </div>
          <Card tone="glass" padding="md">
            <h2 className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Target size={20} aria-hidden /> Ton chemin en 9 paliers
            </h2>
            <PlanPreview baseline={d.baseline} target={Math.min(d.target, maxTarget)} weeks={d.planWeeks} />
          </Card>
        </>
      ) : (
        <Card tone="glass" padding="md" className="flex flex-col gap-3">
          <Field id="ob-stopday" label="Jour de l'arrêt" onCard>
            <input
              id="ob-stopday"
              type="date"
              min={today}
              value={d.stopDay}
              onChange={(e) => set({ stopDay: e.target.value })}
              className={cn(inputClass, "appearance-none")}
            />
          </Field>
          <div role="group" aria-label="Dates rapides" className="flex flex-wrap gap-2">
            {dates.map(([label, n]) => (
              <Chip key={n} selected={d.stopDay === addDays(today, n)} onClick={() => set({ stopDay: addDays(today, n) })}>
                {label}
              </Chip>
            ))}
          </div>
          {d.stopDay && d.stopDay >= today ? (
            <p className="text-sm font-bold text-ink-2">
              Le jour J sera le <b className="text-ink">{dayLabel(d.stopDay)}</b>. D&apos;ici là, tu notes tes cigarettes sans budget, et Souffle t&apos;aide à te préparer.
            </p>
          ) : (
            <p className="text-sm font-bold text-lav-text">Choisis une date à partir d&apos;aujourd&apos;hui.</p>
          )}
        </Card>
      )}
    </div>
  );
}

// ───────────────────────── Rythme ─────────────────────────

export function RhythmStep({ d, set }: StepProps) {
  const awake = awakeMinutes(d.wake, d.cutoff);
  const first = d.goalMode === "reduction" ? planBudgets(d.baseline, Math.min(d.target, Math.max(0, d.baseline - 1)), PLAN_STEPS_NEW)[0] : d.baseline;
  const interval = first > 0 ? awake / first : null;
  const valid = cutoffValid(d.cutoff);
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-2.5">
        <TimeField label="Je me lève vers" value={d.wake} onChange={(wake) => set({ wake })} minuteStep={15} hint="Le début de ta journée de suivi." />
        <TimeField
          label="Ma journée se termine vers"
          value={d.cutoff}
          onChange={(cutoff) => set({ cutoff })}
          minuteStep={15}
          hint="Entre minuit et midi : après minuit, c'est encore la même journée."
        />
        {valid ? (
          <p className="px-2 text-sm font-bold leading-snug text-onsky-2">
            Pourquoi ? Une cigarette fumée à 1 h 30 compte pour la veille, comme ta journée n&apos;est pas finie. Tu pourras changer ça dans « Moi ».
          </p>
        ) : (
          <p role="alert" className="rounded-2xl bg-lav-soft px-3 py-2 text-sm font-bold text-lav-text">
            Choisis une heure entre minuit et midi (ex. 02:00) : c&apos;est le moment où ta journée « bascule ».
          </p>
        )}
      </div>

      <div role="radiogroup" aria-label="Mode du timer" className="flex flex-col gap-2.5">
        <OptionCard
          selected={d.timerMode === "regular"}
          icon={<Hourglass size={24} aria-hidden />}
          title="Régulier"
          description="Des fenêtres réparties dans ta journée, comme des repères."
          onClick={() => set({ timerMode: "regular" })}
        />
        <OptionCard
          selected={d.timerMode === "free"}
          icon={<Wind size={24} aria-hidden />}
          title="Libre"
          description="Seulement ce qu'il te reste du budget, sans horaires."
          onClick={() => set({ timerMode: "free" })}
        />
      </div>
      {d.timerMode === "regular" && interval !== null && valid ? (
        <Card tone="glass" padding="sm" className="text-center text-sm font-bold text-ink" aria-live="polite">
          Entre <b>{spokenHHMM(d.wake)}</b> et <b>{spokenHHMM(d.cutoff)}</b>, avec {first} par jour : un repère toutes les <b>{spokenMinutes(interval)}</b> environ.
          <span className="block text-ink-2">Un repère, jamais une interdiction.</span>
        </Card>
      ) : null}
    </div>
  );
}

// ───────────────────────── Œuf ─────────────────────────

export function offerLabel(o: Pick<EggOffer, "kind" | "type" | "slot">): string {
  return o.kind === "creature" ? `Œuf ${o.type ?? ""}`.trim() : "Œuf-surprise";
}

export function EggStep({ d, set, offers }: StepProps & { offers: EggOffer[] }) {
  if (offers.length === 0) {
    return (
      <Card tone="glass" padding="md" className="text-center text-base font-bold">
        Souffle choisira un œuf pour toi : tu le trouveras dans le Nuagédex.
      </Card>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Choix de l'œuf" className="grid grid-cols-3 gap-2.5">
        {offers.map((o, i) => {
          const selected = d.eggChoice === o.id;
          const tint = (o.type && TYPE_COLORS[o.type]) || "#FFC53D";
          return (
            <motion.button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${offerLabel(o)}${o.kind === "outfit" && o.slot ? `, contient ${SLOT_LABEL[o.slot] ?? "une tenue"}` : ""}`}
              onClick={() => {
                haptics.soft();
                set({ eggChoice: o.id });
              }}
              initial={{ opacity: 0, y: 24, scale: 0.9 }}
              animate={{ opacity: 1, y: selected ? -6 : 0, scale: selected ? 1.05 : 1 }}
              transition={{ ...springBouncy, delay: selected ? 0 : i * 0.08 }}
              className={cn(
                "tap-none flex flex-col items-center gap-1.5 rounded-card border-2 border-b-4 px-1.5 pb-3 pt-4 transition-colors duration-150",
                selected ? "border-sun-d bg-sun-soft" : "border-line bg-surface",
              )}
            >
              <EggArt size={72} tint={tint} heat={selected ? 0.6 : 0.15} glow={selected} animated={selected} label={false} />
              <span className="font-display text-base font-semibold leading-tight text-ink">{offerLabel(o)}</span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-ink-2">{o.kind === "outfit" ? "Tenue" : "Créature"}</span>
            </motion.button>
          );
        })}
      </div>
      <Card tone="glass" padding="sm" className="text-center text-sm font-bold leading-snug text-ink-2">
        Ce qu&apos;il y a dedans reste une surprise ! Tu chaufferas l&apos;œuf en notant ta journée, en respirant et en affrontant les envies.
      </Card>
      <Button3D
        variant="ghost"
        block
        icon={<Shuffle size={20} aria-hidden />}
        onClick={() => set({ eggChoice: "auto" })}
        aria-pressed={d.eggChoice === "auto"}
        className={cn(d.eggChoice === "auto" && "!border-sun-d")}
      >
        {d.eggChoice === "auto" ? "Souffle choisira pour toi" : "Laisser Souffle choisir"}
      </Button3D>
    </div>
  );
}

// ───────────────────────── Premier jour ─────────────────────────

export function FinalStep({ d, offers }: { d: Draft; offers: EggOffer[] }) {
  const maxTarget = Math.max(0, d.baseline - 1);
  const target = Math.min(d.target, maxTarget);
  const isStop = d.goalMode === "stop";
  const firstBudget = isStop ? null : planBudgets(d.baseline, target, PLAN_STEPS_NEW)[0];
  const offer = offers.find((o) => o.id === d.eggChoice);
  const tint = (offer?.type && TYPE_COLORS[offer.type]) || "#FFC53D";
  const rows: Array<[ReactNode, string, string]> = [
    [<Flame key="f" size={20} aria-hidden />, "Ton point de départ", `${d.baseline} par jour`],
    [
      <Target key="t" size={20} aria-hidden />,
      "Ton objectif",
      isStop ? (d.stopDay ? `Arrêter le ${dayLabel(d.stopDay)}` : "Arrêter à une date") : target === 0 ? `Zéro, en ${d.planWeeks} semaines` : `${target} par jour, en ${d.planWeeks} semaines`,
    ],
    [<Hourglass key="h" size={20} aria-hidden />, "Ta journée", `${spokenHHMM(d.wake)} → ${spokenHHMM(d.cutoff)}`],
  ];
  return (
    <div className="flex flex-col gap-3">
      <Card tone="solid" padding="md" className="text-center">
        <p className="text-sm font-extrabold uppercase tracking-widest text-mint-text">Ton repère aujourd&apos;hui</p>
        {firstBudget !== null ? (
          <p className="font-display text-hero font-bold leading-none text-ink">
            {firstBudget}
            <span className="ml-2 text-xl font-semibold text-ink-2">{firstBudget > 1 ? "cigarettes" : "cigarette"}</span>
          </p>
        ) : (
          <p className="font-display text-3xl font-bold leading-tight text-ink">Pas de budget : tu te prépares</p>
        )}
        <p className="mt-1 text-sm font-bold text-ink-2">Un repère, pas une limite. Noter, c&apos;est déjà avancer.</p>
      </Card>
      <Card tone="glass" padding="sm">
        <ul className="flex flex-col divide-y divide-line/70">
          {rows.map(([icon, label, value]) => (
            <li key={label} className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-1">
              <span className="text-mint-text">{icon}</span>
              <span className="shrink-0 text-sm font-bold text-ink-2">{label}</span>
              <span className="min-w-0 flex-1 text-right font-display text-base font-semibold leading-tight text-ink">{value}</span>
            </li>
          ))}
        </ul>
      </Card>
      {d.reason.trim() ? (
        <Card tone="lavender" padding="md">
          <p className="text-xs font-extrabold uppercase tracking-widest text-lav-text">Ma raison</p>
          <p className="font-display text-lg font-semibold leading-snug text-ink">« {d.reason.trim()} »</p>
        </Card>
      ) : null}
      <Card tone="sun" padding="sm" className="flex items-center gap-3">
        <EggArt size={52} tint={tint} heat={0.3} animated label={false} />
        <p className="text-sm font-bold leading-snug text-ink">
          {offer ? (offer.type ? `Ton œuf de type ${offer.type} t'attend au chaud.` : "Ton œuf-surprise t'attend au chaud.") : "Un œuf t'attend au chaud : Souffle le choisira pour toi."} Chaque geste le réchauffe.
        </p>
      </Card>
    </div>
  );
}
