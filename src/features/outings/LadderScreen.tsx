"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowDownUp, ArrowUp, Check, CircleDashed, Footprints, Library, Pencil, Plus, Sprout, Users } from "lucide-react";
import { Souffle } from "@/art";
import { LADDER_PLACES, OUTING_LIBRARY } from "@/engine";
import type { LadderItem, LadderPlace, LadderStatus, RungState, RungView } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Card, Screen, Sheet, Skeleton, cn, haptics, toast } from "@/ui";
import { useLadder } from "./hooks";
import { useSouffleLook } from "./look";
import { BackLink, DifficultyDots, ScalePicker, SingleChips, inputClass } from "./parts";
import { ProgressRing } from "./ProgressRing";

const STATE_TEXT: Record<RungState, string> = { acquise: "Apprivoisée", en_cours: "En cours", a_venir: "À venir", sautee: "Sautée" };
const STATE_TONE: Record<RungState, string> = {
  acquise: "bg-mint-soft text-mint-text",
  en_cours: "bg-lav-soft text-lav-text",
  a_venir: "bg-mist text-ink-2",
  sautee: "bg-mist text-ink-2",
};

function StateIcon({ state }: { state: RungState }) {
  if (state === "acquise") return <Check size={18} strokeWidth={3} aria-hidden="true" />;
  if (state === "en_cours") return <Sprout size={18} aria-hidden="true" />;
  if (state === "sautee") return <CircleDashed size={18} aria-hidden="true" />;
  return <Footprints size={18} aria-hidden="true" />;
}

const run = (fn: () => void) => {
  try {
    fn();
  } catch (e) {
    toast(e instanceof StoreError ? e.message : "Quelque chose n'a pas marché. Réessaie.");
  }
};

/** /outings/ladder : l'échelle de situations, du plus doux au plus exigeant. */
export function LadderScreen() {
  const { rungs, level, progress } = useLadder();
  const ready = useApp((s) => s.ready);
  const look = useSouffleLook();
  const [library, setLibrary] = useState(false);
  const [editor, setEditor] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });

  const sortedByDifficulty = useMemo(() => rungs.every((r, i) => i === 0 || rungs[i - 1].item.difficulty <= r.item.difficulty), [rungs]);
  const frontierId = rungs.find((r) => r.state === "en_cours")?.item.id;

  if (!ready) {
    return (
      <Screen title="Mon échelle" tone="paper">
        <Skeleton shape="block" className="h-40" />
      </Screen>
    );
  }

  const remove = (id: string) =>
    run(() => {
      const gone = useApp.getState().removeLadderItem(id);
      if (!gone) return;
      toast({ message: "Situation retirée.", action: { label: "Annuler", onAction: () => run(() => useApp.getState().restoreLadderItem(gone)) } });
    });

  return (
    <Screen title="Mon échelle" eyebrow="Du plus doux au plus exigeant" tone="paper">
      <BackLink />
      <p className="mb-4 text-base font-bold text-ink-2">
        Tu choisis les situations qui te concernent, tu estimes leur difficulté à ta façon, tu avances dans l&apos;ordre que tu veux. Tu peux répéter une marche, redescendre ou en sauter une : ton échelle est à toi.
      </p>

      <div className="mb-4 flex gap-2">
        <Button3D variant="lavender" block icon={<Library size={20} aria-hidden="true" />} onClick={() => setLibrary(true)}>
          Bibliothèque
        </Button3D>
        <Button3D variant="ghost" block icon={<Plus size={20} aria-hidden="true" />} onClick={() => setEditor({ open: true, id: null })}>
          Sur mesure
        </Button3D>
      </div>

      {rungs.length === 0 ? (
        <Card tone="solid" padding="lg" className="flex flex-col items-center gap-3 text-center">
          <div className="w-28">
            <Souffle mood="calm" form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} label={false} />
          </div>
          <h2 className="font-display text-2xl font-semibold">Ton échelle est vide</h2>
          <p className="max-w-xs text-base font-bold text-ink-2">
            Pars de la bibliothèque : une trentaine de situations déjà classées. Tu gardes celles qui te parlent, et tu ajustes leur difficulté.
          </p>
          <Button3D variant="lavender" onClick={() => setLibrary(true)}>
            Choisir dans la bibliothèque
          </Button3D>
        </Card>
      ) : (
        <>
          <Card tone="solid" padding="md" className="mb-4 flex items-center gap-4">
            <ProgressRing acquired={progress.acquired} total={progress.total} size={76} />
            <p className="min-w-0 flex-1 text-base font-bold leading-snug">
              {progress.acquired} situation{progress.acquired > 1 ? "s" : ""} apprivoisée{progress.acquired > 1 ? "s" : ""} sur {progress.total}.{" "}
              <span className="text-ink-2">{level === null ? "Une situation devient apprivoisée après quelques sorties calmes." : `Niveau confortable : ${level} sur 10.`}</span>
            </p>
          </Card>

          <ol className="flex list-none flex-col gap-2 p-0" aria-label="Mes situations, du plus doux au plus exigeant">
            {rungs.map((r, i) => (
              <RungRow
                key={r.item.id}
                r={r}
                index={i}
                last={i === rungs.length - 1}
                frontier={r.item.id === frontierId}
                onOpen={() => setEditor({ open: true, id: r.item.id })}
                onMove={(d) => run(() => useApp.getState().moveLadderItem(r.item.id, d))}
              />
            ))}
          </ol>

          {!sortedByDifficulty ? (
            <Button3D variant="ghost" block className="mt-3" icon={<ArrowDownUp size={20} aria-hidden="true" />} onClick={() => run(() => useApp.getState().sortLadderByDifficulty())}>
              Remettre par difficulté
            </Button3D>
          ) : null}
          <p className="mt-4 text-center text-sm font-bold text-ink-2">Une situation devient « apprivoisée » quand tes dernières sorties s&apos;y sont bien passées. Sinon, on la refait ou on redescend, sans compter.</p>
        </>
      )}

      <LibrarySheet open={library} onClose={() => setLibrary(false)} />
      <ItemSheet open={editor.open} id={editor.id} onClose={() => setEditor((e) => ({ ...e, open: false }))} onRemove={remove} />
    </Screen>
  );
}

function RungRow({ r, index, last, frontier, onOpen, onMove }: { r: RungView; index: number; last: boolean; frontier: boolean; onOpen: () => void; onMove: (d: -1 | 1) => void }) {
  const it = r.item;
  return (
    <li>
      <Card tone="solid" padding="none" className={cn("flex items-stretch overflow-hidden", it.status === "skipped" && "opacity-75", frontier && "ring-2 ring-lav")}>
        <button type="button" onClick={onOpen} className="tap-none flex min-h-[64px] min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left active:bg-mist/50" aria-label={`${it.name}, ${STATE_TEXT[r.state]}, difficulté ${it.difficulty} sur 10. Modifier`}>
          <span aria-hidden="true" className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", STATE_TONE[r.state])}>
            <StateIcon state={r.state} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-semibold leading-tight">{it.name}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold text-ink-2">
              <DifficultyDots value={it.difficulty} />
              <span className="inline-flex items-center gap-1">
                <Users size={12} aria-hidden="true" />
                {it.accompanied ? "accompagnée" : "seule"}
              </span>
              {it.detail ? <span className="truncate">· {it.detail}</span> : null}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-extrabold", STATE_TONE[r.state])}>{frontier ? "Prochain palier" : STATE_TEXT[r.state]}</span>
              {r.attempts > 0 ? (
                <span className="text-xs font-bold text-ink-2">
                  {r.attempts} essai{r.attempts > 1 ? "s" : ""}
                </span>
              ) : null}
            </span>
          </span>
          <Pencil size={16} className="shrink-0 text-ink-2" aria-hidden="true" />
        </button>
        <div className="flex flex-col border-l border-line">
          <button
            type="button"
            aria-label={`Monter « ${it.name} »`}
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="tap-none flex min-h-[44px] w-12 flex-1 items-center justify-center text-ink-2 active:bg-mist disabled:opacity-25"
          >
            <ArrowUp size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Descendre « ${it.name} »`}
            disabled={last}
            onClick={() => onMove(1)}
            className="tap-none flex min-h-[44px] w-12 flex-1 items-center justify-center border-t border-line text-ink-2 active:bg-mist disabled:opacity-25"
          >
            <ArrowDown size={20} aria-hidden="true" />
          </button>
        </div>
      </Card>
    </li>
  );
}

// ───────────── Bibliothèque ─────────────

function LibrarySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ladder = useApp((s) => s.wellbeing.ladder);
  const [place, setPlace] = useState<LadderPlace | "all">("all");
  const [picked, setPicked] = useState<string[]>([]);
  const have = useMemo(() => new Set(ladder.map((x) => x.templateId).filter(Boolean)), [ladder]);
  const list = OUTING_LIBRARY.filter((t) => place === "all" || t.place === place);

  const close = () => {
    setPicked([]);
    onClose();
  };
  const add = () =>
    run(() => {
      const added = useApp.getState().addLadderTemplates(picked);
      toast({ message: added.length === 1 ? "Situation ajoutée à ton échelle." : `${added.length} situations ajoutées à ton échelle.`, tone: "success" });
      close();
    });

  return (
    <Sheet open={open} onClose={close} title="Bibliothèque de situations">
      <p className="mb-3 text-sm font-bold text-ink-2">Choisis celles qui te concernent. Tu pourras ajuster la difficulté de chacune ensuite.</p>
      <div role="radiogroup" aria-label="Filtrer par lieu" className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
        {([{ id: "all", label: "Toutes" }, ...LADDER_PLACES] as Array<{ id: LadderPlace | "all"; label: string }>).map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={place === p.id}
            onClick={() => {
              haptics.select();
              setPlace(p.id);
            }}
            className={cn("tap-none min-h-tap shrink-0 rounded-2xl border-2 px-3.5 font-body text-sm font-extrabold", place === p.id ? "border-lav-d bg-lav-soft" : "border-line bg-surface")}
          >
            {p.label}
          </button>
        ))}
      </div>
      <ul className="flex list-none flex-col gap-2 p-0 pb-2">
        {list.map((t) => {
          const owned = have.has(t.id);
          const on = picked.includes(t.id);
          return (
            <li key={t.id}>
              <button
                type="button"
                disabled={owned}
                aria-pressed={on}
                onClick={() => {
                  haptics.select();
                  setPicked((p) => (on ? p.filter((x) => x !== t.id) : [...p, t.id]));
                }}
                className={cn(
                  "tap-none flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left transition-colors",
                  on ? "border-lav-d bg-lav-soft" : "border-line bg-surface",
                  owned && "opacity-60",
                )}
              >
                <span aria-hidden="true" className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2", on || owned ? "border-lav-d bg-lav text-lav-ink" : "border-line")}>
                  {on || owned ? <Check size={16} strokeWidth={3} /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-semibold leading-tight">{t.name}</span>
                  <span className="flex flex-wrap items-center gap-x-2 text-xs font-extrabold text-ink-2">
                    <DifficultyDots value={t.difficulty} />
                    <span>{owned ? "Déjà dans ton échelle" : t.detail}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="sticky bottom-0 -mx-5 bg-surface px-5 pb-1 pt-2">
        <Button3D variant="lavender" size="lg" block disabled={picked.length === 0} onClick={add}>
          {picked.length === 0 ? "Choisis une situation" : `Ajouter ${picked.length} situation${picked.length > 1 ? "s" : ""}`}
        </Button3D>
      </div>
    </Sheet>
  );
}

// ───────────── Création et modification ─────────────

function ItemSheet({ open, id, onClose, onRemove }: { open: boolean; id: string | null; onClose: () => void; onRemove: (id: string) => void }) {
  const { rungs } = useLadder();
  const rung = id ? rungs.find((r) => r.item.id === id) : undefined;
  // La feuille se remonte à chaque ouverture (clé) pour repartir des valeurs de la situation.
  return (
    <Sheet open={open} onClose={onClose} title={id ? "Modifier la situation" : "Une situation sur mesure"}>
      {open ? <ItemForm key={id ?? "new"} rung={rung} onClose={onClose} onRemove={onRemove} /> : null}
    </Sheet>
  );
}

function ItemForm({ rung, onClose, onRemove }: { rung: RungView | undefined; onClose: () => void; onRemove: (id: string) => void }) {
  const it: LadderItem | undefined = rung?.item;
  const [name, setName] = useState(it?.name ?? "");
  const [difficulty, setDifficulty] = useState<number>(it?.difficulty ?? 3);
  const [accompanied, setAccompanied] = useState<boolean>(it?.accompanied ?? false);
  const [place, setPlace] = useState<LadderPlace>(it?.place ?? "quartier");
  const [detail, setDetail] = useState(it?.detail ?? "");

  const save = () =>
    run(() => {
      if (it) useApp.getState().updateLadderItem(it.id, { name, difficulty, accompanied, place, detail: detail || null });
      else useApp.getState().addLadderItem({ name, difficulty, accompanied, place, detail });
      toast({ message: it ? "C'est enregistré." : "Situation ajoutée à ton échelle.", tone: "success" });
      onClose();
    });
  const setStatus = (status: LadderStatus, message: string) =>
    run(() => {
      if (!it) return;
      useApp.getState().updateLadderItem(it.id, { status });
      toast(message);
      onClose();
    });

  return (
    <form
      className="flex flex-col gap-5 pb-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div>
        <label htmlFor="item-name" className="font-display text-base font-semibold">
          Nom de la situation
        </label>
        <input id="item-name" className={cn(inputClass, "mt-1 h-12")} value={name} maxLength={60} placeholder="Ex. aller chercher le pain" onChange={(e) => setName(e.target.value)} autoFocus={!it} />
      </div>
      <ScalePicker
        value={difficulty}
        onChange={setDifficulty}
        label="Difficulté estimée"
        low="Très facile"
        high="Très difficile"
        hint="Ce que tu ressens à l'idée de le faire aujourd'hui, pas ce qu'on « devrait » ressentir."
      />
      <div>
        <p className="mb-1 font-display text-base font-semibold">Seule ou accompagnée ?</p>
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
        <p className="mb-1 font-display text-base font-semibold">Où ?</p>
        <SingleChips label="Lieu" clearable={false} options={LADDER_PLACES} value={place} onChange={(v) => v && setPlace(v)} />
      </div>
      <div>
        <label htmlFor="item-detail" className="font-display text-base font-semibold">
          Durée ou distance <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span>
        </label>
        <input id="item-detail" className={cn(inputClass, "mt-1 h-12")} value={detail} maxLength={80} placeholder="Ex. 10 minutes, jusqu'au coin de la rue" onChange={(e) => setDetail(e.target.value)} />
      </div>

      {rung && rung.attempts > 0 ? (
        <p className="rounded-2xl bg-mist/70 p-3 text-sm font-bold text-ink-2">
          {rung.attempts} essai{rung.attempts > 1 ? "s" : ""}, dont {rung.done} mené{rung.done > 1 ? "s" : ""} à terme.{" "}
          {rung.state === "acquise" ? "Cette situation est apprivoisée." : rung.lastHard ? "La dernière était costaude : tu peux la refaire ou redescendre." : "Chaque essai compte."}
        </p>
      ) : null}

      <Button3D variant="lavender" size="lg" block type="submit">
        {it ? "Enregistrer" : "Ajouter à mon échelle"}
      </Button3D>

      {it ? (
        <div className="flex flex-col gap-1">
          {it.status === "active" ? (
            <>
              <Button3D variant="ghost" block type="button" onClick={() => setStatus("mastered", "Super : cette situation est marquée apprivoisée.")}>
                Je me sens à l&apos;aise avec celle-ci
              </Button3D>
              <Button3D variant="ghost" block type="button" onClick={() => setStatus("skipped", "Palier sauté. Tu pourras le remettre quand tu veux.")}>
                Sauter ce palier
              </Button3D>
            </>
          ) : (
            <Button3D variant="ghost" block type="button" onClick={() => setStatus("active", "Remise dans ton échelle.")}>
              Remettre en jeu
            </Button3D>
          )}
          <Button3D
            variant="ghost"
            block
            type="button"
            onClick={() => {
              onRemove(it.id);
              onClose();
            }}
          >
            Retirer de mon échelle
          </Button3D>
          <p className="text-center text-xs font-bold text-ink-2">Les sorties déjà faites sur cette situation restent dans tes statistiques.</p>
        </div>
      ) : null}
    </form>
  );
}
