"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Trash2 } from "lucide-react";
import {
  KCAL_PER_G_SUGAR,
  SUGAR_LABEL_MAX,
  SUGAR_RATIOS,
  SUGAR_WEIGHT_MAX,
  SUGAR_WEIGHT_MIN,
  clockOf,
  formatGrams,
  gramsError,
  weightError,
  weightLimitG,
  type SugarRatio,
  type SugarStatus,
} from "@/engine";
import { StoreError, useApp, useSugar, type SugarView } from "@/store";
import { Button3D, Card, Chip, Screen, cn, toast } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";

/** Lit un nombre saisi (virgule ou point). Vide = null ; texte illisible = NaN (refusé par le store). */
function readNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  return Number(t);
}

const BAR_TONE: Record<SugarStatus, string> = { none: "bg-mist", free: "bg-mint", near: "bg-sun", over: "bg-lav" };
const STATUS_MESSAGE_TONE: Record<SugarStatus, string> = { none: "text-ink-2", free: "text-ink-2", near: "text-ink-2", over: "text-lav-text" };

/** /sucre : ce qu'on ajoute de sucre aujourd'hui, par rapport à un repère indicatif. */
export function SugarScreen() {
  const view = useSugar();
  const tz = useApp((s) => s.profile?.tz);
  const settings = useApp((s) => s.sugar.settings);
  if (!view) return <Screen title="Sucre" tone="paper" />;

  return (
    <Screen title="Sucre" tone="paper" eyebrow="Suivi indicatif">
      <div className="flex flex-col gap-4">
        <Link href="/me" className="tap-none -ml-2 inline-flex min-h-tap w-fit items-center gap-1.5 rounded-2xl px-2 font-display text-base font-semibold text-lav-text no-underline">
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          Moi
        </Link>

        <TodayCard view={view} />
        <QuickAdd view={view} />
        <CustomAdd />
        <TodayList view={view} tz={tz} />
        <WeekCard view={view} />
        <SettingsCard key={`${settings.weightKg}-${settings.ratio}-${settings.manualLimitG}`} weightKg={settings.weightKg} ratio={settings.ratio} manualLimitG={settings.manualLimitG} />
      </div>
    </Screen>
  );
}

function TodayCard({ view }: { view: SugarView }) {
  const { day } = view;
  const share = day.limit ? Math.min(1, day.total / day.limit) : 0;
  const tone = day.status === "over" ? "lav" : day.status === "near" ? "sun" : "mint";
  return (
    <Card tone="glass" padding="lg" as="section" aria-labelledby="sugar-today">
      <h2 id="sugar-today" className="font-display text-base font-semibold text-ink-2">
        Aujourd&apos;hui
      </h2>
      <p className="mt-1 font-display text-4xl font-bold leading-none">
        {formatGrams(day.total)}
        {day.limit !== null ? <span className="text-2xl font-semibold text-ink-2"> sur {formatGrams(day.limit)}</span> : null}
      </p>
      {day.limit !== null ? (
        <MeterBar className="mt-3" value={share} tone={tone} label={`${formatGrams(day.total)} sur ${formatGrams(day.limit)} aujourd'hui`} />
      ) : null}
      <p className={cn("mt-3 text-base", STATUS_MESSAGE_TONE[day.status])}>{view.message}</p>
      {day.limit !== null && day.basis === "weight" ? (
        <p className="mt-2 text-sm text-ink-2">Repère calculé à partir de ton poids. Tu peux aussi donner ta propre limite plus bas.</p>
      ) : null}
    </Card>
  );
}

function QuickAdd({ view }: { view: SugarView }) {
  const add = (presetId: string, label: string) => {
    try {
      const id = useApp.getState().addSugar({ presetId });
      toast({
        message: `Ajouté : ${label}`,
        action: {
          label: "Annuler",
          onAction: () => {
            useApp.getState().removeSugar(id);
          },
        },
      });
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible d'ajouter cet aliment.");
    }
  };
  return (
    <Card tone="solid" padding="lg" as="section" aria-labelledby="sugar-add">
      <h2 id="sugar-add" className="font-display text-xl font-semibold">
        Ajouter vite
      </h2>
      <p className="mt-1 text-sm text-ink-2">Un toucher = une portion. Les grammes sont des ordres de grandeur.</p>
      <div className="mt-3 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
        {view.presets.map((p) => (
          <Chip key={p.id} className="h-auto justify-between py-2 text-left" onClick={() => add(p.id, p.label)} aria-label={`${p.label}, ${formatGrams(p.grams)}`}>
            <span className="leading-snug">{p.label}</span>
            <span className="shrink-0 font-display text-sm text-ink-2">{formatGrams(p.grams)}</span>
          </Chip>
        ))}
      </div>
    </Card>
  );
}

function CustomAdd() {
  const [grams, setGrams] = useState("");
  const [label, setLabel] = useState("");
  const submit = () => {
    const g = readNumber(grams);
    if (g === null) return toast("Indique une quantité en grammes.");
    const err = gramsError(g);
    if (err) return toast(err);
    try {
      useApp.getState().addSugar({ grams: g, label });
      setGrams("");
      setLabel("");
      toast(`Ajouté : ${formatGrams(g)}`);
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Impossible d'ajouter cette quantité.");
    }
  };
  return (
    <Card tone="mist" padding="lg" as="section" aria-labelledby="sugar-custom">
      <h2 id="sugar-custom" className="font-display text-xl font-semibold">
        Autre quantité
      </h2>
      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <input aria-label="Libellé (facultatif)" placeholder="Ce que c'était (facultatif)" maxLength={SUGAR_LABEL_MAX} value={label} onChange={(e) => setLabel(e.target.value)} className={inputClass} />
        <input aria-label="Grammes de sucre" inputMode="decimal" placeholder="g" value={grams} onChange={(e) => setGrams(e.target.value)} className={cn(inputClass, "w-24")} />
      </div>
      <Button3D variant="mint" className="mt-3 w-full" onClick={submit}>
        Ajouter
      </Button3D>
    </Card>
  );
}

function TodayList({ view, tz }: { view: SugarView; tz: string | undefined }) {
  const { entries } = view.day;
  return (
    <Card tone="glass" padding="lg" as="section" aria-labelledby="sugar-list">
      <h2 id="sugar-list" className="font-display text-xl font-semibold">
        Ce que tu as noté
      </h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-base text-ink-2">Rien pour l&apos;instant. Ajouter n&apos;est jamais obligatoire.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-2">
              <span className="w-12 shrink-0 font-display text-sm text-ink-2">{clockOf(e.ts, tz)}</span>
              <span className="min-w-0 flex-1 truncate text-base">{e.label}</span>
              <span className="shrink-0 font-display text-base font-semibold">{formatGrams(e.grams)}</span>
              <button
                type="button"
                aria-label={`Supprimer : ${e.label}`}
                onClick={() => {
                  if (useApp.getState().removeSugar(e.id)) toast("Ajout supprimé.");
                }}
                className="tap-none inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-ink-2 hover:text-ink"
              >
                <Trash2 aria-hidden="true" className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function WeekCard({ view }: { view: SugarView }) {
  const limit = view.day.limit;
  const max = Math.max(limit ?? 0, ...view.week.map((d) => d.total), 1);
  const letter = (dayKey: string) => new Date(`${dayKey}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "narrow" });
  return (
    <Card tone="glass" padding="lg" as="section" aria-labelledby="sugar-week">
      <h2 id="sugar-week" className="font-display text-xl font-semibold">
        Les 7 derniers jours
      </h2>
      <div className="relative mt-4 flex h-36 items-end gap-2" role="img" aria-label={view.week.map((d) => `${d.dayKey} : ${formatGrams(d.total)}`).join(", ")}>
        {limit !== null ? <div className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-ink-2/40" style={{ bottom: `${(limit / max) * 100}%` }} aria-hidden="true" /> : null}
        {view.week.map((d) => (
          <div key={d.dayKey} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <div className={cn("w-full rounded-t-xl", BAR_TONE[d.status])} style={{ height: `${Math.max(d.total > 0 ? 4 : 0, (d.total / max) * 100)}%` }} />
            <span className="text-xs font-semibold text-ink-2" aria-hidden="true">
              {letter(d.dayKey)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-2">Le trait pointillé est ton repère. Au-dessus, la journée est en lavande : une information, pas une faute.</p>
    </Card>
  );
}

function SettingsCard({ weightKg, ratio, manualLimitG }: { weightKg: number | null; ratio: SugarRatio; manualLimitG: number | null }) {
  const [weight, setWeight] = useState(weightKg === null ? "" : String(weightKg).replace(".", ","));
  const [pct, setPct] = useState<SugarRatio>(ratio);
  const [manual, setManual] = useState(manualLimitG === null ? "" : String(manualLimitG).replace(".", ","));

  const parsedWeight = readNumber(weight);
  const previewG = parsedWeight !== null && !weightError(parsedWeight) ? weightLimitG(parsedWeight, pct) : null;

  const save = () => {
    const w = readNumber(weight);
    const m = readNumber(manual);
    try {
      useApp.getState().setSugarSettings({ weightKg: w, ratio: pct, manualLimitG: m });
      toast("Réglages enregistrés.");
    } catch (e) {
      toast(e instanceof StoreError ? e.message : "Réglages non enregistrés.");
    }
  };

  return (
    <Card tone="solid" padding="lg" as="section" aria-labelledby="sugar-settings">
      <h2 id="sugar-settings" className="font-display text-xl font-semibold">
        Ton repère
      </h2>
      <label className="mt-3 block">
        <span className="block font-display text-sm font-semibold">Ton poids (kg)</span>
        <input inputMode="decimal" placeholder={`Entre ${SUGAR_WEIGHT_MIN} et ${SUGAR_WEIGHT_MAX}`} value={weight} onChange={(e) => setWeight(e.target.value)} className={cn(inputClass, "mt-1")} />
      </label>
      <fieldset className="mt-3">
        <legend className="font-display text-sm font-semibold">Part de l&apos;énergie venant du sucre</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SUGAR_RATIOS.map((r) => (
            <Chip key={r} selected={pct === r} onClick={() => setPct(r)}>
              {r} % · {r === 10 ? "maximum (OMS)" : "idéal (OMS)"}
            </Chip>
          ))}
        </div>
      </fieldset>
      <label className="mt-3 block">
        <span className="block font-display text-sm font-semibold">Ta propre limite par jour (g, facultatif)</span>
        <input inputMode="decimal" placeholder="Laisse vide pour utiliser le repère calculé" value={manual} onChange={(e) => setManual(e.target.value)} className={cn(inputClass, "mt-1")} />
      </label>
      {previewG !== null ? <p className="mt-3 text-base">Repère calculé : {formatGrams(previewG)} par jour.</p> : null}
      <Button3D variant="mint" className="mt-3 w-full" onClick={save}>
        Enregistrer
      </Button3D>
      <details className="mt-4 text-sm text-ink-2">
        <summary className="cursor-pointer font-display font-semibold text-lav-text">Comment ce repère est calculé ?</summary>
        <p className="mt-2">
          Poids × 30 kcal par kilo et par jour (estimation d&apos;un adulte sans activité particulière), puis la part choisie, convertie en grammes (1 g de sucre = {KCAL_PER_G_SUGAR} kcal).
          Par exemple, 60 kg et 10 % donnent 45 g par jour ; 5 % donnent 22,5 g.
        </p>
        <p className="mt-2">
          Repère indicatif, pas un avis médical. Pour un suivi adapté à ta situation, parle-en à ton médecin ou à une diététicienne. Les grammes des aliments sont des ordres de grandeur : l&apos;étiquette fait foi.
        </p>
      </details>
    </Card>
  );
}

const inputClass =
  "h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-base font-bold text-ink outline-none placeholder:font-semibold placeholder:text-ink-2/60 focus:border-lav";
