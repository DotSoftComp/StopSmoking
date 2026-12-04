"use client";

import { Fragment, useCallback, useDeferredValue, useMemo, useState } from "react";
import { ArrowRight, BookOpen, LayoutGrid, Network, Search, SlidersHorizontal, Trophy, X } from "lucide-react";
import { Souffle } from "@/art";
import { CATALOG } from "@/data";
import type { CollectionView, CreatureEntry } from "@/store";
import { Button3D, Card, Chip, EmptyState, cn, haptics } from "@/ui";
import { MeterBar } from "@/ui/MeterBar";
import { CreatureCard } from "./CreatureCard";
import { CreatureSheet } from "./CreatureSheet";
import { EggCard } from "./EggCard";
import { FiltersSheet } from "./FiltersSheet";
import { HistorySheet } from "./HistorySheet";
import { NO_FILTERS, matches, sheetFilterCount } from "./filters";
import type { DexFilters, Status } from "./filters";
import { cleanHint, fold, frDate } from "./format";

type View = "grid" | "family";

const STATUS: Array<{ id: Status; label: string }> = [
  { id: "all", label: "Tout" },
  { id: "found", label: "Découvertes" },
  { id: "todo", label: "À découvrir" },
];

export function CollectionTab({ col }: { col: CollectionView }) {
  const [filters, setFilters] = useState<DexFilters>(NO_FILTERS);
  const [view, setView] = useState<View>("grid");
  const [openId, setOpenId] = useState<string | null>(null);
  const [filterSheet, setFilterSheet] = useState(false);
  const [history, setHistory] = useState(false);
  const open = useCallback((id: string) => setOpenId(id), []);

  const deferred = useDeferredValue(filters.query);
  const q = fold(deferred);
  const shown = useMemo(() => col.creatures.filter((e) => matches(e, filters, q)), [col.creatures, filters, q]);
  const complete = col.creatures.every((c) => c.owned);
  const showEgg = !(complete && (col.egg.phase === "resting" || col.egg.phase === "none"));
  const activeSheet = sheetFilterCount(filters);
  const filtered = activeSheet > 0 || filters.status !== "all" || filters.query !== "";

  return (
    <div className="flex flex-col gap-4">
      {complete ? <CompleteCard col={col} onHistory={() => setHistory(true)} /> : null}
      {showEgg ? <EggCard egg={col.egg} creatures={col.creatures} onHistory={() => setHistory(true)} /> : null}

      {!complete && col.soon.length > 0 ? <Soon soon={col.soon} onOpen={open} /> : null}

      {/* Recherche et réglages */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Chercher une créature par nom ou numéro</span>
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
              placeholder="Nom ou numéro"
              className="h-12 w-full rounded-2xl border-2 border-transparent bg-surface pl-10 pr-11 text-base font-bold text-ink shadow-card outline-none placeholder:font-semibold placeholder:text-ink-2/70 focus:border-lav [&::-webkit-search-cancel-button]:hidden"
            />
            {filters.query ? (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => setFilters({ ...filters, query: "" })}
                className="tap-none absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-2"
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <button
            type="button"
            onClick={() => setFilterSheet(true)}
            aria-label={activeSheet > 0 ? `Filtres, ${activeSheet} actif${activeSheet > 1 ? "s" : ""}` : "Filtres"}
            className="tap-none relative inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-ink shadow-card active:scale-95"
          >
            <SlidersHorizontal size={20} aria-hidden="true" />
            {activeSheet > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-lav px-1 font-display text-xs font-bold text-lav-ink">
                {activeSheet}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.select();
              setView(view === "grid" ? "family" : "grid");
            }}
            aria-label={view === "grid" ? "Passer à l'affichage par familles" : "Passer à la grille"}
            className="tap-none inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-ink shadow-card active:scale-95"
          >
            {view === "grid" ? <Network size={20} aria-hidden="true" /> : <LayoutGrid size={20} aria-hidden="true" />}
          </button>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Quelles créatures afficher">
          {STATUS.map((s) => (
            <Chip key={s.id} selected={filters.status === s.id} onClick={() => setFilters({ ...filters, status: s.id })} className="shrink-0">
              {s.label}
            </Chip>
          ))}
          <Chip selected={false} onClick={() => setHistory(true)} leading={<BookOpen size={16} aria-hidden="true" />} className="shrink-0">
            Mon histoire
          </Chip>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {shown.length} créature{shown.length > 1 ? "s" : ""} affichée{shown.length > 1 ? "s" : ""}
      </p>

      {shown.length === 0 ? (
        <Card tone="glass">
          <EmptyState
            title="Rien par ici"
            description="Aucune créature ne correspond. Essaie un autre nom, ou enlève un filtre."
            mood="calm"
            action={
              <Button3D variant="ghost" onClick={() => setFilters(NO_FILTERS)}>
                Tout afficher
              </Button3D>
            }
          />
        </Card>
      ) : view === "grid" ? (
        <ul className="grid grid-cols-3 gap-2" aria-label="Les créatures du Nuagédex">
          {shown.map((e, i) => (
            <li key={e.id} className="contents">
              <CreatureCard entry={e} index={i} onOpen={open} />
            </li>
          ))}
        </ul>
      ) : (
        <Families entries={shown} all={col.creatures} onOpen={open} />
      )}

      {filtered && shown.length > 0 ? (
        <p className="text-center text-sm font-bold text-onsky-2">
          {shown.length} sur {col.creatures.length} créatures.{" "}
          <button type="button" onClick={() => setFilters(NO_FILTERS)} className="min-h-[44px] font-extrabold underline underline-offset-4">
            Tout afficher
          </button>
        </p>
      ) : null}

      <CreatureSheet id={openId} onSelect={setOpenId} onClose={() => setOpenId(null)} />
      <FiltersSheet open={filterSheet} onClose={() => setFilterSheet(false)} filters={filters} onChange={setFilters} count={shown.length} />
      <HistorySheet open={history} onClose={() => setHistory(false)} creatures={col.creatures} onOpen={open} />
    </div>
  );
}

function Soon({ soon, onOpen }: { soon: CreatureEntry[]; onOpen: (id: string) => void }) {
  return (
    <section aria-label="Bientôt" className="-mx-1">
      <h2 className="mb-2 px-1 font-display text-lg font-semibold">Bientôt</h2>
      <ul className="grid grid-cols-3 gap-2">
        {soon.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onOpen(e.id)}
              aria-label={`Bientôt : créature numéro ${e.num}, ${cleanHint(e.hint) ?? "à découvrir"}`}
              className="tap-none flex h-full min-h-[44px] w-full flex-col items-center rounded-[22px] bg-surface/90 px-2 pb-2.5 pt-2 text-center shadow-card transition-transform duration-200 ease-spring active:scale-95"
            >
              <Souffle form={e.id} locked size={56} animated={false} label={false} />
              <span className="mt-1 line-clamp-2 min-h-[2rem] text-xs font-bold leading-tight text-ink-2">{cleanHint(e.hint) ?? "À découvrir"}</span>
              <MeterBar value={e.progress ?? 0} tone="lav" height={6} className="mt-1.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Families({ entries, all, onOpen }: { entries: CreatureEntry[]; all: CreatureEntry[]; onOpen: (id: string) => void }) {
  const groups = useMemo(() => {
    const visible = new Set(entries.map((e) => e.id));
    const byFamily = new Map<string, CreatureEntry[]>();
    for (const e of all) {
      const l = byFamily.get(e.family) ?? [];
      l.push(e);
      byFamily.set(e.family, l);
    }
    return [...byFamily.values()]
      .map((l) => l.sort((a, b) => a.stage - b.stage))
      .filter((l) => l.some((e) => visible.has(e.id)));
  }, [entries, all]);

  return (
    <ul className="flex flex-col gap-3" aria-label="Les familles de créatures">
      {groups.map((fam, gi) => {
        const root = fam[0];
        const known = fam.filter((e) => e.owned).length;
        return (
          <li key={root.family}>
            <Card tone="glass" padding="sm" as="div" style={{ animationDelay: `${Math.min(gi, 8) * 40}ms` }} className="animate-slide-up [content-visibility:auto] [contain-intrinsic-size:auto_190px]">
              <p className="mb-1.5 flex items-center justify-between px-1 text-xs font-extrabold uppercase tracking-widest text-ink-2">
                <span>{root.owned ? `Famille ${root.displayName}` : "Famille encore secrète"}</span>
                <span>
                  {known} / {fam.length}
                </span>
              </p>
              <div className={cn("grid items-center gap-1", fam.length === 1 ? "grid-cols-1 px-[33%]" : fam.length === 2 ? "grid-cols-[1fr_auto_1fr]" : "grid-cols-[1fr_auto_1fr_auto_1fr]")}>
                {fam.map((e, i) => (
                  <Fragment key={e.id}>
                    {i > 0 ? <ArrowRight size={16} aria-hidden="true" className="text-ink-2" /> : null}
                    <CreatureCard entry={e} index={0} onOpen={onOpen} compact />
                  </Fragment>
                ))}
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

function CompleteCard({ col, onHistory }: { col: CollectionView; onHistory: () => void }) {
  const last = col.creatures.reduce((m, c) => (c.owned && c.owned.unlockedOn > m ? c.owned.unlockedOn : m), "");
  return (
    <Card tone="sun" padding="lg" as="section" aria-label="Collection complète" className="text-center">
      <div className="mx-auto mb-1 inline-flex items-center gap-1.5 rounded-full bg-sun px-3 py-1 font-display text-sm font-bold text-sun-ink shadow-[0_3px_0_rgb(var(--sun-d))]">
        <Trophy size={16} aria-hidden="true" /> Collection complète
      </div>
      <div className="flex justify-center">
        <Souffle mood="cheer" form="aurora" size={150} label="Aurore" />
      </div>
      <h2 className="font-display text-2xl font-bold">Tu les as toutes trouvées !</h2>
      <p className="mx-auto mt-1 max-w-xs text-base text-ink-2">
        {col.creatures.length} créatures, chacune arrivée grâce à un vrai moment de ton parcours. Complète le {frDate(last, true)}, catalogue {CATALOG.version}.
      </p>
      <p className="mx-auto mt-2 max-w-xs text-sm text-ink-2">Si de nouvelles créatures arrivent, le nid se remettra à couver. Rien de ce que tu as ne disparaît.</p>
      <Button3D variant="ghost" size="sm" className="mt-3" icon={<BookOpen size={18} />} onClick={onHistory}>
        Revoir mon histoire
      </Button3D>
    </Card>
  );
}
