import type { ReactNode } from "react";
import { Card } from "@/ui";

/** Bloc de l'écran « Moi » : icône, titre, contenu. */
export function Section({ icon, title, tone = "glass", children, id }: { icon: ReactNode; title: string; tone?: "glass" | "solid" | "lavender" | "mint" | "sun" | "mist"; children: ReactNode; id?: string }) {
  return (
    <Card tone={tone} padding="lg" as="section" id={id} aria-labelledby={`${id ?? title}-t`}>
      <div className="mb-3 flex items-center gap-2.5">
        <span aria-hidden="true" className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 text-mint-text [&>svg]:h-5 [&>svg]:w-5">
          {icon}
        </span>
        <h2 id={`${id ?? title}-t`} className="font-display text-xl font-semibold">
          {title}
        </h2>
      </div>
      {children}
    </Card>
  );
}

export const inputClass =
  "h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-base font-bold text-ink outline-none placeholder:font-semibold placeholder:text-ink-2/60 focus:border-lav";
