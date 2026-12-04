"use client";

import { useMemo, useState } from "react";
import { Anchor, Check, Trash2, Wind } from "lucide-react";
import { Souffle } from "@/art";
import { EPISODE_PLACES, EPISODE_TRIGGERS, HELPS, SYMPTOMS, labelFor } from "@/engine";
import type { AnxietyEpisode, EpisodePlace, EpisodeTrigger, HelpId, SymptomId } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Card, Screen, Skeleton, cn, haptics, toast } from "@/ui";
import { useWellbeing } from "./hooks";
import { useSouffleLook } from "./look";
import { BackLink, BlockTitle, MultiChips, ScalePicker, SingleChips, hhmmOf, inputClass, longDay } from "./parts";
import { SosSheet, type SosTab, type SosUsed } from "./SosSheet";

const run = (fn: () => void) => {
  try {
    fn();
  } catch (e) {
    toast(e instanceof StoreError ? e.message : "Quelque chose n'a pas marché. Réessaie.");
  }
};

type When = "now" | "30" | "120" | "yesterday";
const WHENS: ReadonlyArray<{ id: When; label: string }> = [
  { id: "now", label: "Maintenant" },
  { id: "30", label: "Il y a 30 min" },
  { id: "120", label: "Il y a 2 h" },
  { id: "yesterday", label: "Hier soir" },
];
const DURATIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: "2", label: "Quelques minutes" },
  { id: "10", label: "Environ 10 min" },
  { id: "30", label: "Une demi-heure" },
  { id: "60", label: "Plus d'une heure" },
];

/** /outings/episode : noter un moment d'anxiété en moins de 20 secondes, avec ou sans exercice, et relire l'historique. */
export function EpisodeScreen() {
  const ready = useApp((s) => s.ready);
  const w = useWellbeing();
  const look = useSouffleLook();

  const [intensity, setIntensity] = useState(5);
  const [symptoms, setSymptoms] = useState<SymptomId[]>([]);
  const [place, setPlace] = useState<EpisodePlace | null>(null);
  const [trigger, setTrigger] = useState<EpisodeTrigger | null>(null);
  const [duration, setDuration] = useState<string | null>(null);
  const [helped, setHelped] = useState<HelpId[]>([]);
  const [note, setNote] = useState("");
  const [when, setWhen] = useState<When>("now");
  const [saved, setSaved] = useState(false);
  const [sos, setSos] = useState<{ open: boolean; tab: SosTab }>({ open: false, tab: "breath" });

  const groups = useMemo(() => {
    const sorted = [...w.episodes].sort((a, b) => b.ts - a.ts);
    const out: Array<{ dayKey: string; list: AnxietyEpisode[] }> = [];
    for (const e of sorted) {
      const g = out[out.length - 1];
      if (g && g.dayKey === e.dayKey) g.list.push(e);
      else out.push({ dayKey: e.dayKey, list: [e] });
    }
    return out;
  }, [w.episodes]);

  if (!ready) {
    return (
      <Screen title="Un moment difficile" tone="paper">
        <Skeleton shape="block" className="h-40" />
      </Screen>
    );
  }

  const used = (what: SosUsed) => setHelped((h) => (h.includes(what) ? h : [...h, what]));
  const openSos = (tab: SosTab) => {
    haptics.soft();
    setSos({ open: true, tab });
  };

  const reset = () => {
    setIntensity(5);
    setSymptoms([]);
    setPlace(null);
    setTrigger(null);
    setDuration(null);
    setHelped([]);
    setNote("");
    setWhen("now");
    setSaved(false);
  };

  const save = () =>
    run(() => {
      const now = useApp.getState().now;
      const ts =
        when === "30" ? now - 30 * 60_000 : when === "120" ? now - 2 * 3_600_000 : when === "yesterday" ? yesterdayEvening(now) : now;
      useApp.getState().logEpisode({ ts, intensity, symptoms, place, trigger, durationMin: duration ? Number(duration) : null, helped, note });
      haptics.success();
      setSaved(true);
    });

  const remove = (id: string) =>
    run(() => {
      const gone = useApp.getState().deleteEpisode(id);
      if (!gone) return;
      toast({ message: "Épisode retiré.", action: { label: "Annuler", onAction: () => run(() => useApp.getState().restoreEpisode(gone)) } });
    });

  return (
    <Screen title="Un moment difficile" eyebrow="Le noter, sans jugement" tone="paper">
      <BackLink />

      {saved ? (
        <Card tone="mint" padding="lg" role="status" className="mb-4 flex flex-col items-center gap-3 text-center">
          <div className="w-24">
            <Souffle mood="comfort" form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} label={false} />
          </div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <Check size={22} aria-hidden="true" /> C&apos;est noté
          </h2>
          <p className="max-w-xs text-base font-bold">Ça monte, ça redescend. Tu n&apos;as rien fait de mal. Si tu veux, on respire ensemble.</p>
          <div className="flex w-full gap-2">
            <Button3D variant="lavender" block icon={<Wind size={20} aria-hidden="true" />} onClick={() => openSos("breath")}>
              Respirer
            </Button3D>
            <Button3D variant="ghost" block icon={<Anchor size={20} aria-hidden="true" />} onClick={() => openSos("grounding")}>
              Les 5 sens
            </Button3D>
          </div>
          <Button3D variant="ghost" size="sm" onClick={reset}>
            Noter un autre moment
          </Button3D>
        </Card>
      ) : (
        <Card tone="solid" padding="lg" as="section" aria-label="Noter un épisode" className="mb-4 flex flex-col gap-5">
          <div className="flex gap-2">
            <Button3D variant="ghost" block size="sm" icon={<Wind size={18} aria-hidden="true" />} onClick={() => openSos("breath")}>
              Respirer
            </Button3D>
            <Button3D variant="ghost" block size="sm" icon={<Anchor size={18} aria-hidden="true" />} onClick={() => openSos("grounding")}>
              Les 5 sens
            </Button3D>
          </div>
          <ScalePicker value={intensity} onChange={setIntensity} label="Intensité" low="Légère" high="Très forte" />
          <div>
            <p className="mb-1 font-display text-base font-semibold">Ce que tu ressens</p>
            <MultiChips label="Symptômes ressentis" options={SYMPTOMS} value={symptoms} onChange={setSymptoms} />
          </div>
          <div>
            <p className="mb-1 font-display text-base font-semibold">Où ?</p>
            <SingleChips label="Lieu" options={EPISODE_PLACES} value={place} onChange={setPlace} />
          </div>
          <details className="rounded-2xl bg-mist/60 px-3 py-1">
            <summary className="tap-none flex min-h-tap cursor-pointer items-center font-display text-base font-semibold">Plus de détails (facultatif)</summary>
            <div className="flex flex-col gap-4 pb-3 pt-1">
              <div>
                <p className="mb-1 font-display text-base font-semibold">C&apos;était quand ?</p>
                <SingleChips label="Quand" clearable={false} options={WHENS} value={when} onChange={(v) => v && setWhen(v)} />
              </div>
              <div>
                <p className="mb-1 font-display text-base font-semibold">Ce que tu as remarqué avant</p>
                <SingleChips label="Déclencheur" options={EPISODE_TRIGGERS} value={trigger} onChange={setTrigger} />
              </div>
              <div>
                <p className="mb-1 font-display text-base font-semibold">Ça a duré</p>
                <SingleChips label="Durée" options={DURATIONS} value={duration} onChange={setDuration} />
              </div>
              <div>
                <p className="mb-1 font-display text-base font-semibold">Ce qui a aidé</p>
                <MultiChips label="Ce qui a aidé" options={HELPS} value={helped} onChange={setHelped} />
              </div>
              <div>
                <label htmlFor="ep-note" className="font-display text-base font-semibold">
                  Un mot
                </label>
                <textarea id="ep-note" rows={2} maxLength={500} className={cn(inputClass, "mt-1 min-h-[72px] py-3")} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>
          </details>
          <Button3D variant="lavender" size="lg" block onClick={save}>
            Noter ce moment
          </Button3D>
        </Card>
      )}

      <section aria-labelledby="hist-t" className="flex flex-col gap-3">
        <BlockTitle id="hist-t">Mon historique</BlockTitle>
        {groups.length === 0 ? (
          <Card tone="mist" padding="lg" className="flex flex-col items-center gap-2 text-center">
            <div className="w-20">
              <Souffle mood="sleepy" animated={false} label={false} />
            </div>
            <p className="max-w-xs text-base font-bold text-ink-2">Aucun moment noté pour l&apos;instant. Cet espace t&apos;attend pour le jour où tu en auras besoin.</p>
          </Card>
        ) : (
          groups.map((g) => (
            <div key={g.dayKey}>
              <h3 className="mb-1 font-display text-base font-semibold text-ink-2">{longDay(g.dayKey)}</h3>
              <ul className="flex list-none flex-col gap-2 p-0">
                {g.list.map((e) => (
                  <li key={e.id}>
                    <Card tone="solid" padding="sm" className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-10 min-w-[2.75rem] items-center justify-center rounded-full bg-lav-soft px-2 font-display text-lg font-bold tabular-nums text-lav-text" aria-label={`Intensité ${e.intensity} sur 10`}>
                        {e.intensity}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-base font-semibold">
                          {hhmmOf(e.ts)}
                          {e.place ? ` · ${labelFor(EPISODE_PLACES, e.place)}` : ""}
                          {e.durationMin ? ` · ${e.durationMin} min` : ""}
                        </p>
                        {e.symptoms.length ? <p className="text-sm font-bold text-ink-2">{e.symptoms.map((s) => labelFor(SYMPTOMS, s).toLowerCase()).join(", ")}</p> : null}
                        {e.trigger ? <p className="text-sm font-bold text-ink-2">Remarqué : {labelFor(EPISODE_TRIGGERS, e.trigger).toLowerCase()}</p> : null}
                        {e.helped.length ? <p className="text-sm font-bold text-mint-text">A aidé : {e.helped.map((h) => labelFor(HELPS, h).toLowerCase()).join(", ")}</p> : null}
                        {e.note ? <p className="mt-1 text-sm font-semibold italic text-ink-2">{e.note}</p> : null}
                      </div>
                      <button type="button" aria-label={`Retirer l'épisode de ${hhmmOf(e.ts)}`} onClick={() => remove(e.id)} className="tap-none inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 active:bg-mist">
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </Card>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <SosSheet open={sos.open} onClose={() => setSos((s) => ({ ...s, open: false }))} tab={sos.tab} onTab={(tab) => setSos({ open: true, tab })} onUsed={used} />
    </Screen>
  );
}

/** Hier à 20 h, heure de l'appareil. */
function yesterdayEvening(now: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  d.setHours(20, 0, 0, 0);
  return d.getTime();
}
