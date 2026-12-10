import type { Metadata } from "next";
import { RifasPillar } from "@/components/rifas/rifas-pillar";
import { RIFAS_PATH } from "@/config/rifas-sorteos";
import { RIFAS_META } from "@/content/rifas-sorteos";
import { createPageMetadata } from "@/lib/seo";

// Contenido 100 % estático: se genera en el build y llega completo en el HTML inicial.
export const metadata: Metadata = createPageMetadata({
  title: RIFAS_META.title,
  description: RIFAS_META.description,
  path: RIFAS_PATH,
  ogImagePath: `${RIFAS_PATH}/opengraph-image`,
  ogImageAlt: "Desarrollo de páginas web para rifas, sorteos y stickers digitales — Zyteron",
});

export default function RifasSorteosPage() {
  return <RifasPillar />;
}
