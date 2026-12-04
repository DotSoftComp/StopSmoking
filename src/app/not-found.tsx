import Link from "next/link";
import { Souffle } from "@/art";
import { Sky } from "@/ui/Sky";

/** Page 404 : Souffle endormi et retour à l'accueil. */
export default function NotFound() {
  return (
    <Sky className="app-shell items-center justify-center px-8 text-center">
      <main className="flex flex-col items-center gap-3">
        <Souffle mood="sleepy" size={170} label={false} />
        <h1 className="font-display text-3xl font-bold">Cette page s'est envolée</h1>
        <p className="max-w-xs text-base text-onsky-2">Souffle ne la retrouve pas. Revenons à ce qui compte.</p>
        <Link href="/" className="btn3d mt-3">
          Retour à l'accueil
        </Link>
      </main>
    </Sky>
  );
}
