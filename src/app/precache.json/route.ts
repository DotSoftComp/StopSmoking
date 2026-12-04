import { CATALOG } from "@/data";

export const dynamic = "force-static";

/** Liste des pages à garder pour le hors-ligne en plus des écrans principaux (lue par public/sw.js à l'installation). */
export function GET() {
  return Response.json(
    { routes: CATALOG.creatures.map((c) => `/dex/${encodeURIComponent(c.id)}`) },
    { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } },
  );
}
