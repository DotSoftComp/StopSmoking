"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Copy, Download, FileUp, ShieldCheck } from "lucide-react";
import { validateBackup } from "@/db";
import type { BackupFile } from "@/db";
import { formatCigarettes, sumPortions } from "@/engine";
import { useApp } from "@/store";
import type { ImportMode } from "@/store";
import { Button3D, Chip, Sheet, toast } from "@/ui";
import { frDate, plural } from "@/features/dex/format";
import { Section } from "./Section";

interface Prepared {
  rev: number;
  filename: string;
  json: string;
  file: File | null;
}

function dayKeyLocal(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Téléchargement fiable : feuille de partage sur mobile (iOS Safari et PWA comprise), lien de téléchargement ailleurs. */
async function deliver(p: { filename: string; json: string; file: File | null }): Promise<"shared" | "downloaded" | "cancelled"> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const touch = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  if (touch && p.file && typeof nav.share === "function" && nav.canShare?.({ files: [p.file] })) {
    try {
      await nav.share({ files: [p.file], title: "Sauvegarde Nuageou" });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      /* le partage a échoué : on tente le téléchargement classique */
    }
  }
  const blob = new Blob([p.json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = p.filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 60_000);
  return "downloaded";
}

/** Sauvegarde : export JSON, import avec validation et choix fusion / remplacement, rappel de sauvegarder. */
export function BackupCard() {
  const rev = useApp((s) => s.rev);
  const storageMode = useApp((s) => s.storageMode);
  const storageWarning = useApp((s) => s.storageWarning);
  // La date de dernière sauvegarde vit en base (meta), pas dans localStorage : elle suit les données.
  const last = useApp((s) => s.lastBackupAt);
  const persisted = useApp((s) => s.persisted);
  const now = useApp((s) => s.now);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);
  const [imp, setImp] = useState<{ text: string; backup: BackupFile; fileName: string } | null>(null);
  const [impErrors, setImpErrors] = useState<string[] | null>(null);
  const [mode, setMode] = useState<ImportMode>("merge");
  const [importing, setImporting] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // On prépare le fichier à l'avance : sur iPhone, la feuille de partage doit s'ouvrir tout de suite au toucher.
  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => {
      useApp
        .getState()
        .exportBackup()
        .then((b) => {
          if (!alive) return;
          let file: File | null = null;
          try {
            file = new File([b.json], b.filename, { type: "application/json" });
          } catch {
            file = null;
          }
          setPrepared({ rev, filename: b.filename, json: b.json, file });
        })
        .catch(() => alive && setPrepared(null));
    }, 350);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [rev]);

  const doExport = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      let p: Prepared | null = prepared && prepared.rev === useApp.getState().rev ? prepared : null;
      if (!p) {
        const b = await useApp.getState().exportBackup();
        let file: File | null = null;
        try {
          file = new File([b.json], b.filename, { type: "application/json" });
        } catch {
          file = null;
        }
        p = { rev: useApp.getState().rev, filename: b.filename, json: b.json, file };
      }
      const how = await deliver(p);
      if (how !== "cancelled") {
        useApp.getState().markBackedUp();
        toast({
          message: how === "shared" ? "Sauvegarde envoyée. Garde-la dans Fichiers ou envoie-la-toi." : "Sauvegarde téléchargée. Garde le fichier en lieu sûr.",
          tone: "success",
          duration: 4500,
        });
      }
    } catch {
      toast("La sauvegarde n'a pas pu être créée. Essaie « Copier le texte ».");
      setManual(true);
    } finally {
      setBusy(false);
    }
  }, [busy, prepared]);

  const copy = async () => {
    const text = prepared?.json ?? (await useApp.getState().exportBackup()).json;
    try {
      await navigator.clipboard.writeText(text);
      useApp.getState().markBackedUp();
      toast({ message: "Sauvegarde copiée. Colle-la dans une note ou un message à toi-même.", tone: "success", duration: 4500 });
    } catch {
      toast("Copie impossible ici. Sélectionne le texte à la main.");
    }
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setImpErrors(null);
    let text = "";
    try {
      text = await f.text();
    } catch {
      setImpErrors(["Impossible de lire ce fichier."]);
      return;
    }
    const v = validateBackup(text);
    if (!v.ok) {
      setImp(null);
      setImpErrors(v.errors);
      return;
    }
    setMode("merge");
    setImp({ text, backup: v.backup, fileName: f.name });
  };

  const runImport = async () => {
    if (!imp) return;
    setImporting(true);
    const r = await useApp.getState().importBackup(imp.text, mode);
    setImporting(false);
    if (r.ok) {
      setImp(null);
      toast({ message: mode === "merge" ? "Sauvegarde fusionnée avec tes données." : "Sauvegarde restaurée.", tone: "success", duration: 4000 });
    } else {
      setImp(null);
      setImpErrors(r.errors);
    }
  };

  const days = last && now ? Math.max(0, Math.floor((now - last) / 86_400_000)) : null;
  const stale = last === null || (days !== null && days >= 14);
  const info = imp?.backup;
  const infoCreatures = info?.data.collection ? Object.keys(info.data.collection.creatures).length : 0;

  return (
    <Section icon={<ShieldCheck />} title="Sauvegarde" id="sauvegarde">
      <div className={`rounded-2xl p-3 text-sm ${stale ? "bg-lav-soft text-ink" : "bg-mint-soft text-ink"}`} role="status">
        <p className="font-display text-base font-semibold">{last === null ? "Pas encore de sauvegarde" : days === 0 ? "Sauvegardé aujourd'hui" : `Dernière sauvegarde : ${plural(days ?? 0, "jour", "jours")}`}</p>
        {last !== null ? <p className="text-ink-2">Le {frDate(dayKeyLocal(last), true)}</p> : null}
        <p className="mt-1 text-ink-2">
          Tout est gardé sur cet appareil, rien ne part sur un serveur. Si tu changes de téléphone ou effaces les données du navigateur, seule une sauvegarde te permet de tout retrouver.
        </p>
      </div>

      {storageMode === "memory" || storageWarning ? (
        <p className="mt-3 flex items-start gap-2 rounded-2xl bg-sun-soft p-3 text-sm font-bold text-sun-text" role="alert">
          <AlertTriangle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          {storageWarning ?? "Ton navigateur ne garde pas les données durablement ici. Exporte une sauvegarde avant de fermer."}
        </p>
      ) : (
        <div className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm" role="status">
          <p className="font-display text-base font-semibold">
            {persisted === true ? "Stockage protégé" : persisted === false ? "Stockage non garanti" : "Stockage sur cet appareil"}
          </p>
          <p className="text-ink-2">
            {persisted === true
              ? "Ton navigateur a promis de ne pas effacer tes données quand l'appareil manque de place."
              : persisted === false
                ? "Le navigateur pourrait, rarement, effacer tes données si l'appareil manque de place. Une sauvegarde te met à l'abri."
                : "Tes données sont dans le navigateur de cet appareil. Une sauvegarde te met à l'abri d'un effacement."}
          </p>
          {persisted === false ? (
            <Button3D
              size="sm"
              variant="ghost"
              className="mt-2"
              onClick={() =>
                void useApp
                  .getState()
                  .requestPersistence()
                  .then((ok) => toast(ok ? { message: "C'est protégé.", tone: "success" } : "Le navigateur n'a pas accepté pour l'instant. Exporter une sauvegarde reste le plus sûr."))
              }
            >
              Protéger mes données
            </Button3D>
          ) : null}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-1.5">
        <Button3D block loading={busy} icon={<Download size={20} />} onClick={doExport}>
          Exporter ma sauvegarde
        </Button3D>
        <Button3D variant="ghost" block icon={<FileUp size={20} />} onClick={() => input.current?.click()}>
          Importer une sauvegarde
        </Button3D>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choisir un fichier de sauvegarde Nuageou"
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => setManual(true)} className="tap-none min-h-[44px] text-center font-display text-sm font-semibold text-mint-text underline underline-offset-4">
          Le téléchargement ne marche pas ?
        </button>
      </div>

      {/* Secours : copier le texte */}
      <Sheet open={manual} onClose={() => setManual(false)} title="Copier ma sauvegarde">
        <p className="mb-3 text-base text-ink-2">Copie ce texte et garde-le dans une note ou envoie-le-toi. Pour le restaurer, enregistre-le dans un fichier .json puis utilise « Importer ».</p>
        <textarea
          readOnly
          aria-label="Contenu de la sauvegarde"
          value={prepared?.json ?? ""}
          onFocus={(e) => e.currentTarget.select()}
          rows={6}
          className="w-full resize-none rounded-2xl border-2 border-line bg-surface-2 p-3 font-mono text-[16px] leading-tight text-ink"
        />
        <Button3D block className="mt-3" icon={<Copy size={20} />} onClick={copy}>
          Copier le texte
        </Button3D>
      </Sheet>

      {/* Import : résumé, choix fusion / remplacement */}
      <Sheet open={!!imp} onClose={() => !importing && setImp(null)} title="Importer cette sauvegarde">
        {info ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl bg-mint-soft p-3 text-sm">
              <p className="font-display text-base font-semibold">Fichier valide</p>
              <p className="text-ink-2">
                {imp?.fileName} · exportée le {Number.isFinite(Date.parse(info.exportedAt)) ? frDate(dayKeyLocal(Date.parse(info.exportedAt)), true) : "date inconnue"}
              </p>
              <p className="mt-1">
                {formatCigarettes(sumPortions(info.data.smokes)).replace(/cigarettes?$/, (w) => `${w} notée${w.endsWith("s") ? "s" : ""}`)}, {plural(info.data.days.length, "jour", "jours")}, {plural(infoCreatures, "créature", "créatures")}
                {info.data.profile?.name ? `, au nom de ${info.data.profile.name}` : ""}.
              </p>
              {info.data.wellbeing.ladder.length + info.data.wellbeing.outings.length + info.data.wellbeing.episodes.length + info.data.wellbeing.carnet.length > 0 ? (
                <p className="mt-1">
                  Mes sorties : {plural(info.data.wellbeing.ladder.length, "situation", "situations")}, {plural(info.data.wellbeing.outings.length, "sortie", "sorties")}, {plural(info.data.wellbeing.episodes.length, "moment noté", "moments notés")}, {plural(info.data.wellbeing.carnet.length, "page de carnet", "pages de carnet")}.
                </p>
              ) : null}
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-extrabold">Comment l'importer ?</legend>
              <div role="group" aria-label="Mode d'import" className="flex flex-col gap-2">
                <Chip selected={mode === "merge"} onClick={() => setMode("merge")} className="!h-auto !justify-start !py-2.5 text-left">
                  <span>
                    <span className="block font-display text-base">Fusionner (conseillé)</span>
                    <span className="block text-sm font-semibold text-ink-2">On garde ce qui est déjà ici et on ajoute le reste. Rien n'est supprimé.</span>
                  </span>
                </Chip>
                <Chip selected={mode === "replace"} onClick={() => setMode("replace")} className="!h-auto !justify-start !py-2.5 text-left">
                  <span>
                    <span className="block font-display text-base">Remplacer</span>
                    <span className="block text-sm font-semibold text-ink-2">Tout ce qui est sur cet appareil est remplacé par le contenu du fichier.</span>
                  </span>
                </Chip>
              </div>
            </fieldset>
            {mode === "replace" ? (
              <p className="flex items-start gap-2 rounded-2xl bg-lav-soft p-3 text-sm font-bold text-lav-text">
                <AlertTriangle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
                Pense à exporter d'abord ce qui est ici, si tu veux pouvoir y revenir.
              </p>
            ) : null}
            <div className="flex flex-col gap-1.5">
              <Button3D block loading={importing} onClick={runImport}>
                {mode === "merge" ? "Fusionner" : "Remplacer mes données"}
              </Button3D>
              <Button3D variant="ghost" size="sm" block disabled={importing} onClick={() => setImp(null)}>
                Annuler
              </Button3D>
            </div>
          </div>
        ) : null}
      </Sheet>

      <Sheet open={!!impErrors} onClose={() => setImpErrors(null)} title="Ce fichier ne passe pas">
        <p className="mb-2 text-base text-ink-2">Rien n'a été modifié. Voilà ce qui bloque :</p>
        <ul className="mb-4 flex list-disc flex-col gap-1 pl-5 text-sm">
          {impErrors?.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
        <Button3D block onClick={() => setImpErrors(null)}>
          Compris
        </Button3D>
      </Sheet>
    </Section>
  );
}
