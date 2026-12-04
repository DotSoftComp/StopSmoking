"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { BookHeart, Cigarette, Home, LifeBuoy, Sparkles } from "lucide-react";
import { Souffle } from "@/art";
import { HELPS, afterOutingPhrase, anticipationPhrase, smokeLinks, timerPhrase } from "@/engine";
import type { HelpId, Outing, OutingOutcome } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Card, Pill, Sky, SpeechBubble, haptics, springBouncy, springSoft, toast, useConfetti } from "@/ui";
import { BackButton } from "@/features/craving/BackButton";
import { formatClock } from "@/features/craving/breath";
import { useSecondClock } from "@/features/craving/useSecondClock";
import { useSouffleLook } from "./look";
import { FaceScale, MultiChips, ScalePicker, SingleChips, durationLabel, inputClass } from "./parts";
import { SosSheet, type SosTab, type SosUsed } from "./SosSheet";

type Phase = "before" | "during" | "after" | "done";

const run = (fn: () => void) => {
  try {
    fn();
  } catch (e) {
    toast(e instanceof StoreError ? e.message : "Quelque chose n'a pas marché. Réessaie.");
  }
};

/** Les trois façons de raconter une sortie. « Reportée » se choisit avant de partir, pas après. */
const AFTER_OUTCOMES: ReadonlyArray<{ id: OutingOutcome; label: string }> = [
  { id: "faite", label: "J'ai fait ce que je voulais" },
  { id: "partielle", label: "J'ai écourté la sortie" },
  { id: "tentee", label: "J'ai essayé, sans aller au bout" },
];

/** L'identifiant d'une sortie dans l'adresse (/outings/go/<id>), lu côté client pour que la page marche aussi hors ligne. */
function useOutingId(): string {
  const pathname = usePathname();
  return useMemo(() => {
    const last = (pathname ?? "").split("/").filter(Boolean).pop() ?? "";
    try {
      return decodeURIComponent(last);
    } catch {
      return last;
    }
  }, [pathname]);
}

/** /outings/go/[id] : avant, pendant, après une sortie. L'état vit dans la base (horodatages) : il survit à un rechargement. */
export function GoScreen() {
  const router = useRouter();
  const id = useOutingId();
  const ready = useApp((s) => s.ready);
  const outing = useApp((s) => s.wellbeing.outings.find((o) => o.id === id));
  const look = useSouffleLook();
  const [forcedAfter, setForcedAfter] = useState(false);
  const [preset, setPreset] = useState<OutingOutcome | null>(null);

  if (!ready) return null;
  const goHub = () => router.push("/outings");

  let phase: Phase | null = null;
  if (outing) phase = outing.outcome !== null ? "done" : outing.endedAt !== undefined || forcedAfter ? "after" : outing.startedAt !== undefined ? "during" : "before";

  return (
    <Sky phase="dusk" className="flex min-h-dvh-safe flex-col">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))]">
        {!outing || !phase ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <div className="w-40">
              <Souffle mood="calm" form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} label={false} />
            </div>
            <h1 className="font-display text-2xl font-bold text-onsky">Cette sortie est introuvable</h1>
            <p className="max-w-xs text-base font-bold text-onsky">Elle a peut-être été supprimée. Tu peux en préparer une autre quand tu veux.</p>
            <Button3D size="lg" onClick={goHub}>
              Retour à mes sorties
            </Button3D>
          </div>
        ) : phase === "before" ? (
          <Before outing={outing} look={look} onBack={goHub} onForceAfter={() => (setPreset("tentee"), setForcedAfter(true))} />
        ) : phase === "during" ? (
          <During
            outing={outing}
            look={look}
            onBack={goHub}
            onEnd={(p) => {
              setPreset(p);
              run(() => useApp.getState().endOuting(outing.id));
            }}
          />
        ) : phase === "after" ? (
          <After outing={outing} preset={preset} onBack={goHub} />
        ) : (
          <Done outing={outing} look={look} onHub={goHub} />
        )}
      </div>
    </Sky>
  );
}

type Look = ReturnType<typeof useSouffleLook>;

function Head({ onBack, title }: { onBack: () => void; title: string }) {
  return (
    <header className="mb-3 flex items-center gap-3">
      <BackButton onClick={onBack} label="Retour à mes sorties" />
      <h1 className="font-display text-2xl font-bold text-onsky">{title}</h1>
    </header>
  );
}

// ───────────── Avant ─────────────

function Before({ outing, look, onBack, onForceAfter }: { outing: Outing; look: Look; onBack: () => void; onForceAfter: () => void }) {
  const router = useRouter();
  const [before, setBefore] = useState<number | null>(outing.anxietyBefore);
  const [accompanied, setAccompanied] = useState(outing.accompanied);
  const [goal, setGoal] = useState(outing.goal ?? "");
  const rung = useApp((s) => s.wellbeing.ladder.find((x) => x.id === outing.itemId));

  const save = () => useApp.getState().updateOuting(outing.id, { anxietyBefore: before, accompanied, goal });
  return (
    <motion.div className="flex flex-1 flex-col gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={springSoft}>
      <Head onBack={onBack} title="Avant de partir" />
      <div className="flex items-end gap-3">
        <div className="w-16 shrink-0">
          <Souffle mood="calm" form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} animated={false} label={false} />
        </div>
        <SpeechBubble tail="left" className="flex-1 !text-left">
          Tu n&apos;as rien à réussir : tu essaies. Prends ton temps.
        </SpeechBubble>
      </div>
      <Card tone="solid" padding="lg" as="section" aria-label={outing.label} className="flex flex-col gap-5">
        <div>
          <h2 className="font-display text-2xl font-semibold leading-tight">{outing.label}</h2>
          {rung?.detail ? <p className="text-sm font-bold text-ink-2">{rung.detail}</p> : null}
        </div>
        <ScalePicker value={before} onChange={setBefore} label="Quelle anxiété tu prévois ?" hint="Ce que tu ressens à l'idée d'y aller, juste maintenant. Il n'y a pas de bonne réponse." />
        <div>
          <p className="mb-1 font-display text-base font-semibold">Tu y vas…</p>
          <SingleChips
            label="Seule ou accompagnée"
            clearable={false}
            options={[
              { id: "seule", label: "Seule" },
              { id: "accompagnee", label: "Accompagnée" },
            ]}
            value={accompanied ? "accompagnee" : "seule"}
            onChange={(v) => setAccompanied(v === "accompagnee")}
          />
        </div>
        <div>
          <label htmlFor="goal" className="font-display text-base font-semibold">
            Ton objectif, en une phrase <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span>
          </label>
          <input id="goal" className={`${inputClass} mt-1 h-12`} value={goal} maxLength={120} placeholder="Ex. aller jusqu'au bout de la rue et revenir" onChange={(e) => setGoal(e.target.value)} />
        </div>
      </Card>
      <div className="mt-auto flex flex-col gap-1 pt-2">
        <Button3D
          size="lg"
          block
          onClick={() =>
            run(() => {
              save();
              useApp.getState().beginOuting(outing.id);
            })
          }
        >
          C&apos;est parti
        </Button3D>
        <Button3D
          variant="ghost"
          block
          onClick={() =>
            run(() => {
              save();
              useApp.getState().finishOuting(outing.id, "reportee");
              toast({ message: "Pas de souci : ce sera pour une autre fois.", tone: "lavender" });
              router.push("/outings");
            })
          }
        >
          Pas maintenant
        </Button3D>
        <Button3D
          variant="ghost"
          size="sm"
          block
          onClick={() => {
            run(save);
            onForceAfter();
          }}
        >
          J&apos;ai essayé, sans réussir à partir
        </Button3D>
      </div>
    </motion.div>
  );
}

// ───────────── Pendant ─────────────

function During({ outing, look, onBack, onEnd }: { outing: Outing; look: Look; onBack: () => void; onEnd: (suggest: OutingOutcome) => void }) {
  const now = useSecondClock(true);
  const [sos, setSos] = useState<{ open: boolean; tab: SosTab }>({ open: false, tab: "breath" });
  const started = outing.startedAt ?? 0;
  const elapsed = now > 0 ? Math.max(0, Math.floor((now - started) / 1000)) : 0;

  const openSos = () => {
    haptics.soft();
    // Un seul comptage par ouverture, même si la personne change d'onglet dans la feuille.
    run(() => useApp.getState().noteSos(outing.id));
    setSos({ open: true, tab: "breath" });
  };

  // Ce que la personne a utilisé pendant la sortie est gardé tout de suite : « ce qui a aidé » sera déjà coché au bilan.
  const used = (what: SosUsed) => {
    const current = useApp.getState().wellbeing.outings.find((o) => o.id === outing.id)?.helped ?? [];
    if (!current.includes(what)) run(() => useApp.getState().updateOuting(outing.id, { helped: [...current, what] }));
  };

  const clock = elapsed >= 3600 ? `${Math.floor(elapsed / 3600)}:${formatClock(elapsed % 3600)}` : formatClock(elapsed);
  return (
    <motion.div className="flex flex-1 flex-col gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={springSoft}>
      <Head onBack={onBack} title="Dehors" />
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="w-[clamp(84px,16dvh,130px)]">
          <Souffle mood="calm" form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} label="Souffle t'accompagne" />
        </div>
        <p className="font-display text-lg font-semibold text-onsky">{outing.label}</p>
        <p className="font-display text-6xl font-bold tabular-nums text-onsky" aria-hidden="true">
          {clock}
        </p>
        <p className="sr-only" role="timer">
          Dehors depuis {durationLabel(elapsed)}
        </p>
        <p aria-live="off" className="max-w-xs text-base font-bold text-onsky-2">
          {timerPhrase(elapsed, outing.id)}
        </p>
        {outing.goal ? <Pill tone="glass">Objectif : {outing.goal}</Pill> : null}
      </div>

      <div className="mt-auto flex flex-col gap-2 pt-3">
        <Button3D variant="lavender" size="lg" block className="!min-h-[84px] !text-2xl" icon={<LifeBuoy size={32} aria-hidden="true" />} onClick={openSos}>
          SOS
        </Button3D>
        <p className="text-center text-sm font-extrabold text-onsky-2">Respirer ou reprendre pied, sans quitter l&apos;écran</p>
        <Button3D size="lg" block onClick={() => onEnd("faite")}>
          J&apos;ai fini
        </Button3D>
        <Button3D variant="ghost" block icon={<Home size={20} aria-hidden="true" />} onClick={() => onEnd(elapsed < 180 ? "tentee" : "partielle")}>
          Je rentre
        </Button3D>
        <p className="text-center text-xs font-bold text-onsky-2">Rentrer quand tu en as besoin, c&apos;est ok : ça compte quand même.</p>
      </div>

      <SosSheet open={sos.open} onClose={() => setSos((s) => ({ ...s, open: false }))} tab={sos.tab} onTab={(tab) => setSos({ open: true, tab })} onUsed={used} />
    </motion.div>
  );
}

// ───────────── Après ─────────────

function After({ outing, preset, onBack }: { outing: Outing; preset: OutingOutcome | null; onBack: () => void }) {
  const smokes = useApp((s) => s.journal.smokes);
  const [outcome, setOutcome] = useState<OutingOutcome | null>(preset);
  const [peak, setPeak] = useState<number | null>(outing.peak);
  const [end, setEnd] = useState<number | null>(outing.anxietyEnd);
  const [helped, setHelped] = useState<HelpId[]>(outing.helped);
  const [mood, setMood] = useState(outing.mood);
  const [note, setNote] = useState(outing.note ?? "");
  const [busy, setBusy] = useState(false);

  const links = useMemo(() => {
    const m = smokeLinks(smokes, [{ ...outing, outcome: outing.outcome ?? "faite" }], []);
    const c = { before: 0, during: 0, after: 0 };
    for (const v of m.values()) if (v.outing) c[v.outing] += 1;
    return c;
  }, [smokes, outing]);

  const addSmoke = (when: "before" | "during" | "after") =>
    run(() => {
      const start = outing.startedAt ?? outing.ts;
      const finish = outing.endedAt ?? start;
      const wanted = when === "before" ? start - 10 * 60_000 : when === "during" ? start + Math.floor((finish - start) / 2) : finish + 5 * 60_000;
      const ts = Math.min(wanted, Date.now());
      const sid = useApp.getState().logSmoke({ ts, ...(when === "during" ? { context: { place: "sortie" } } : {}) });
      toast({ message: "C'est noté, sans jugement.", action: { label: "Annuler", onAction: () => useApp.getState().undoSmoke(sid) } });
    });

  const save = () => {
    if (!outcome) return;
    setBusy(true);
    run(() => {
      useApp.getState().finishOuting(outing.id, outcome, { peak, anxietyEnd: end, helped, mood, note });
      haptics.success();
    });
    setBusy(false);
  };

  return (
    <motion.div className="flex flex-1 flex-col gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={springSoft}>
      <Head onBack={onBack} title="Ton petit bilan" />
      <p className="text-base font-bold text-onsky">Quoi que ça ait donné, tu as essayé. Dis-moi comment ça s&apos;est passé, si tu veux.</p>
      <Card tone="solid" padding="lg" as="section" aria-label="Bilan de la sortie" className="flex flex-col gap-5">
        <div>
          <p className="mb-1 font-display text-base font-semibold">Comment ça s&apos;est passé ?</p>
          <div role="radiogroup" aria-label="Issue de la sortie" className="flex flex-col gap-2">
            {AFTER_OUTCOMES.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={outcome === o.id}
                onClick={() => {
                  haptics.select();
                  setOutcome(o.id);
                }}
                className={`tap-none min-h-[52px] rounded-2xl border-2 px-4 text-left font-display text-base font-semibold transition-colors ${outcome === o.id ? "border-lav-d bg-lav-soft" : "border-line bg-surface"}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <ScalePicker value={peak} onChange={setPeak} label="Le moment le plus fort" hint="Le pic d'anxiété pendant la sortie (facultatif)." />
        <ScalePicker value={end} onChange={setEnd} label="À la fin" hint="Comment c'était en rentrant (facultatif)." />
        <div>
          <p className="mb-1 font-display text-base font-semibold">Ce qui a aidé</p>
          <MultiChips label="Ce qui a aidé" options={HELPS} value={helped} onChange={setHelped} />
        </div>
        <div>
          <p className="mb-1 font-display text-base font-semibold">Comment tu te sens maintenant ?</p>
          <FaceScale label="Humeur après la sortie, de 1 à 5" value={mood} allowClear onChange={setMood} />
        </div>
        <div>
          <label htmlFor="note" className="font-display text-base font-semibold">
            Un mot pour toi <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span>
          </label>
          <textarea id="note" rows={3} maxLength={500} className={`${inputClass} mt-1 min-h-[88px] py-3`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ce que tu as remarqué, ce que tu referais…" />
        </div>
        <details className="rounded-2xl bg-mist/60 px-3 py-1">
          <summary className="tap-none flex min-h-tap cursor-pointer items-center gap-2 font-display text-base font-semibold">
            <Cigarette size={18} aria-hidden="true" /> Cigarettes autour de cette sortie
          </summary>
          <p className="mb-2 text-sm font-bold text-ink-2">
            Déjà notées : {links.before} avant, {links.during} pendant, {links.after} après. Tu peux en ajouter une ici, sans double saisie : elle apparaîtra aussi dans ton journal.
          </p>
          <div className="mb-2 flex flex-wrap gap-2">
            <Button3D variant="ghost" size="sm" onClick={() => addSmoke("before")}>
              Avant
            </Button3D>
            <Button3D variant="ghost" size="sm" onClick={() => addSmoke("during")}>
              Pendant
            </Button3D>
            <Button3D variant="ghost" size="sm" onClick={() => addSmoke("after")}>
              Après
            </Button3D>
          </div>
        </details>
      </Card>
      <div className="mt-auto flex flex-col gap-1 pt-2">
        <Button3D size="lg" block disabled={!outcome} loading={busy} onClick={save}>
          {outcome ? "Enregistrer" : "Choisis comment ça s'est passé"}
        </Button3D>
        <Button3D variant="ghost" block onClick={onBack}>
          Plus tard
        </Button3D>
      </div>
    </motion.div>
  );
}

// ───────────── Fini ─────────────

function Done({ outing, look, onHub }: { outing: Outing; look: Look; onHub: () => void }) {
  const router = useRouter();
  const [confetti, fire] = useConfetti(40);
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    if (outing.outcome === "reportee") return;
    // Visite toute récente seulement : revoir une sortie ancienne ne relance pas la fête.
    if (Date.now() - (outing.endedAt ?? outing.ts) < 10 * 60_000) fire();
  }, [outing, fire]);

  const outcome = outing.outcome ?? "faite";
  const phrase = afterOutingPhrase(outcome, outing.id);
  const extra = anticipationPhrase(outing.anxietyBefore, outing.peak);
  return (
    <motion.div className="flex flex-1 flex-col items-center justify-center gap-4 text-center" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={springBouncy}>
      {confetti}
      <div className="w-[min(50vw,200px)]">
        <Souffle mood={outcome === "reportee" ? "calm" : "cheer"} form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} bounceKey={outing.id} label="Souffle est content de toi" />
      </div>
      <h1 className="font-display text-3xl font-bold text-onsky">{outcome === "reportee" ? "C'est noté" : "Merci d'avoir essayé"}</h1>
      <p className="max-w-xs text-lg font-bold text-onsky">{phrase}</p>
      {extra ? <p className="max-w-xs text-sm font-bold text-onsky-2">{extra}</p> : null}
      <div className="flex flex-wrap justify-center gap-2">
        {outing.durationSec ? <Pill tone="glass">{durationLabel(outing.durationSec)} dehors</Pill> : null}
        {outcome !== "reportee" ? (
          <Pill tone="sun" icon={<Sparkles />}>
            Ça compte pour ton œuf
          </Pill>
        ) : null}
      </div>
      <div className="mt-3 flex w-full max-w-sm flex-col gap-1">
        <Button3D size="lg" block onClick={onHub}>
          Retour à mes sorties
        </Button3D>
        <Button3D variant="ghost" block icon={<BookHeart size={20} aria-hidden="true" />} onClick={() => router.push("/outings/carnet")}>
          Écrire dans mon carnet
        </Button3D>
      </div>
    </motion.div>
  );
}
