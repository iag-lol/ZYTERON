import {
  ADDON_CATALOG,
  ADDON_PRICE_AMOUNTS,
  MAINTENANCE_CATALOG,
  PLAN_PRICE_AMOUNTS,
  clp,
  type AddonCategory,
  type AddonId,
  type PlanId,
} from "@/config/pricing";
import { siteConfig } from "@/config/site";

/**
 * Tope corporativo: sobre este monto no se entrega una cifra automática.
 * Debe coincidir con `CORPORATE_QUOTE_THRESHOLD` de `@/lib/quote-requests`, que no
 * se importa aquí porque ese módulo es de servidor.
 */
const CORPORATE_ESTIMATE_THRESHOLD = 5_000_000;
export const CORPORATE_ESTIMATE_MESSAGE = "Proyecto sujeto a levantamiento técnico y comercial.";

/** Tipos de proyecto del estimador, siempre anclados a un plan de la escalera. */
export type ProjectType =
  | "web-basica"
  | "pyme"
  | "emprendedor"
  | "catalogo"
  | "empresa"
  | "ecommerce"
  | "sistema"
  | "avanzado";

type Feature = {
  id: AddonId;
  description: string;
  /** Tipos de proyecto donde la función ya viene incluida en el precio base. */
  includedIn?: ProjectType[];
};

const ADDON_BY_ID = new Map(ADDON_CATALOG.map((item) => [item.id, item]));

export function addonName(id: AddonId) {
  return ADDON_BY_ID.get(id)?.name ?? id;
}

export function addonMonthly(id: AddonId) {
  return ADDON_BY_ID.get(id)?.monthlyAmount ?? 0;
}

/** El plan que da el precio base de cada tipo de proyecto. */
export const PROJECT_TYPES: Array<{
  id: ProjectType;
  planId: PlanId;
  label: string;
  description: string;
  base: number;
  pages: number;
  planHref: string;
}> = [
  {
    id: "web-basica",
    planId: "web-basica",
    label: "Web básica",
    description: "Presencia inicial de una sola página con contacto directo.",
    base: PLAN_PRICE_AMOUNTS["web-basica"],
    pages: 1,
    planHref: "/planes",
  },
  {
    id: "emprendedor",
    planId: "emprendedor",
    label: "Web para emprendedores",
    description: "Presenta varios servicios y una galería de trabajos.",
    base: PLAN_PRICE_AMOUNTS.emprendedor,
    pages: 4,
    planHref: "/planes",
  },
  {
    id: "pyme",
    planId: "pyme",
    label: "Página web para pyme",
    description: "Sitio profesional con servicios, confianza y formularios.",
    base: PLAN_PRICE_AMOUNTS.pyme,
    pages: 6,
    planHref: "/paginas-web-para-pymes",
  },
  {
    id: "empresa",
    planId: "empresa",
    label: "Página web para empresa",
    description: "Sitio corporativo con estructura comercial y base SEO.",
    base: PLAN_PRICE_AMOUNTS.empresa,
    pages: 10,
    planHref: "/paginas-web-para-empresas",
  },
  {
    id: "catalogo",
    planId: "catalogo",
    label: "Catálogo WhatsApp",
    description: "Recibe pedidos por WhatsApp y coordina el pago con el cliente.",
    base: PLAN_PRICE_AMOUNTS.catalogo,
    pages: 5,
    planHref: "/catalogos-digitales",
  },
  {
    id: "ecommerce",
    planId: "ecommerce",
    label: "Tienda online",
    description: "Catálogo, carrito y pagos online para vender por internet.",
    base: PLAN_PRICE_AMOUNTS.ecommerce,
    pages: 6,
    planHref: "/tiendas-online",
  },
  {
    id: "sistema",
    planId: "sistema",
    label: "Sistema web a medida",
    description: "Plataforma interna con módulos, usuarios y reportes.",
    base: PLAN_PRICE_AMOUNTS.sistema,
    pages: 10,
    planHref: "/sistemas-web",
  },
  {
    id: "avanzado",
    planId: "avanzado",
    label: "Sistema avanzado",
    description: "Multimódulo con permisos, automatizaciones e integraciones.",
    base: PLAN_PRICE_AMOUNTS.avanzado,
    pages: 14,
    planHref: "/sistemas-web",
  },
];

/** Qué tipo de proyecto de la calculadora entra en cada tarjeta del cotizador. */
const QUOTE_PROJECT_TYPE: Record<ProjectType, string> = {
  "web-basica": "web-basica",
  pyme: "web-profesional",
  emprendedor: "web-profesional",
  catalogo: "catalogo",
  empresa: "web-profesional",
  ecommerce: "tienda-online",
  sistema: "sistema-web",
  avanzado: "sistema-web",
};

/**
 * Funcionalidades ofrecidas, agrupadas por la misma categoría que usa el catálogo
 * de adicionales. El nombre y el monto salen siempre de `@/config/pricing`.
 */
export const FEATURE_GROUPS: Array<{ category: AddonCategory; features: Feature[] }> = [
  {
    category: "Funcionalidades web",
    features: [
      {
        id: "advancedForm",
        includedIn: ["pyme", "empresa"],
        description: "Campos condicionales, archivos y validaciones.",
      },
      { id: "multiStepForm", description: "Captura requerimientos por etapas." },
      {
        id: "userLogin",
        description: "Acceso con cuenta para clientes o equipo.",
        includedIn: ["sistema", "avanzado"],
      },
      { id: "clientArea", description: "Portal con documentos, estados o solicitudes." },
      {
        id: "blog",
        includedIn: ["pyme"],
        description: "Publica artículos para posicionar en Google.",
      },
      { id: "advancedSearch", description: "Búsqueda con filtros sobre tu contenido." },
      { id: "multiLanguage", description: "Versión en español e inglés." },
    ],
  },
  {
    category: "WhatsApp y comunicación",
    features: [
      {
        id: "whatsappButton",
        description: "Contacto directo desde cualquier sección.",
        includedIn: ["web-basica", "emprendedor", "pyme", "empresa", "catalogo", "ecommerce"],
      },
      { id: "whatsappForm", description: "El formulario llega directo al WhatsApp del equipo." },
      { id: "whatsappNotifications", description: "Avisos automáticos de pedidos o solicitudes." },
      { id: "whatsappChatbot", description: "Responde consultas frecuentes las 24 horas." },
      {
        id: "followupAutomation",
        description: "Recordatorios y seguimiento comercial automático.",
      },
    ],
  },
  {
    category: "Ecommerce",
    features: [
      {
        id: "manageableCatalog",
        description: "Productos y categorías que edita tu equipo.",
        includedIn: ["catalogo", "ecommerce"],
      },
      {
        id: "payments",
        description: "Pagos en línea con tarjeta.",
        includedIn: ["ecommerce"],
      },
      { id: "products50", description: "Cargamos nosotros el catálogo inicial." },
      {
        id: "stock",
        description: "Control de inventario por producto.",
        includedIn: ["ecommerce"],
      },
      { id: "coupons", description: "Códigos de descuento y campañas." },
      { id: "logistics", description: "Cálculo de despacho y seguimiento." },
      { id: "cartRecovery", description: "Recupera compras que quedaron a medias." },
    ],
  },
  {
    category: "Paneles y sistemas",
    features: [
      {
        id: "miniAdminPanel",
        description: "Administra contenidos, registros y estados.",
        includedIn: ["catalogo", "ecommerce", "sistema", "avanzado"],
      },
      {
        id: "fullAdminPanel",
        description: "Gestión completa de la operación interna.",
        includedIn: ["avanzado"],
      },
      {
        id: "dashboardReports",
        description: "Métricas y exportación de información.",
        includedIn: ["sistema", "avanzado"],
      },
      { id: "booking", description: "Agenda con horarios y confirmaciones." },
      {
        id: "roles",
        description: "Cada perfil ve solo lo que le corresponde.",
        includedIn: ["sistema", "avanzado"],
      },
      { id: "auditLog", description: "Quién hizo qué y cuándo.", includedIn: ["avanzado"] },
      {
        id: "approvals",
        description: "Solicitudes con visto bueno por etapa.",
        includedIn: ["avanzado"],
      },
      {
        id: "docManagement",
        description: "Documentos, versiones y permisos.",
        includedIn: ["avanzado"],
      },
      { id: "multiBranch", description: "Operación separada por sucursal o empresa." },
    ],
  },
  {
    category: "Integraciones",
    features: [
      {
        id: "customApi",
        description: "Conexión a medida con otro sistema.",
        includedIn: ["avanzado"],
      },
      { id: "crm", description: "Los contactos llegan directo a tu CRM." },
      { id: "erp", description: "Sincroniza productos, stock o facturación." },
      { id: "workspace", description: "Microsoft 365 o Google Workspace." },
      { id: "sso", description: "Ingreso con la cuenta corporativa." },
      { id: "webhooks", description: "Envía eventos a otras plataformas." },
      { id: "whatsappAutomation", description: "Respuestas y derivaciones automáticas." },
    ],
  },
  {
    category: "SEO, analítica y reportería",
    features: [
      { id: "advancedSeo", description: "Investigación de keywords y contenido optimizado." },
      { id: "technicalSeo", description: "Rendimiento, datos estructurados y arquitectura." },
      { id: "advancedAnalytics", description: "Eventos, embudos y objetivos medibles." },
      { id: "pdfGenerator", description: "Cotizaciones o documentos automáticos." },
      {
        id: "excelExport",
        description: "Descarga tus registros en Excel y PDF.",
        includedIn: ["sistema", "avanzado"],
      },
    ],
  },
];

const ALL_FEATURES: Feature[] = FEATURE_GROUPS.flatMap((group) => group.features);

/** Opciones de mantención tomadas del catálogo publicado. */
export const MAINTENANCE_OPTIONS: Array<{ id: string; label: string; amount: number }> = [
  { id: "none", label: "Sin mantención por ahora", amount: 0 },
  ...MAINTENANCE_CATALOG.map((item) => ({ id: item.name, label: item.name, amount: item.amount })),
];

export type Selection = {
  projectType: ProjectType;
  extraPages: number;
  extraSections: number;
  selected: AddonId[];
  maintenance: string;
};

// La URL contiene identificadores del catálogo. Ningún importe ni dato personal.
export function decodeSelection(value: unknown): Selection | null {
  if (typeof value !== "string" || value.length > 1600) return null;
  const parts = value.split("~");
  if (parts.length !== 6 || parts[0] !== "v1") return null;
  const [, id, pages, sections, maintenance, addons] = parts;
  const project = PROJECT_TYPES.find((p) => p.id === id);
  if (!project || ![pages, sections].every((n) => /^(?:[0-9]|1[0-5])$/.test(n))) return null;
  const option = MAINTENANCE_OPTIONS.find((o) => o.id === maintenance);
  if (!option) return null;
  const tokens = addons ? addons.split(",") : [];
  const selected = ALL_FEATURES.filter((f) => tokens.includes(f.id)).map((f) => f.id);
  if (selected.length !== tokens.length) return null;
  return {
    projectType: project.id,
    extraPages: Number(pages),
    extraSections: Number(sections),
    selected,
    maintenance: option.id,
  };
}

export function initialSelection(config?: string, planId?: string): Selection {
  return (
    decodeSelection(config) ?? {
      projectType: PROJECT_TYPES.find((p) => p.id === planId)?.id ?? "web-basica",
      extraPages: 0,
      extraSections: 0,
      selected: [],
      maintenance: "none",
    }
  );
}

export function calculatorEstimate(input: Selection) {
  const { projectType, extraPages, extraSections, selected, maintenance } = input;
  const project = PROJECT_TYPES.find((p) => p.id === projectType)!;
  const activeFeatures = ALL_FEATURES.filter(
    (f) => selected.includes(f.id) && !f.includedIn?.includes(projectType),
  );
  const recurring = MAINTENANCE_OPTIONS.find((item) => item.id === maintenance)!;
  const oneTimeTotal =
    project.base +
    extraPages * ADDON_PRICE_AMOUNTS.extraPage +
    extraSections * ADDON_PRICE_AMOUNTS.extraSection +
    activeFeatures.reduce((sum, f) => sum + ADDON_PRICE_AMOUNTS[f.id], 0);
  const monthlyTotal =
    recurring.amount + activeFeatures.reduce((sum, f) => sum + addonMonthly(f.id), 0);
  const needsDiscovery = oneTimeTotal > CORPORATE_ESTIMATE_THRESHOLD;
  const price = needsDiscovery
    ? CORPORATE_ESTIMATE_MESSAGE
    : "Desde " + clp(oneTimeTotal) + " + IVA";
  const config = [
    "v1",
    projectType,
    extraPages,
    extraSections,
    maintenance,
    activeFeatures.map((f) => f.id).join(","),
  ].join("~");
  const query = new URLSearchParams({ plan: projectType, config }).toString();
  const quoteHref = "/cotizador?" + query;
  const editHref = "/calculadora-precio-pagina-web?" + query + "#calculadora";
  const choices = [
    extraPages ? extraPages + " pág. adicionales" : "",
    extraSections ? extraSections + " secciones adicionales" : "",
    ...activeFeatures.map((f) => addonName(f.id)),
    recurring.amount ? recurring.label : "",
  ].filter(Boolean);
  const lines = [
    project.label,
    ...choices,
    "Desarrollo · " + price,
    ...(monthlyTotal ? ["Mensual · " + clp(monthlyTotal) + " + IVA"] : []),
  ];
  const intro = "Hola, quiero una propuesta de Zyteron.\n";
  const message = intro + lines.join("\n");
  const whatsapp =
    siteConfig.social.whatsapp +
    "?text=" +
    encodeURIComponent(
      message.length < 750
        ? message
        : intro +
            project.label +
            "\n" +
            price +
            "\nVer mi configuración en " +
            siteConfig.url +
            quoteHref,
    );
  return {
    project,
    oneTimeTotal,
    monthlyTotal,
    needsDiscovery,
    yearOne: oneTimeTotal + 12 * monthlyTotal,
    activeFeatures,
    price,
    quoteHref,
    editHref,
    whatsapp,
    config,
    choices,
    lines,
    quoteType: QUOTE_PROJECT_TYPE[projectType],
  };
}

export function calculatorAnswers(result: ReturnType<typeof calculatorEstimate>) {
  const answers = [
    { key: "calculator_plan", label: "Plan solicitado", value: result.project.label },
    { key: "calculator_total", label: "Estimación de desarrollo", value: result.price },
  ];
  if (result.monthlyTotal)
    answers.push({
      key: "calculator_recurring",
      label: "Servicios al mes",
      value: clp(result.monthlyTotal) + " + IVA",
    });
  for (let i = 0; i < result.choices.length; i += 6)
    answers.push({
      key: "calculator_extras_" + i,
      label: "Selección del cliente",
      value: result.choices.slice(i, i + 6).join(" · "),
    });
  return answers;
}

/** Para las fichas comerciales, omitir cualquier plan fuera de la calculadora. */
export function planRequestHref(id: string) {
  if (!PROJECT_TYPES.some((p) => p.id === id)) return null;
  return calculatorEstimate(initialSelection(undefined, id)).quoteHref;
}
