import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RifasSubpageView } from "@/components/rifas/rifas-subpage";
import { RIFAS_SUBPAGES, getRifasSubpage } from "@/content/rifas-sorteos";
import { createPageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

// Solo existen las subpáginas con intención de búsqueda propia. Cualquier otro
// slug responde 404 real (no soft 404) y no genera URLs duplicadas.
export const dynamicParams = false;

export function generateStaticParams() {
  return RIFAS_SUBPAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getRifasSubpage(slug);
  if (!page) return {};
  return createPageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: page.path,
    ogImagePath: "/desarrollo-web-rifas-sorteos/opengraph-image",
    ogImageAlt: page.h1,
  });
}

export default async function RifasSubpage({ params }: Props) {
  const { slug } = await params;
  const page = getRifasSubpage(slug);
  if (!page) notFound();
  return <RifasSubpageView page={page} />;
}
