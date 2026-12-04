"use client";

import type { ReactNode } from "react";
import { HeartHandshake, Phone, Siren, Stethoscope } from "lucide-react";
import { Card, Screen } from "@/ui";
import { BackLink, BlockTitle, Disclaimer } from "./parts";

function Call({ tel, children, label, tone = "lavender" }: { tel: string; children: ReactNode; label: string; tone?: "lavender" | "mint" }) {
  return (
    <a href={`tel:${tel}`} aria-label={label} className={`btn3d btn3d--lg btn3d--block no-underline ${tone === "lavender" ? "btn3d--lavender" : ""}`}>
      <Phone size={22} aria-hidden="true" />
      {children}
    </a>
  );
}

/** /outings/help : le texte « carnet, pas soin », les numéros d'urgence, de prévention et de tabac, et des ressources générales. */
export function HelpScreen() {
  return (
    <Screen title="Besoin d'aide ?" eyebrow="Des personnes sont là" tone="paper">
      <BackLink />
      <div className="flex flex-col gap-4">
        <Disclaimer tone="lavender" />

        <Card tone="solid" padding="lg" as="section" aria-labelledby="urg-t" className="flex flex-col gap-3">
          <BlockTitle id="urg-t" icon={<Siren />}>
            En cas d&apos;urgence
          </BlockTitle>
          <p className="text-base font-bold leading-snug">
            Un danger immédiat, un malaise qui t&apos;inquiète, une douleur dans la poitrine ou une difficulté à respirer qui ne passe pas&nbsp;: appelle le <strong>15</strong> (SAMU) ou le <strong>112</strong> (numéro d&apos;urgence européen). Le doute suffit pour appeler.
          </p>
          <div className="flex flex-col gap-2">
            <Call tel="15" label="Appeler le 15, le SAMU">
              Appeler le 15
            </Call>
            <Call tel="112" label="Appeler le 112, numéro d'urgence européen">
              Appeler le 112
            </Call>
          </div>
        </Card>

        <Card tone="lavender" padding="lg" as="section" aria-labelledby="idees-t" className="flex flex-col gap-3">
          <BlockTitle id="idees-t" icon={<HeartHandshake />}>
            Des idées noires ?
          </BlockTitle>
          <p className="text-base font-bold leading-snug">
            Si tu as des idées noires, tu peux appeler le <strong>3114</strong>, le numéro national de prévention du suicide. C&apos;est gratuit, ouvert 24 h sur 24, 7 jours sur 7, et tu peux appeler même si tu hésites. Des professionnels t&apos;écoutent, sans jugement.
          </p>
          <Call tel="3114" label="Appeler le 3114, prévention du suicide, gratuit, 24 heures sur 24">
            Appeler le 3114
          </Call>
        </Card>

        <Card tone="solid" padding="lg" as="section" aria-labelledby="tabac-t" className="flex flex-col gap-3">
          <BlockTitle id="tabac-t">Pour le tabac</BlockTitle>
          <p className="text-base font-bold leading-snug">Tabac Info Service est un service public : des professionnels t&apos;écoutent et t&apos;accompagnent pour fumer moins ou arrêter.</p>
          <Call tel="3989" label="Appeler Tabac Info Service au 39 89">
            Appeler le 39 89
          </Call>
        </Card>

        <Card tone="solid" padding="lg" as="section" aria-labelledby="pro-t" className="flex flex-col gap-2">
          <BlockTitle id="pro-t" icon={<Stethoscope />}>
            Se faire accompagner
          </BlockTitle>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-base font-bold leading-snug marker:text-lav">
            <li>Ton médecin traitant peut t&apos;écouter et t&apos;orienter, sans que tu aies à tout expliquer d&apos;un coup.</li>
            <li>Un psychologue ou un psychiatre peut t&apos;aider à avancer à ton rythme. La thérapie cognitivo-comportementale (TCC) est l&apos;une des approches utilisées pour les peurs et l&apos;anxiété : un professionnel formé pourra t&apos;en parler.</li>
            <li>Tu peux préparer un rendez-vous avec ton carnet : les pages et les repères de cette application sont à toi, tu choisis ce que tu montres.</li>
            <li>Parler à une personne de confiance compte aussi, même quelques mots.</li>
          </ul>
        </Card>

        <Card tone="mist" padding="lg" as="section" aria-labelledby="limites-t" className="flex flex-col gap-2">
          <h2 id="limites-t" className="font-display text-xl font-semibold">
            Ce que Nuageou ne fait pas
          </h2>
          <p className="text-base font-bold leading-snug text-ink-2">
            Nuageou n&apos;établit aucun diagnostic, ne donne aucun score médical et ne promet aucun résultat. C&apos;est un carnet d&apos;accompagnement : il t&apos;aide à garder une trace et à avancer, pas à te soigner. Tes données restent sur ton téléphone.
          </p>
        </Card>
      </div>
    </Screen>
  );
}
