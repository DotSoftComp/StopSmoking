import { GoScreen } from "@/features/outings/GoScreen";

/**
 * Une sortie a un identifiant créé sur l'appareil : une seule page est prégénérée (« _ »). L'écran lit l'identifiant dans
 * l'adresse côté client, et le service worker sert cette page quand on ouvre /outings/go/<id> hors ligne.
 */
export function generateStaticParams() {
  return [{ id: "_" }];
}

export default function Page() {
  return <GoScreen />;
}
