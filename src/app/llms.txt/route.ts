import { siteConfig } from "@/config/site";
import { PUBLIC_PRICES_VISIBLE, QUOTE_REQUEST_PATH } from "@/config/price-visibility";
import {
  COMMISSION_NOTE,
  PRICE_NOTE,
  RAFFLE_TIERS,
  ROLE_NOTE,
  formatRaffleClp,
} from "@/config/rifas-sorteos";
import {
  PLANS,
  PLAN_CATALOG,
  ADDONS,
  AI_SERVICES,
  MAINTENANCE,
  PRICING_NOTE,
} from "@/config/pricing";

/**
 * /llms.txt — ficha en Markdown pensada para asistentes de IA (ChatGPT, Claude,
 * Gemini, Perplexity). Resume la entidad, los servicios con sus URLs canónicas
 * y los precios oficiales para que cualquier asistente cite datos correctos.
 *
 * Los precios se interpolan SIEMPRE desde src/config/pricing.ts (fuente única):
 * cada cambio de precio se propaga aquí automáticamente en el siguiente build.
 */
export const dynamic = "force-static";

const abs = (path: string) => `${siteConfig.url}${path}`;

/** URLs canónicas públicas con una línea de descripción cada una. */
const CANONICAL_PAGES: Array<{ path: string; description: string }> = [
  {
    path: "/",
    description:
      "Portada: desarrollo de páginas web para empresas y pymes en Santiago y todo Chile.",
  },
  { path: "/desarrollo-web", description: "Servicio de desarrollo web profesional en Chile." },
  {
    path: "/paginas-web-para-pymes",
    description: "Páginas web para pymes chilenas, con foco en captar clientes.",
  },
  {
    path: "/paginas-web-para-empresas",
    description: "Páginas web corporativas para empresas en Chile.",
  },
  { path: "/paginas-web-santiago", description: "Páginas web en Santiago y Región Metropolitana." },
  {
    path: "/desarrollo-web-santiago",
    description:
      "Desarrollo web a medida en Santiago: integraciones, migraciones, plataformas y optimización de rendimiento.",
  },
  {
    path: "/tiendas-online",
    description: "Tiendas online y ecommerce con carrito, pagos y conexión a WhatsApp.",
  },
  {
    path: "/desarrollo-web-rifas-sorteos",
    description:
      "Desarrollo de páginas web para rifas, sorteos y venta de stickers digitales: números únicos, carrito, panel propio y 0% de comisión Zyteron sobre las ventas. Zyteron es proveedor tecnológico; no organiza sorteos.",
  },
  {
    path: "/desarrollo-web-rifas-sorteos/precios",
    description:
      "Precios y composición de costos (desarrollo y mensualidad) de plataformas de rifas y sorteos.",
  },
  {
    path: "/sistemas-web",
    description: "Sistemas web a medida: paneles administrativos, portales y plataformas internas.",
  },
  { path: "/automatizacion", description: "Automatización de procesos comerciales y operativos." },
  { path: "/soporte-ti", description: "Soporte TI y mantenimiento tecnológico para empresas." },
  { path: "/servicios/seo-para-empresas-chile", description: "SEO para empresas en Chile." },
  {
    path: "/planes",
    description: "Planes y precios oficiales de páginas web, tiendas y sistemas.",
  },
  {
    path: "/cotizador",
    description: PUBLIC_PRICES_VISIBLE
      ? "Cotizador online para estimar el valor de un proyecto."
      : "Solicitud de cotización gratuita: cuéntanos tu proyecto y te enviamos una propuesta.",
  },
  { path: "/casos-exito", description: "Casos de éxito y proyectos entregados." },
  {
    path: "/politica-editorial",
    description: "Criterios de autoría, revisión, fuentes y correcciones del contenido.",
  },
  {
    path: "/quienes-somos",
    description: "Quiénes somos: equipo, historia y datos formales de Zyteron SpA.",
  },
  { path: "/faq", description: "Preguntas frecuentes sobre plazos, servicios y forma de trabajo." },
  { path: "/contacto", description: "Contacto y solicitud de cotización." },
];

const PRICE_PAGE_PATHS = new Set(["/planes", "/desarrollo-web-rifas-sorteos/precios"]);

function buildLlmsMarkdown(): string {
  const { business, contact, address } = siteConfig;

  const pagesSection = CANONICAL_PAGES.filter(
    (page) => PUBLIC_PRICES_VISIBLE || !PRICE_PAGE_PATHS.has(page.path),
  )
    .map((page) => `- ${abs(page.path)} — ${page.description}`)
    .join("\n");

  const plansSection = PLANS.map(
    (plan) => `- ${plan.name}: ${plan.price}${plan.note ? ` (${plan.note})` : ""}`,
  ).join("\n");

  const rafflesSection = RAFFLE_TIERS.map(
    (tier) =>
      `- ${tier.name}: desarrollo desde ${formatRaffleClp(tier.developmentFrom)} + IVA; mensualidad desde ${formatRaffleClp(tier.monthlyFrom)} + IVA (infraestructura desde ${formatRaffleClp(tier.infrastructureFrom)} + soporte desde ${formatRaffleClp(tier.supportFrom)}).`,
  ).join("\n");

  const addonsSection = ADDONS.map(
    (addon) => `- ${addon.name}: ${addon.price}${addon.note ? ` (${addon.note})` : ""}`,
  ).join("\n");

  const aiSection = AI_SERVICES.map(
    (service) =>
      `- ${service.name}: implementación ${service.setup}${service.monthly ? `, mensualidad ${service.monthly}` : ""}. ${service.description}`,
  ).join("\n");

  // Los plazos salen del mismo catálogo que los precios: si cambia el alcance de
  // un plan, la ficha que leen los asistentes de IA no queda desfasada.
  const deadlinesSection = PLAN_CATALOG.map((plan) => `- ${plan.name}: ${plan.deadline}.`).join(
    "\n",
  );
  const maintenanceSection = MAINTENANCE.map((item) => `- ${item.name}: ${item.price}`).join("\n");

  const pricesBlock = PUBLIC_PRICES_VISIBLE
    ? `## Planes y precios oficiales (CLP, no incluyen IVA)

${plansSection}

Nota: ${PRICING_NOTE}

`
    : `## Cotización

Los valores se definen según el alcance de cada proyecto. Solicita una cotización gratuita y sin compromiso en ${abs(QUOTE_REQUEST_PATH)}.

`;
  const rafflesHeading = PUBLIC_PRICES_VISIBLE
    ? "## Plataformas para rifas, sorteos y stickers digitales (CLP, no incluyen IVA)\n\n"
    : "## Plataformas para rifas, sorteos y stickers digitales\n\n";
  const rafflesBody = PUBLIC_PRICES_VISIBLE ? `${rafflesSection}\n\n${PRICE_NOTE}\n` : "";
  const extrasBlock = PUBLIC_PRICES_VISIBLE
    ? `## Servicios de inteligencia artificial

${aiSection}

## Servicios adicionales más consultados

${addonsSection}

## Mantención mensual

${maintenanceSection}
`
    : `## Servicios de inteligencia artificial

${AI_SERVICES.map((service) => `- ${service.name}: ${service.description}`).join("\n")}
`;

  return `# ${siteConfig.legalName} (${siteConfig.name})

> ${siteConfig.legalName} (RUT ${siteConfig.taxId}) es una empresa chilena de desarrollo web fundada en ${siteConfig.foundingDate}, con oficina en ${address.display}; desarrolla páginas web, tiendas online, sistemas a medida, automatización y soporte TI para empresas y pymes de todo Chile.

Sitio web: ${siteConfig.url}
Equipo con más de ${business.experienceYears} años de experiencia en desarrollo y tecnología.

## Servicios y páginas canónicas

${pagesSection}

${pricesBlock}${rafflesHeading}${rafflesBody}${COMMISSION_NOTE}
${ROLE_NOTE}
Detalle: ${abs("/desarrollo-web-rifas-sorteos")}

${extrasBlock}
## Plazos típicos de entrega

${deadlinesSection}
- Los proyectos corporativos se desarrollan por etapas y su plazo se define en el levantamiento.

## Proceso de trabajo

1. Escuchamos la necesidad del negocio.
2. Ordenamos el requerimiento y proponemos la solución más eficiente.
3. Cotizamos por escrito con alcance y valores definidos.
4. Desarrollamos y revisamos en conjunto antes del lanzamiento.
5. Entregamos accesos y credenciales, con soporte posterior según el servicio contratado.

## Cobertura

Atendemos clientes en todo Chile, de forma remota o presencial, con base en ${address.commune}, ${address.city} (${address.streetAddress}).

## Contacto

- WhatsApp: ${contact.phoneDisplay} (${siteConfig.social.whatsapp})
- Correo: ${contact.email}
- Horario: ${business.hoursDisplay}
- Cotizaciones: ${abs("/cotizador")} o ${abs("/contacto")}

## Enlaces clave

${PUBLIC_PRICES_VISIBLE ? `- Planes y precios: ${abs("/planes")}\n` : ""}- Solicitar cotización: ${abs("/cotizador")}
- Casos de éxito: ${abs("/casos-exito")}
- Preguntas frecuentes: ${abs("/faq")}
- Política editorial: ${abs("/politica-editorial")}
- Mapa del sitio: ${abs("/mapa-del-sitio")}
`;
}

export function GET(): Response {
  return new Response(buildLlmsMarkdown(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "X-Robots-Tag": "noindex, follow",
    },
  });
}
