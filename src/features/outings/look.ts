"use client";

import { useMemo } from "react";
import { useToday } from "@/store";

/** L'aspect de Souffle du jour (forme et tenues), tel que le portent le cercle de respiration et les bulles. */
export function useSouffleLook(): { form: string; hat: string; face: string; neck: string; held: string } | undefined {
  const today = useToday();
  const l = today?.look;
  return useMemo(() => (l ? { form: l.form.creatureId, hat: l.hat, face: l.face, neck: l.neck, held: l.held } : undefined), [l]);
}
