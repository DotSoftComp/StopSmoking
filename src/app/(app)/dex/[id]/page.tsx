import { CATALOG } from "@/data";
import { DexDetailScreen } from "@/features/dex/DexDetailScreen";

/** Une page statique par créature : prégénérées au build, donc disponibles hors ligne une fois mises en cache. */
export function generateStaticParams() {
  return CATALOG.creatures.map((c) => ({ id: c.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DexDetailScreen id={decodeURIComponent(id)} />;
}
