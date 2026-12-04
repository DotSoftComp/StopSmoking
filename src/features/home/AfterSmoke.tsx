"use client";

import { AnimatePresence, motion } from "motion/react";
import { Armchair, Check, Coffee, Cloud, Undo2, Users, Utensils, Wine, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { PORTIONS, TRIGGERS, formatGlyph, portionLabel, portionOf, portionSpoken, rankByUse } from "@/engine";
import type { ContextPatch, Portion, SmokeContext } from "@/engine";
import { StoreError, useApp, useToday } from "@/store";
import { cn, haptics, springSnappy, toast } from "@/ui";
import { DetailFields, MoreToggle, PickChip } from "@/features/context/ContextFields";

/** Les déclencheurs proposés en un toucher, avec leur icône (ids du moteur : voir TRIGGERS). */
export const QUICK_TRIGGERS: ReadonlyArray<{ id: string; label: string; icon: ReactNode }> = [
  { id: "cafe", label: "Café", icon: <Coffee size={18} aria-hidden /> },
  { id: "stress", label: "Stress", icon: <Zap size={18} aria-hidden /> },
  { id: "pause", label: "Pause", icon: <Armchair size={18} aria-hidden /> },
  { id: "repas", label: "Repas", icon: <Utensils size={18} aria-hidden /> },
  { id: "verre", label: "Alcool", icon: <Wine size={18} aria-hidden /> },
  { id: "ennui", label: "Ennui", icon: <Cloud size={18} aria-hidden /> },
  { id: "social", label: "Social", icon: <Users size={18} aria-hidden /> },
];

/** Ordre de départ : les sept rapides, puis le reste. Ensuite, les choix récents passent devant. */
const DEFAULT_ORDER: string[] = [...QUICK_TRIGGERS.map((t) => t.id), ...TRIGGERS.map((t) => t.id).filter((id) => !QUICK_TRIGGERS.some((q) => q.id === id))];
const SHORT_LABEL: Record<string, string> = Object.fromEntries(QUICK_TRIGGERS.map((t) => [t.id, t.label]));

/** Temps d'affichage de la carte : au repos, après un choix, quand les détails sont ouverts. */
const VISIBLE_MS = 8000;
const AFTER_PICK_MS = 4500;
const DETAILS_MS = 30000;

export interface PostedSmoke {
  id: string;
  /** Distingue deux appuis successifs : relance le minuteur. */
  n: number;
}

/**
 * Carte qui suit « J'ai fumé » : annulation (par id), portion (« Seulement une moitié ? »), déclencheur,
 * puis « Plus de détails » (émotion, lieu, avec qui, intensité, réflexe, note). Tout est facultatif.
 * Volontairement non modale (ni fond, ni piège de focus) : on peut tout de suite refaire un geste, rien ne ralentit.
 */
export function AfterSmoke({ posted, onClose }: { posted: PostedSmoke | null; onClose: () => void }) {
  const [touched, setTouched] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [typing, setTyping] = useState(false);
  const [tick, setTick] = useState(0); // relance le minuteur à chaque interaction
  const [mounted, setMounted] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;

  const smoke = useApp((s) => (posted ? s.journal.smokes.find((x) => x.id === posted.id) : undefined));
  const today = useToday();

  useEffect(() => setMounted(true), []);

  // Nouvelle cigarette : on repart de zéro.
  useEffect(() => {
    setTouched(false);
    setExpanded(false);
    setTyping(false);
    setTick(0);
  }, [posted?.id, posted?.n]);

  const idleMs = expanded ? DETAILS_MS : touched ? AFTER_PICK_MS : VISIBLE_MS;

  // Minuteur de fermeture (en pause pendant la frappe d'une note).
  useEffect(() => {
    if (!posted || typing) return;
    const t = window.setTimeout(() => close.current(), idleMs);
    return () => window.clearTimeout(t);
  }, [posted, idleMs, tick, typing]);

  // La cigarette n'existe plus (annulée ailleurs) : la carte se range.
  useEffect(() => {
    if (posted && !smoke) close.current();
  }, [posted, smoke]);

  // Ordre figé pour la durée de la carte (une puce touchée ne saute pas sous le doigt) ; la cigarette en cours ne compte pas.
  const order = useMemo(() => {
    const sorted = useApp.getState().journal.smokes.filter((s) => s.id !== posted?.id).sort((a, b) => a.ts - b.ts);
    return rankByUse(DEFAULT_ORDER, sorted.map((s) => s.trigger));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posted?.id, posted?.n]);

  const guard = useCallback((fn: () => void, fallback: string) => {
    try {
      fn();
    } catch (e) {
      toast(e instanceof StoreError ? e.message : fallback);
    }
  }, []);

  const undo = useCallback(() => {
    if (!posted) return;
    guard(() => {
      useApp.getState().undoSmoke(posted.id);
      haptics.tap();
      toast({ message: "C'est annulé : rien n'a été noté.", tone: "info", duration: 2200 });
    }, "Impossible d'annuler.");
    close.current();
  }, [posted, guard]);

  const pickTrigger = (id: string) => {
    if (!posted) return;
    guard(() => {
      useApp.getState().editSmoke(posted.id, { trigger: smoke?.trigger === id ? null : id });
      setTouched(true);
    }, "Impossible d'ajouter le déclencheur.");
  };

  const pickPortion = (p: Portion) => {
    if (!posted) return;
    guard(() => {
      useApp.getState().editSmoke(posted.id, { portion: p });
      setTouched(true);
    }, "Impossible de changer la portion.");
  };

  const patchContext = (patch: ContextPatch) => {
    if (!posted) return;
    guard(() => {
      useApp.getState().editSmoke(posted.id, { context: patch });
      setTouched(true);
    }, "Impossible d'ajouter ce détail.");
  };

  const portion = smoke ? portionOf(smoke) : 1;
  const context: SmokeContext = smoke?.context ?? {};
  const hasDetails = !!smoke?.context;

  // La phrase suit le compteur réel : elle reste juste quand la portion change.
  const line = (() => {
    if (!today) return "Cigarette notée.";
    const { count, budget } = today;
    const spoken = portionSpoken(portion);
    const prefix = portion === 1 ? "Noté" : `${spoken.charAt(0).toUpperCase()}${spoken.slice(1)}, c'est noté`;
    if (budget === null) return `${prefix} : ${formatGlyph(count)} aujourd'hui.`;
    return count > budget ? `${prefix}. On avance, sans reproche.` : `${prefix} : ${formatGlyph(count)} sur ${budget}.`;
  })();

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {posted && smoke ? (
        <motion.aside
          key="after-smoke"
          role="group"
          aria-label="Cigarette notée"
          initial={{ opacity: 0, y: 48, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 32, scale: 0.97 }}
          transition={springSnappy}
          onPointerDownCapture={() => setTick((t) => t + 1)}
          onKeyDownCapture={() => setTick((t) => t + 1)}
          className="fixed inset-x-0 z-[48] mx-auto flex max-h-[78dvh] w-[calc(100%-24px)] max-w-md flex-col overflow-hidden rounded-card bg-surface text-ink shadow-float"
          style={{ bottom: "calc(max(var(--tabbar-h, 0px), env(safe-area-inset-bottom, 0px)) + 12px)" }}
        >
          <div className="flex items-center gap-2 px-4 pt-3">
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-mint-ink">
              <Check size={20} strokeWidth={3} />
            </span>
            {/* Seule la phrase est annoncée aux lecteurs d'écran : les puces et les détails qui s'ouvrent ne se relisent pas en entier. */}
            <p role="status" className="min-w-0 flex-1 font-display text-base font-semibold leading-tight">
              {line}
            </p>
            <button
              type="button"
              onClick={undo}
              className="tap-none inline-flex min-h-tap shrink-0 items-center gap-1.5 rounded-2xl px-3 font-display text-base font-bold text-lav-text hover:bg-lav-soft"
            >
              <Undo2 size={18} aria-hidden /> Annuler
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-1 pt-1">
            <p className="px-1 pb-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-2">Seulement une moitié ?</p>
            <div role="group" aria-label="Portion fumée" className="grid grid-cols-4 gap-1.5">
              {PORTIONS.map((p) => (
                <PickChip key={p} selected={portion === p} onClick={() => pickPortion(p)} className="px-1">
                  <span className={p === 1 ? "text-sm" : "font-display text-xl leading-none"}>{p === 1 ? "Entière" : portionLabel(p)}</span>
                </PickChip>
              ))}
            </div>

            <p className="px-1 pb-1.5 pt-3 text-xs font-extrabold uppercase tracking-wider text-ink-2">C&apos;était quand ? (facultatif)</p>
            <div role="group" aria-label="Déclencheur" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {order.map((id) => {
                const quick = QUICK_TRIGGERS.find((t) => t.id === id);
                const label = SHORT_LABEL[id] ?? TRIGGERS.find((t) => t.id === id)?.label ?? id;
                return (
                  <PickChip key={id} selected={smoke.trigger === id} onClick={() => pickTrigger(id)}>
                    {quick?.icon}
                    {label}
                  </PickChip>
                );
              })}
            </div>

            <div className="-ml-2 pt-1">
              <MoreToggle open={expanded} filled={hasDetails} onToggle={() => setExpanded((v) => !v)} />
            </div>
            {expanded ? (
              <div className="pb-3 pt-1">
                <DetailFields context={context} onChange={patchContext} onNoteFocus={setTyping} />
              </div>
            ) : null}
          </div>

          {/* temps restant : se vide, puis la carte se range toute seule (en pause pendant une frappe) */}
          {typing ? null : (
            <motion.div
              key={`${posted.n}-${tick}-${idleMs}`}
              aria-hidden="true"
              className={cn("h-1 shrink-0 origin-left bg-mint/70")}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: idleMs / 1000, ease: "linear" }}
            />
          )}
        </motion.aside>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
