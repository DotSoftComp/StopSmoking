"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lock, Pencil, Search, Shuffle, Trash2, X } from "lucide-react";
import { Souffle } from "@/art";
import { CARNET_PROMPTS, cleanKeywords, dayKeyForProfile, pickPrompt, promptById } from "@/engine";
import type { CarnetEntry, Feeling } from "@/engine";
import { StoreError, useApp } from "@/store";
import { Button3D, Card, Screen, Skeleton, SpeechBubble, cn, haptics, toast } from "@/ui";
import { useWellbeing } from "./hooks";
import { useSouffleLook } from "./look";
import { BackLink, BlockTitle, Face, FaceScale, hhmmOf, inputClass, longDay } from "./parts";

const run = (fn: () => void) => {
  try {
    fn();
  } catch (e) {
    toast(e instanceof StoreError ? e.message : "Quelque chose n'a pas marché. Réessaie.");
  }
};

/** Minuscules sans accents : recherche simple et tolérante. */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** /outings/carnet : Souffle propose une question, tu écris librement. Rien ne quitte l'appareil. */
export function CarnetScreen() {
  const ready = useApp((s) => s.ready);
  const profile = useApp((s) => s.profile);
  const now = useApp((s) => s.now);
  const draft = useApp((s) => s.carnetDraft);
  const w = useWellbeing();
  const look = useSouffleLook();

  // Le brouillon est repris tel quel à l'ouverture (état initial figé : on ne le relit pas à chaque frappe).
  const [text, setText] = useState(draft?.text ?? "");
  const [mood, setMood] = useState<Feeling | null>(draft?.mood ?? null);
  const [keywords, setKeywords] = useState<string[]>(draft?.keywords ?? []);
  const [kw, setKw] = useState("");
  const [shift, setShift] = useState(0);
  const [promptId, setPromptId] = useState<string | undefined>(draft?.promptId);
  const [editingId, setEditingId] = useState<string | undefined>(draft?.entryId);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const dayKey = profile ? dayKeyForProfile(profile, now) : "";
  const suggested = profile ? pickPrompt(profile.installSalt, dayKey, shift) : CARNET_PROMPTS[0];
  const activePrompt = promptById(promptId) ?? suggested;

  // Brouillon conservé : enregistré peu après la dernière frappe, et tout de suite si l'écran se ferme ou passe en arrière-plan.
  const latest = useRef({ text, mood, keywords, promptId: promptId ?? suggested.id, editingId });
  useEffect(() => {
    latest.current = { text, mood, keywords, promptId: promptId ?? suggested.id, editingId };
  });
  const flush = useCallback(() => {
    const l = latest.current;
    const st = useApp.getState();
    if (!st.ready || !st.profile) return;
    st.setCarnetDraft({ text: l.text, mood: l.mood, promptId: l.promptId, keywords: l.keywords, entryId: l.editingId });
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(flush, 600);
    return () => window.clearTimeout(t);
  }, [text, mood, keywords, promptId, editingId, ready, flush]);
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  const entries = useMemo(() => {
    const q = fold(query.trim());
    const list = [...w.carnet].sort((a, b) => b.ts - a.ts);
    if (!q) return list;
    return list.filter((e) => fold(e.text).includes(q) || e.keywords.some((k) => fold(k).includes(q)) || fold(promptById(e.promptId)?.text ?? "").includes(q));
  }, [w.carnet, query]);
  const groups = useMemo(() => {
    const out: Array<{ dayKey: string; list: CarnetEntry[] }> = [];
    for (const e of entries) {
      const g = out[out.length - 1];
      if (g && g.dayKey === e.dayKey) g.list.push(e);
      else out.push({ dayKey: e.dayKey, list: [e] });
    }
    return out;
  }, [entries]);

  if (!ready || !profile) {
    return (
      <Screen title="Mon carnet" tone="paper">
        <Skeleton shape="block" className="h-48" />
      </Screen>
    );
  }

  const clear = () => {
    setText("");
    setMood(null);
    setKeywords([]);
    setKw("");
    setPromptId(undefined);
    setEditingId(undefined);
    setShift(0);
    useApp.getState().setCarnetDraft(null);
  };

  const addKeyword = () => {
    const next = cleanKeywords([...keywords, kw]);
    setKeywords(next);
    setKw("");
  };

  const save = () =>
    run(() => {
      useApp.getState().saveCarnetEntry({ id: editingId, text, mood, promptId: promptId ?? suggested.id, keywords });
      toast({ message: editingId ? "Page modifiée." : "Page enregistrée dans ton carnet.", tone: "success" });
      haptics.success();
      clear();
    });

  const edit = (e: CarnetEntry) => {
    setText(e.text);
    setMood(e.mood);
    setKeywords(e.keywords);
    setPromptId(e.promptId);
    setEditingId(e.id);
    window.scrollTo?.({ top: 0 });
    document.getElementById("contenu")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = (id: string) =>
    run(() => {
      const gone = useApp.getState().deleteCarnetEntry(id);
      if (!gone) return;
      if (editingId === id) clear();
      toast({ message: "Page retirée.", action: { label: "Annuler", onAction: () => run(() => useApp.getState().restoreCarnetEntry(gone)) } });
    });

  return (
    <Screen title="Mon carnet" eyebrow="Écrire librement" tone="paper">
      <BackLink />
      <Card tone="mist" padding="md" className="mb-4 flex items-start gap-3">
        <Lock size={20} className="mt-0.5 shrink-0 text-lav-text" aria-hidden="true" />
        <p className="text-sm font-bold leading-snug">Ce que tu écris reste sur cet appareil. Rien n&apos;est envoyé nulle part, et tu peux tout effacer quand tu veux.</p>
      </Card>

      <Card tone="solid" padding="lg" as="section" aria-label={editingId ? "Modifier une page" : "Nouvelle page"} className="mb-6 flex flex-col gap-4">
        <div className="flex items-end gap-3">
          <div className="w-14 shrink-0">
            <Souffle mood="calm" form={look?.form} hat={look?.hat} face={look?.face} neck={look?.neck} held={look?.held} animated={false} label={false} />
          </div>
          <SpeechBubble tail="left" tone="lavender" pop={false} className="flex-1 !text-left" live>
            {activePrompt.text}
          </SpeechBubble>
        </div>
        {!editingId ? (
          <Button3D
            variant="ghost"
            size="sm"
            className="self-start"
            icon={<Shuffle size={18} aria-hidden="true" />}
            onClick={() => {
              haptics.select();
              setShift((n) => n + 1);
              setPromptId(undefined);
            }}
          >
            Une autre question
          </Button3D>
        ) : (
          <p className="text-sm font-extrabold text-lav-text">Tu modifies une page de ton carnet.</p>
        )}
        <div>
          <label htmlFor="carnet-text" className="sr-only">
            Ta page du carnet
          </label>
          <textarea
            id="carnet-text"
            rows={9}
            maxLength={8000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Écris comme ça vient. Il n'y a pas de bonne façon."
            className={cn(inputClass, "min-h-[220px] resize-y py-3 leading-relaxed")}
          />
          <p className="mt-1 text-xs font-bold text-ink-2" aria-live="polite">
            {text.trim() ? "Brouillon gardé automatiquement sur cet appareil." : "Le brouillon se garde tout seul si tu quittes l'écran."}
          </p>
        </div>
        <div>
          <p className="mb-1 font-display text-base font-semibold">Ton humeur</p>
          <FaceScale label="Humeur du moment, de 1 à 5" value={mood} allowClear onChange={setMood} />
        </div>
        <div>
          <label htmlFor="kw" className="font-display text-base font-semibold">
            Mots-clés <span className="font-body text-sm font-bold text-ink-2">(facultatif)</span>
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="kw"
              value={kw}
              maxLength={24}
              onChange={(e) => setKw(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  if (kw.trim()) addKeyword();
                }
              }}
              placeholder="Ex. marché, soirée"
              className={cn(inputClass, "h-12 flex-1")}
            />
            <Button3D variant="ghost" size="sm" disabled={!kw.trim()} onClick={addKeyword}>
              Ajouter
            </Button3D>
          </div>
          {keywords.length ? (
            <ul className="mt-2 flex list-none flex-wrap gap-2 p-0">
              {keywords.map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    aria-label={`Retirer le mot-clé ${k}`}
                    onClick={() => setKeywords(keywords.filter((x) => x !== k))}
                    className="tap-none inline-flex min-h-[36px] items-center gap-1 rounded-full bg-lav-soft px-3 text-sm font-extrabold text-lav-text"
                  >
                    #{k} <X size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <Button3D variant="lavender" size="lg" block disabled={!text.trim()} onClick={save}>
            {editingId ? "Enregistrer les changements" : "Enregistrer cette page"}
          </Button3D>
          {text || mood || editingId ? (
            <Button3D variant="ghost" size="sm" block onClick={clear}>
              {editingId ? "Annuler la modification" : "Vider le brouillon"}
            </Button3D>
          ) : null}
        </div>
      </Card>

      <section aria-labelledby="pages-t" className="flex flex-col gap-3">
        <BlockTitle id="pages-t">Mes pages</BlockTitle>
        {w.carnet.length > 0 ? (
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden="true" />
            <label htmlFor="carnet-search" className="sr-only">
              Chercher dans mon carnet
            </label>
            <input id="carnet-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un mot…" className={cn(inputClass, "h-12 pl-11")} />
          </div>
        ) : null}
        {w.carnet.length === 0 ? (
          <Card tone="mist" padding="lg" className="flex flex-col items-center gap-2 text-center">
            <div className="w-20">
              <Souffle mood="happy" animated={false} label={false} />
            </div>
            <p className="max-w-xs text-base font-bold text-ink-2">Ta première page t&apos;attend. Même deux lignes comptent.</p>
          </Card>
        ) : groups.length === 0 ? (
          <p className="rounded-2xl bg-mist/60 p-3 text-center text-sm font-bold text-ink-2">Aucune page ne contient « {query} ».</p>
        ) : (
          groups.map((g) => (
            <div key={g.dayKey}>
              <h3 className="mb-1 font-display text-base font-semibold text-ink-2">{longDay(g.dayKey)}</h3>
              <ul className="flex list-none flex-col gap-2 p-0">
                {g.list.map((e) => {
                  const long = e.text.length > 320;
                  const expanded = !!open[e.id];
                  const prompt = promptById(e.promptId);
                  return (
                    <li key={e.id}>
                      <Card tone="solid" padding="md" as="article">
                        <div className="mb-1 flex items-center gap-2 text-sm font-extrabold text-ink-2">
                          {e.mood ? <Face value={e.mood} size={26} /> : null}
                          <span>{hhmmOf(e.ts)}</span>
                        </div>
                        {prompt ? <p className="mb-1 text-sm font-bold italic text-lav-text">{prompt.text}</p> : null}
                        <p className={cn("whitespace-pre-wrap text-base font-semibold leading-relaxed", long && !expanded && "line-clamp-5")}>{e.text}</p>
                        {long ? (
                          <button type="button" className="tap-none min-h-tap font-display text-sm font-semibold text-lav-text underline underline-offset-4" onClick={() => setOpen((o) => ({ ...o, [e.id]: !expanded }))}>
                            {expanded ? "Réduire" : "Lire la suite"}
                          </button>
                        ) : null}
                        {e.keywords.length ? (
                          <ul className="mt-1 flex list-none flex-wrap gap-1.5 p-0">
                            {e.keywords.map((k) => (
                              <li key={k} className="rounded-full bg-lav-soft px-2.5 py-0.5 text-xs font-extrabold text-lav-text">
                                #{k}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        <div className="mt-2 flex gap-1">
                          <Button3D variant="ghost" size="sm" icon={<Pencil size={16} aria-hidden="true" />} onClick={() => edit(e)}>
                            Modifier
                          </Button3D>
                          <Button3D variant="ghost" size="sm" icon={<Trash2 size={16} aria-hidden="true" />} onClick={() => remove(e.id)}>
                            Supprimer
                          </Button3D>
                        </div>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>
    </Screen>
  );
}
