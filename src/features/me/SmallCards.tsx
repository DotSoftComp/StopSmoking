"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, HeartHandshake, Info, Palette, Phone, RotateCcw, Smartphone, Vibrate } from "lucide-react";
import { CATALOG } from "@/data";
import { useApp } from "@/store";
import {
  Button3D,
  Chip,
  Dialog,
  InstallGuide,
  getThemePref,
  haptics,
  isHapticsEnabled,
  isSoundEnabled,
  playSound,
  setHapticsEnabled,
  setSoundEnabled,
  setThemePref,
  toast,
  useInstall,
} from "@/ui";
import type { ThemePref } from "@/ui";
import { ToggleSwitch } from "@/ui/ToggleSwitch";
import pkg from "../../../package.json";
import { Section } from "./Section";

const THEMES: ReadonlyArray<{ id: ThemePref; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "light", label: "Clair" },
  { id: "dark", label: "Sombre" },
];

/** Apparence : clair, sombre, ou celle de l'appareil. Appliquée tout de suite et dès l'ouverture suivante, sans flash. */
export function ThemeCard() {
  const [pref, setPref] = useState<ThemePref>(() => (typeof window === "undefined" ? "auto" : getThemePref()));
  return (
    <Section icon={<Palette />} title="Apparence" id="theme">
      <div role="group" aria-label="Thème de l'application" className="flex gap-2">
        {THEMES.map((t) => (
          <Chip
            key={t.id}
            selected={pref === t.id}
            className="flex-1 justify-center"
            onClick={() => {
              setThemePref(t.id);
              setPref(t.id);
              haptics.select();
            }}
          >
            {t.label}
          </Chip>
        ))}
      </div>
      <p className="mt-2 text-sm text-ink-2">
        {pref === "auto" ? "Nuageou suit le réglage clair ou sombre de ton téléphone." : pref === "dark" ? "Ciel de nuit, doux pour les yeux le soir." : "Ciel de jour, même si ton téléphone est en mode sombre."}
      </p>
    </Section>
  );
}

/** Retour haptique et son. */
export function PrefsCard() {
  const [hap, setHap] = useState(() => isHapticsEnabled());
  const [snd, setSnd] = useState(() => isSoundEnabled());
  return (
    <Section icon={<Vibrate />} title="Vibrations et sons" id="prefs">
      <div className="divide-y divide-line">
        <ToggleSwitch
          label="Retour haptique"
          description="De petites vibrations quand tu touches un bouton. Sur iPhone, il faut iOS 17.4 ou plus."
          checked={hap}
          onChange={(v) => {
            setHapticsEnabled(v);
            setHap(v);
            if (v) haptics.success();
          }}
        />
        <ToggleSwitch
          label="Sons"
          description="Des petits sons doux, désactivés par défaut. Pense à régler le volume."
          checked={snd}
          onChange={(v) => {
            setSoundEnabled(v);
            setSnd(v);
            if (v) playSound("pop");
          }}
        />
      </div>
    </Section>
  );
}

/** Besoin d'aide ? Tabac Info Service 39 89, sans allégation médicale. */
export function HelpCard() {
  return (
    <Section icon={<HeartHandshake />} title="Besoin d'aide ?" tone="lavender" id="aide">
      <p className="text-base">Tu n'as pas à traverser ça sans soutien. Tabac Info Service est un service public d'aide à l'arrêt du tabac : des professionnels t'écoutent et t'accompagnent.</p>
      <a
        href="tel:3989"
        className="btn3d btn3d--lavender btn3d--lg btn3d--block mt-4 no-underline"
        aria-label="Appeler Tabac Info Service au 39 89"
      >
        <Phone size={22} aria-hidden="true" />
        Appeler le 39 89
      </a>
      <p className="mt-3 text-sm text-ink-2">
        Nuageou t'accompagne au quotidien, mais ne remplace pas l'avis d'un médecin ou d'un autre professionnel de santé. Pour toute question sur ta santé ou un traitement, parles-en avec l'un d'eux.
      </p>
    </Section>
  );
}

/** Installer l'app (guide adapté à l'appareil). */
export function InstallCard() {
  const { standalone, canPrompt, promptInstall } = useInstall();
  return (
    <Section icon={<Smartphone />} title="Installer l'app" id="installer">
      {standalone ? (
        <p className="text-base text-ink-2">Nuageou est installée sur cet appareil : elle s'ouvre en plein écran et fonctionne sans réseau.</p>
      ) : (
        <>
          <p className="mb-3 text-base text-ink-2">En plein écran, même sans réseau. Sur iPhone, c'est aussi la seule façon de garder tes données en sûreté : le stockage de Safari et celui de l'app installée sont séparés.</p>
          {canPrompt ? (
            <Button3D block icon={<Download size={20} />} onClick={() => void promptInstall()} className="mb-3">
              Installer maintenant
            </Button3D>
          ) : null}
          <InstallGuide />
        </>
      )}
    </Section>
  );
}

/** À propos : version, crédits, mentions. */
export function AboutCard() {
  const [open, setOpen] = useState(false);
  return (
    <Section icon={<Info />} title="À propos" id="apropos">
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between gap-3 rounded-2xl bg-surface-2 px-3 py-2">
          <dt className="text-ink-2">Version de l'app</dt>
          <dd className="font-bold">{pkg.version}</dd>
        </div>
        <div className="flex justify-between gap-3 rounded-2xl bg-surface-2 px-3 py-2">
          <dt className="text-ink-2">Nuagédex</dt>
          <dd className="font-bold">
            catalogue {CATALOG.version} · {CATALOG.creatures.length} créatures
          </dd>
        </div>
      </dl>
      <ul className="mt-3 flex flex-col gap-1.5 text-sm text-ink-2">
        <li>Aucun compte, aucune publicité : tes données restent sur cet appareil.</li>
        <li>Souffle et toutes les créatures sont des dessins originaux.</li>
        <li>Polices Fredoka et Nunito (licence SIL Open Font), icônes Lucide.</li>
        <li>Nuageou accompagne un projet personnel d'arrêt ou de réduction du tabac. Ce n'est pas un dispositif médical et il ne remplace pas un professionnel de santé.</li>
      </ul>
      <Button3D variant="ghost" size="sm" className="mt-3" onClick={() => setOpen(true)}>
        Ce que l'app garde sur ton téléphone
      </Button3D>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Tes données restent chez toi"
        description="Cigarettes, envies, bilans, collection, réglages, sorties et pages de carnet sont enregistrés dans le navigateur de cet appareil. Rien n'est envoyé ailleurs. C'est pour ça qu'une sauvegarde est précieuse."
        actions={<Button3D onClick={() => setOpen(false)}>Compris</Button3D>}
      />
    </Section>
  );
}

/** Réinitialisation, confirmée en deux temps. */
export function ResetCard() {
  const router = useRouter();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setStep(0);
    setSure(false);
  };
  const doReset = async () => {
    setBusy(true);
    try {
      await useApp.getState().resetAll();
      toast({ message: "Tout est effacé. On repart de zéro.", tone: "info" });
      setStep(0);
      router.replace("/onboarding");
    } catch {
      toast("L'effacement n'a pas pu se terminer. Réessaie.");
    } finally {
      setBusy(false);
      setSure(false);
    }
  };

  return (
    <Section icon={<RotateCcw />} title="Tout effacer" tone="mist" id="reset">
      <p className="text-sm text-ink-2">
        Efface tes cigarettes, ta collection, tes sorties, ton carnet, tes réglages et recommence l'inscription. C'est définitif : exporte une sauvegarde avant si tu veux pouvoir revenir en arrière.
      </p>
      <Button3D variant="ghost" className="mt-3" block onClick={() => setStep(1)}>
        Réinitialiser Nuageou
      </Button3D>

      <Dialog
        open={step === 1}
        onClose={close}
        role="alertdialog"
        title="Tout effacer ?"
        description="Cigarettes, envies, bilans, créatures, tenues, plan, sorties et pages de carnet disparaissent de cet appareil. Une sauvegarde exportée avant te permettrait de tout retrouver."
        actions={
          <>
            <Button3D variant="ghost" onClick={close} data-autofocus>
              Non, je garde tout
            </Button3D>
            <Button3D variant="lavender" onClick={() => setStep(2)}>
              Continuer
            </Button3D>
          </>
        }
      />
      <Dialog
        open={step === 2}
        onClose={close}
        role="alertdialog"
        title="Dernière vérification"
        description="Après ça, il n'y a plus de retour possible sans fichier de sauvegarde."
        actions={
          <>
            <Button3D variant="lavender" disabled={!sure} loading={busy} onClick={doReset}>
              Effacer définitivement
            </Button3D>
            <Button3D variant="ghost" onClick={close} data-autofocus>
              Annuler
            </Button3D>
          </>
        }
      >
        <label className="flex min-h-[44px] items-start gap-3 rounded-2xl bg-surface-2 p-3 text-sm font-bold">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--lav-d))]" />
          J'ai compris : tout sera effacé de cet appareil.
        </label>
      </Dialog>
    </Section>
  );
}
