"use client";

import { CATALOG } from "@/data";
import { Button3D, Chip, RARITIES, Sheet, TYPE_COLORS } from "@/ui";
import type { Rarity } from "@/ui";
import { NO_FILTERS } from "./filters";
import type { DexFilters, Status } from "./filters";

interface Props {
  open: boolean;
  onClose: () => void;
  filters: DexFilters;
  onChange: (f: DexFilters) => void;
  count: number;
}

const STATUS: Array<{ id: Status; label: string }> = [
  { id: "all", label: "Toutes" },
  { id: "found", label: "Découvertes" },
  { id: "todo", label: "À découvrir" },
];

function Dot({ color }: { color: string }) {
  return <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />;
}

/** Feuille de filtres : rareté, type, découvertes ou à découvrir. */
export function FiltersSheet({ open, onClose, filters, onChange, count }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Filtrer la collection">
      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className="mb-2 font-display text-base font-semibold">Afficher</legend>
          <div className="flex flex-wrap gap-2">
            {STATUS.map((s) => (
              <Chip key={s.id} selected={filters.status === s.id} onClick={() => onChange({ ...filters, status: s.id })}>
                {s.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-display text-base font-semibold">Rareté</legend>
          <div className="flex flex-wrap gap-2">
            <Chip selected={filters.rarity === null} onClick={() => onChange({ ...filters, rarity: null })}>
              Toutes
            </Chip>
            {(Object.keys(RARITIES) as Rarity[]).map((r) => (
              <Chip key={r} selected={filters.rarity === r} leading={<Dot color={RARITIES[r].color} />} onClick={() => onChange({ ...filters, rarity: filters.rarity === r ? null : r })}>
                {RARITIES[r].label}
              </Chip>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-2">Les créatures encore cachées n'ont pas de rareté visible : elles ne passent pas ce filtre.</p>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-display text-base font-semibold">Type</legend>
          <div className="flex flex-wrap gap-2">
            <Chip selected={filters.type === null} onClick={() => onChange({ ...filters, type: null })}>
              Tous
            </Chip>
            {CATALOG.types.map((t) => (
              <Chip key={t.label} selected={filters.type === t.label} leading={<Dot color={TYPE_COLORS[t.label] ?? t.color} />} onClick={() => onChange({ ...filters, type: filters.type === t.label ? null : t.label })}>
                {t.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <Button3D block onClick={onClose}>
            Voir {count} {count > 1 ? "créatures" : "créature"}
          </Button3D>
          <Button3D variant="ghost" size="sm" block onClick={() => onChange({ ...NO_FILTERS, query: filters.query })}>
            Tout réinitialiser
          </Button3D>
        </div>
      </div>
    </Sheet>
  );
}
