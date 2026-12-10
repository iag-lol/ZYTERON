import { formatRaffleClp, getRaffleTier, RAFFLE_TIERS } from "@/config/rifas-sorteos";

/**
 * Construcción del payload de cotización de rifas y sorteos.
 *
 * Es una función pura (sin DOM) para poder validarla en pruebas contra el
 * esquema real del servidor (`quoteRequestSchema`). El resultado se envía a
 * /api/cotizaciones: el mismo pipeline comercial del cotizador, sin CRM paralelo.
 */

export type Choice = "si" | "no" | "no-se";

export const PLATFORM_TYPES = [
  "Tienda de stickers digitales con números únicos",
  "Plataforma de sorteos (ruleta o al agua)",
  "Ambas: tienda y sorteo",
  "Aún no lo tengo definido",
] as const;
export const CAMPAIGNS = ["1 campaña", "2 a 3 campañas", "4 o más campañas", "Aún no lo sé"] as const;
export const VOLUMES = [
  "Hasta 500 stickers por campaña",
  "500 a 5.000 stickers por campaña",
  "Más de 5.000 stickers por campaña",
  "Aún no lo sé",
] as const;
export const INTEGRATIONS = [
  "Pasarela de pagos",
  "Correo transaccional",
  "WhatsApp Business API",
  "Google Analytics y Meta Pixel",
  "API o sistema propio",
  "Otra",
] as const;
export const BUDGETS = [
  { label: "Hasta $1.000.000 + IVA", value: "mas-700000" },
  { label: "$1.000.000 a $2.000.000 + IVA", value: "700000-2000000" },
  { label: "Más de $2.000.000 + IVA", value: "2000000-5000000" },
  { label: "Aún no lo defino", value: "no-claro" },
] as const;
export const DEADLINES = [
  { label: "Lo antes posible", value: "urgente", urgency: "alto" },
  { label: "Este mes", value: "este-mes", urgency: "medio" },
  { label: "Sin apuro", value: "sin-apuro", urgency: "bajo" },
  { label: "Aún no lo sé", value: "no-claro", urgency: "bajo" },
] as const;

export type RifasQuoteInput = {
  contactName: string;
  brand: string;
  contactEmail: string;
  contactWhatsapp: string;
  planId: string;
  platformType: string;
  campaigns: string;
  volume: string;
  integrations: string[];
  roulette: string;
  water: string;
  whatsapp: string;
  hasDomain: string;
  hasLogo: string;
  budgetLabel: string;
  deadlineLabel: string;
  notes: string;
  honeypot: string;
  /** Atribución comercial ya saneada (UTM y host de referencia; nunca datos personales). */
  utm?: string;
  referrerHost?: string;
  origin: string;
};

const yesNo = (value: string): Choice => (value === "Sí" ? "si" : value === "No" ? "no" : "no-se");

export function buildRifasQuotePayload(input: RifasQuoteInput) {
  const tier = getRaffleTier(input.planId) ?? RAFFLE_TIERS[1];
  const budget = BUDGETS.find((item) => item.label === input.budgetLabel) ?? BUDGETS[3];
  const deadline = DEADLINES.find((item) => item.label === input.deadlineLabel) ?? DEADLINES[3];

  const answers = [
    {
      key: "plan",
      label: "Plan seleccionado",
      value: `${tier.name} (desde ${formatRaffleClp(tier.developmentFrom)} + IVA)`,
    },
    { key: "tipo-plataforma", label: "Tipo de plataforma", value: input.platformType || "No indicado" },
    { key: "campanas", label: "Cantidad estimada de campañas", value: input.campaigns || "No indicado" },
    { key: "volumen", label: "Volumen de operaciones esperado", value: input.volume || "No indicado" },
    {
      key: "integraciones",
      label: "Integraciones requeridas",
      value: input.integrations.join(", ") || "Ninguna indicada",
    },
    { key: "ruleta", label: "Necesita ruleta digital", value: input.roulette || "No sé" },
    { key: "al-agua", label: "Necesita modalidad al agua", value: input.water || "No sé" },
    { key: "whatsapp", label: "Necesita WhatsApp", value: input.whatsapp || "No sé" },
    { key: "presupuesto", label: "Presupuesto", value: budget.label },
    { key: "origen", label: "Formulario de origen", value: input.origin },
    ...(input.utm ? [{ key: "utm", label: "Origen comercial (UTM)", value: input.utm }] : []),
    ...(input.referrerHost
      ? [{ key: "referrer", label: "Sitio de referencia", value: input.referrerHost }]
      : []),
  ];

  return {
    tier,
    payload: {
      projectType: "plataforma-sorteos" as const,
      businessName: input.brand,
      businessRubro: "Rifas, sorteos y stickers digitales",
      businessCity: "",
      hasWebsite: "no-se" as Choice,
      hasLogo: yesNo(input.hasLogo),
      hasDomain: yesNo(input.hasDomain),
      hasContent: "no-se" as Choice,
      projectSummary: `${tier.name} · ${input.platformType || "Plataforma de sorteos"}`.slice(0, 240),
      projectAnswers: answers,
      projectComment: input.notes.slice(0, 1200),
      budgetRange: budget.value,
      deadline: deadline.value,
      urgency: deadline.urgency,
      contactName: input.contactName,
      contactWhatsapp: input.contactWhatsapp,
      contactEmail: input.contactEmail,
      contactCompany: input.brand,
      currentWebsite: "",
      additionalMessage: "",
      honeypot: input.honeypot,
    },
  };
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid"];

/** Extrae UTM de una query string, conservando solo valores cortos y seguros. */
export function readUtm(search: string): string {
  const params = new URLSearchParams(search);
  return UTM_KEYS.map((key) => {
    const value = params.get(key)?.trim().slice(0, 80);
    return value && /^[\w.~%+\- ]+$/.test(value) ? `${key}=${value}` : "";
  })
    .filter(Boolean)
    .join(" | ");
}
