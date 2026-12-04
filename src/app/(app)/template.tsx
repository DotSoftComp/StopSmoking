import type { ReactNode } from "react";
import { PageTransition } from "@/ui/PageTransition";

/** Un template se remonte à chaque navigation : c'est ce qui rejoue l'entrée d'écran à ressort. */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
