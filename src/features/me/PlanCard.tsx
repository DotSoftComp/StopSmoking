"use client";

import { useState } from "react";
import { Minus, Pencil, Plus, Target } from "lucide-react";
import { buildTimeline, planBudgets, planStepsOf, stepDaysOf } from "@/engine";
import type { GoalMode, Profile } from "@/engine";
import { useApp, usePath, useToday } from "@/store";
import type { ProfilePatch } from "@/store";
import { Button3D, Chip, Dialog, Sheet, haptics, toast } from "@/ui";
import { frDate } from "@/features/dex/format";
import { Section, inputClass } from "./Section";

const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const nb = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

function Stepper({ label, value, min, max, onChange, suffix }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; suffix?: string }) {
  const step = (d: number) => {
    const v = Math.min(max, Math.max(min, value + d));
    if (v !== value) {
      haptics.select();
      onChange(v);
    }
  };
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3">
      <span className="text-sm font-extrabold">{label}</span>
      <span className="flex items-center gap-1.5">
        <button type="button" aria-label={`Moins : ${label}`} disabled={value <= min} onClick={() => step(-1)} className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink disabled:opacity-40 active:scale-90">
          <Minus size={20} aria-hidden="true" />
        </button>
        <output aria-live="polite" className="min-w-[4.5rem] text-center font-display text-xl font-bold tabular-nums">
          {value}
          {suffix ? <span className="text-sm font-semibold text-ink-2"> {suffix}</span> : null}
        </output>
        <button type="button" aria-label={`Plus : ${label}`} disabled={value >= max} onClick={() => step(1)} className="tap-none inline-flex h-11 w-11 items-center justify-center rounded-full bg-mist text-ink disabled:opacity-40 active:scale-90">
          <Plus size={20} aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

interface Pending {
  patch: ProfilePatch;
  lines: string[];
}

/** Objectif et plan : résumé, modification (cible, durée, prix du paquet) avec confirmation qui explique ce qui change. */
export function PlanCard({ profile }: { profile: Profile }) {
  const path = usePath();
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);

  const [mode, setMode] = useState<GoalMode>(profile.goalMode);
  const [target, setTarget] = useState(profile.target);
  const [baseline, setBaseline] = useState(profile.baseline);
  const [weeks, setWeeks] = useState<8 | 10 | 12>(profile.planWeeks);
  const [stopDay, setStopDay] = useState(profile.stopDay ?? "");
  const [price, setPrice] = useState("");
  const [size, setSize] = useState("");

  const baselineLocked = (path?.goal.followedDays ?? 0) >= 7;
  const dayMin = today?.dayKey ?? "";

  const openEditor = () => {
    setMode(profile.goalMode);
    setTarget(profile.target);
    setBaseline(profile.baseline);
    setWeeks(profile.planWeeks);
    setStopDay(profile.stopDay ?? today?.dayKey ?? "");
    setPrice(String(profile.packPrice).replace(".", ","));
    setSize(String(profile.packSize));
    setOpen(true);
  };

  const review = () => {
    const packPrice = Number(price.replace(",", "."));
    const packSize = Math.round(Number(size));
    if (!Number.isFinite(packPrice) || packPrice < 0 || packPrice > 100) return toast("Prix du paquet : entre 0 et 100 €.");
    if (!Number.isFinite(packSize) || packSize < 1 || packSize > 100) return toast("Cigarettes par paquet : entre 1 et 100.");
    if (mode === "stop" && !/^\d{4}-\d{2}-\d{2}$/.test(stopDay)) return toast("Choisis la date de ton arrêt.");

    const patch: ProfilePatch = {};
    if (mode !== profile.goalMode) patch.goalMode = mode;
    if (mode === "stop" && stopDay !== profile.stopDay) patch.stopDay = stopDay;
    if (mode === "reduction" && target !== profile.target) patch.target = target;
    if (weeks !== profile.planWeeks) patch.planWeeks = weeks;
    if (!baselineLocked && baseline !== profile.baseline) patch.baseline = baseline;
    const packChanged = packPrice !== profile.packPrice || packSize !== profile.packSize;
    if (packPrice !== profile.packPrice) patch.packPrice = packPrice;
    if (packSize !== profile.packSize) patch.packSize = packSize;

    const keys = Object.keys(patch);
    if (keys.length === 0) {
      setOpen(false);
      return;
    }
    const planChanged = keys.some((k) => k !== "packPrice" && k !== "packSize");
    if (!planChanged && packChanged) return save(patch); // le prix du paquet ne change que les économies : pas besoin de confirmer

    const st = useApp.getState();
    const draft: Profile = {
      ...profile,
      goalMode: patch.goalMode ?? profile.goalMode,
      target: patch.target ?? profile.target,
      planWeeks: patch.planWeeks ?? profile.planWeeks,
      baseline: patch.baseline ?? profile.baseline,
      stopDay: (patch.goalMode ?? profile.goalMode) === "stop" ? (patch.stopDay ?? profile.stopDay) : null,
    };
    const before = buildTimeline(profile, st.journal, st.now);
    const after = buildTimeline(draft, st.journal, st.now);
    const lines: string[] = [];
    if (patch.goalMode === "stop") lines.push(`Tu passes à l'arrêt total, le ${frDate(draft.stopDay ?? "", true)}. Les paliers deviennent des étapes de jours sans cigarette.`);
    else if (patch.goalMode === "reduction") lines.push(`Tu reviens à la réduction : ${draft.baseline} → ${draft.target} par jour en ${draft.planWeeks} semaines.`);
    else if (patch.stopDay) lines.push(`Ta date d'arrêt passe au ${frDate(draft.stopDay ?? "", true)}.`);
    if (patch.target !== undefined) lines.push(`Ton objectif passe de ${profile.target} à ${patch.target} par jour. Les budgets des paliers sont recalculés.`);
    if (patch.baseline !== undefined) lines.push(`Ta consommation de départ passe de ${profile.baseline} à ${patch.baseline} par jour.`);
    if (patch.planWeeks !== undefined) {
      lines.push(`Ton plan dure ${patch.planWeeks} semaines au lieu de ${profile.planWeeks} : un palier dure ${nb.format(stepDaysOf(patch.planWeeks, planStepsOf(profile)))} jours suivis au lieu de ${nb.format(stepDaysOf(profile.planWeeks, planStepsOf(profile)))}.`);
    }
    if (draft.goalMode === "reduction" && (before.budget !== after.budget || before.step !== after.step)) {
      lines.push(`Aujourd'hui : palier ${before.step} (${before.budget ?? "pas de budget"}) → palier ${after.step} (${after.budget ?? "pas de budget"}).`);
    }
    if (draft.goalMode === "reduction") {
      const b = planBudgets(draft.baseline, draft.target, planStepsOf(profile));
      lines.push(`Les ${b.length} paliers : ${b.join(", ")}.`);
    }
    setPending({ patch, lines });
  };

  const save = (patch: ProfilePatch) => {
    const r = useApp.getState().updateProfile(patch);
    if (r.ok) {
      toast({ message: "Ton plan est à jour.", tone: "success" });
      setPending(null);
      setOpen(false);
    } else {
      setPending(null);
      toast(r.reason);
    }
  };

  const budgetsPreview = mode === "reduction" ? planBudgets(baseline, Math.min(target, baseline), planStepsOf(profile)) : [];
  const perPack = profile.packSize > 0 ? profile.packPrice / profile.packSize : 0;

  return (
    <Section icon={<Target />} title="Mon objectif et mon plan" id="plan">
      <dl className="flex flex-col gap-2 text-sm">
        <Row k="Objectif" v={profile.goalMode === "stop" ? `Arrêt total le ${frDate(profile.stopDay ?? "", true)}` : profile.target === 0 ? "Zéro cigarette" : `${profile.target} par jour`} />
        <Row k="Départ" v={`${profile.baseline} par jour`} />
        {profile.goalMode === "reduction" ? (
          <Row k="Plan" v={`${profile.planWeeks} semaines · ${planStepsOf(profile)} paliers de ${nb.format(stepDaysOf(profile.planWeeks, planStepsOf(profile)))} jours suivis`} />
        ) : (
          <Row k="Plan" v="30 jours sans cigarette cumulés, au moins 40 jours suivis" />
        )}
        <Row k="Paquet" v={`${eur.format(profile.packPrice)} · ${profile.packSize} cigarettes (${eur.format(perPack)} pièce)`} />
      </dl>
      <Button3D variant="ghost" block className="mt-4" icon={<Pencil size={18} />} onClick={openEditor}>
        Modifier mon objectif
      </Button3D>

      <Sheet open={open} onClose={() => setOpen(false)} title="Modifier mon plan">
        <div className="flex flex-col gap-5">
          <fieldset>
            <legend className="mb-2 text-sm font-extrabold">Mon objectif</legend>
            <div role="group" aria-label="Type d'objectif" className="flex gap-2">
              <Chip selected={mode === "reduction"} onClick={() => setMode("reduction")} className="flex-1 justify-center">
                Réduire
              </Chip>
              <Chip selected={mode === "stop"} onClick={() => setMode("stop")} className="flex-1 justify-center">
                Arrêt total
              </Chip>
            </div>
          </fieldset>

          {mode === "reduction" ? (
            <>
              <Stepper label="Objectif par jour" value={target} min={0} max={profile.goalMode === "reduction" ? profile.target : baseline} onChange={setTarget} suffix="cig." />
              <p className="-mt-3 text-xs text-ink-2">Tu peux baisser ton objectif quand tu veux. Pour le relever, il faut réinitialiser dans « Moi ».</p>
              <fieldset>
                <legend className="mb-2 text-sm font-extrabold">Durée du plan</legend>
                <div role="group" aria-label="Durée du plan" className="flex gap-2">
                  {([8, 10, 12] as const).map((w) => (
                    <Chip key={w} selected={weeks === w} onClick={() => setWeeks(w)} className="flex-1 justify-center">
                      {w} sem.
                    </Chip>
                  ))}
                </div>
                <p className="mt-2 text-sm text-ink-2">
                  {planStepsOf(profile)} paliers de {nb.format(stepDaysOf(weeks, planStepsOf(profile)))} jours suivis chacun : {budgetsPreview.join(" → ")}.
                </p>
              </fieldset>
            </>
          ) : (
            <div>
              <label htmlFor="plan-stop" className="mb-1 block text-sm font-extrabold">
                Date de ton arrêt
              </label>
              <input id="plan-stop" type="date" min={dayMin} value={stopDay} onChange={(e) => setStopDay(e.target.value)} className={inputClass} />
              <p className="mt-1 text-xs text-ink-2">Jusque-là, pas de budget : tu notes, c'est tout.</p>
            </div>
          )}

          {baselineLocked ? (
            <p className="rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">Ta consommation de départ ({profile.baseline} par jour) est verrouillée après 7 jours suivis : elle sert de repère honnête.</p>
          ) : (
            <Stepper label="Au départ, par jour" value={baseline} min={1} max={60} onChange={setBaseline} suffix="cig." />
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="plan-price" className="mb-1 block text-sm font-extrabold">
                Prix du paquet (€)
              </label>
              <input id="plan-price" type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="plan-size" className="mb-1 block text-sm font-extrabold">
                Cigarettes / paquet
              </label>
              <input id="plan-size" type="text" inputMode="numeric" value={size} onChange={(e) => setSize(e.target.value.replace(/\D/g, ""))} className={inputClass} />
            </div>
          </div>

          <Button3D block onClick={review}>
            Voir ce qui change
          </Button3D>
        </div>
      </Sheet>

      <Dialog
        open={!!pending}
        onClose={() => setPending(null)}
        title="On change ton plan ?"
        description="Voilà ce que ça change, et ce qui reste intact."
        role="alertdialog"
        actions={
          <>
            <Button3D onClick={() => pending && save(pending.patch)}>Oui, mettre à jour</Button3D>
            <Button3D variant="ghost" onClick={() => setPending(null)}>
              Pas maintenant
            </Button3D>
          </>
        }
      >
        <ul className="flex flex-col gap-1.5 text-sm">
          {pending?.lines.map((l, i) => (
            <li key={i} className="rounded-xl bg-surface-2 px-3 py-2 font-bold">
              {l}
            </li>
          ))}
          <li className="px-1 pt-1 text-ink-2">Tes jours passés, ta collection, tes créatures et ta série ne changent pas.</li>
        </ul>
      </Dialog>
    </Section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-2xl bg-surface-2 px-3 py-2">
      <dt className="text-ink-2">{k}</dt>
      <dd className="text-right font-bold">{v}</dd>
    </div>
  );
}
