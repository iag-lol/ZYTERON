import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";
import { siteConfig } from "@/config/site";
import { PRICE_NOTE, RAFFLE_TIERS, RIFAS_PATH, formatRaffleClp } from "@/config/rifas-sorteos";
import { RIFAS_FAQS, RIFAS_META, type RifasFaq, type RifasSubpage } from "@/content/rifas-sorteos";
import { buildAbsoluteUrl } from "@/lib/seo";
import { getBreadcrumbSchema, getFAQSchema } from "@/lib/schema";

const ORGANIZATION_REF = { "@id": `${siteConfig.url}/#organization` };
const WEBSITE_REF = { "@id": `${siteConfig.url}/#website` };

type Crumb = { name: string; path: string };

function breadcrumbNode(pageUrl: string, items: Crumb[]) {
  return { "@id": `${pageUrl}#breadcrumb`, ...getBreadcrumbSchema(items) };
}

function faqNode(pageUrl: string, faqs: RifasFaq[]) {
  const { mainEntity } = getFAQSchema(faqs);
  return {
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    inLanguage: siteConfig.locale,
    isPartOf: { "@id": `${pageUrl}#webpage` },
    mainEntity,
  };
}

export const RIFAS_SERVICE_ID = `${buildAbsoluteUrl(RIFAS_PATH)}#service`;

/**
 * Grafo de la página pilar: WebPage, BreadcrumbList, Service con catálogo de
 * ofertas en CLP y FAQPage, todos relacionados por @id. Los precios salen de
 * RAFFLE_TIERS (la misma fuente que la tabla visible), de modo que el dato
 * estructurado no puede desincronizarse del contenido. No se emiten reseñas ni
 * calificaciones: no existen y no se inventan.
 */
export function buildRifasPillarJsonLd() {
  const pageUrl = buildAbsoluteUrl(RIFAS_PATH);
  const crumbs: Crumb[] = [
    { name: "Inicio", path: "/" },
    { name: "Servicios", path: "/servicios" },
    { name: "Desarrollo web para rifas y sorteos", path: RIFAS_PATH },
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: RIFAS_META.title,
        description: RIFAS_META.description,
        inLanguage: siteConfig.locale,
        isPartOf: WEBSITE_REF,
        about: { "@id": RIFAS_SERVICE_ID },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": RIFAS_SERVICE_ID },
      },
      breadcrumbNode(pageUrl, crumbs),
      {
        "@type": "Service",
        "@id": RIFAS_SERVICE_ID,
        name: "Desarrollo de páginas web para rifas, sorteos y stickers digitales",
        serviceType:
          "Desarrollo de plataformas web para campañas promocionales y venta de stickers digitales",
        description: RIFAS_META.description,
        url: pageUrl,
        provider: ORGANIZATION_REF,
        areaServed: { "@type": "Country", name: "Chile" },
        termsOfService: buildAbsoluteUrl("/terminos"),
        ...(PUBLIC_PRICES_VISIBLE
          ? {
              hasOfferCatalog: {
                "@type": "OfferCatalog",
                "@id": `${pageUrl}#offers`,
                name: "Planes de desarrollo de plataformas de rifas y sorteos",
                itemListElement: RAFFLE_TIERS.map((tier) => ({
                  "@type": "Offer",
                  "@id": `${pageUrl}#${tier.id}`,
                  name: tier.name,
                  description: `${tier.audience} Mensualidad de infraestructura y soporte desde ${formatRaffleClp(tier.monthlyFrom)} + IVA. ${PRICE_NOTE}`,
                  url: `${pageUrl}#planes`,
                  priceCurrency: "CLP",
                  availability: "https://schema.org/InStock",
                  seller: ORGANIZATION_REF,
                  priceSpecification: {
                    "@type": "PriceSpecification",
                    priceCurrency: "CLP",
                    minPrice: tier.developmentFrom,
                    valueAddedTaxIncluded: false,
                  },
                  itemOffered: {
                    "@type": "Service",
                    name: tier.name,
                    provider: ORGANIZATION_REF,
                  },
                })),
              },
            }
          : {}),
      },
      faqNode(pageUrl, RIFAS_FAQS),
    ],
  };
}

/** Grafo de una subpágina: WebPage + BreadcrumbList + FAQPage, ligados al Service pilar. */
export function buildRifasSubpageJsonLd(page: RifasSubpage) {
  const pageUrl = buildAbsoluteUrl(page.path);
  const crumbs: Crumb[] = [
    { name: "Inicio", path: "/" },
    { name: "Desarrollo web para rifas y sorteos", path: RIFAS_PATH },
    { name: page.breadcrumbLabel, path: page.path },
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: page.metaTitle,
        description: page.metaDescription,
        inLanguage: siteConfig.locale,
        isPartOf: WEBSITE_REF,
        about: { "@id": RIFAS_SERVICE_ID },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      breadcrumbNode(pageUrl, crumbs),
      faqNode(pageUrl, page.faqs),
    ],
  };
}
