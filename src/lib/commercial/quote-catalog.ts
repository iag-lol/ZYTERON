import {
  ADDON_CATALOG,
  AI_SERVICES,
  FLEET_HARDWARE_AMOUNTS,
  FLEET_PLATFORM_MAINTENANCE,
  MAINTENANCE_CATALOG,
  PLAN_CATALOG,
  SERVICE_PRICE_AMOUNTS,
  fleetQuote,
} from "@/config/pricing";

/**
 * Motor de cotización del área comercial.
 *
 * Lee TODOS los precios de `config/pricing.ts` (fuente única) y los aplana en
 * un catálogo seleccionable. El ejecutivo nunca escribe un precio a mano: elige
 * ítems del catálogo y el motor calcula neto, descuento, IVA y total. Es una
 * función pura para poder probarla sin base de datos.
 */

export const IVA_RATE = 0.19;

/** Descuento máximo que un ejecutivo puede solicitar; Zyteron lo aprueba al validar. */
export const MAX_EXECUTIVE_DISCOUNT_PCT = 10;

/** Cantidad máxima por ítem para evitar errores de tipeo evidentes. */
export const MAX_QTY = 500;

export type CatalogGroup =
  | "Páginas y tiendas"
  | "Sistemas web"
  | "Plataformas corporativas"
  | "Adicionales"
  | "Inteligencia artificial"
  | "Mantención mensual"
  | "Servicios mensuales"
  | "Flotas y GPS";

export type CatalogItem = {
  key: string;
  group: CatalogGroup;
  name: string;
  description: string;
  /** Monto unitario neto (sin IVA) en CLP. */
  amount: number;
  /** "once" se cobra una vez; "monthly" es recurrente y no entra al total inicial. */
  billing: "once" | "monthly";
  /** El valor es "desde": el alcance final se confirma al validar. */
  isFrom: boolean;
  /** Exige levantamiento previo: Zyteron debe revisar antes de comprometer precio. */
  requiresDiscovery?: boolean;
  /** Ítem especial: la cantidad son vehículos y se expande en varias líneas. */
  fleet?: boolean;
  /** Plazo referencial cuando existe. */
  deadline?: string;
};

const BLOCK_GROUP: Record<string, CatalogGroup> = {
  web: "Páginas y tiendas",
  ecommerce: "Páginas y tiendas",
  sistemas: "Sistemas web",
  corporativo: "Plataformas corporativas",
};

function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Catálogo completo y vigente. Se calcula una vez; los precios vienen de pricing.ts. */
export const QUOTE_CATALOG: CatalogItem[] = [
  ...PLAN_CATALOG.map<CatalogItem>((plan) => ({
    key: `plan:${plan.id}`,
    group: BLOCK_GROUP[plan.block] ?? "Páginas y tiendas",
    name: plan.name,
    description: plan.summary,
    amount: plan.amount,
    billing: "once",
    isFrom: true,
    requiresDiscovery: plan.requiresDiscovery,
    deadline: plan.deadline,
  })),
  ...ADDON_CATALOG.flatMap<CatalogItem>((item) => {
    const once: CatalogItem = {
      key: `addon:${item.id}`,
      group: "Adicionales",
      name: `${item.name} (${item.category})`,
      description: item.note ?? `Módulo adicional · ${item.category}.`,
      amount: item.amount,
      billing: "once",
      isFrom: true,
    };
    if (!item.monthlyAmount) return [once];
    return [
      once,
      {
        key: `addon:${item.id}:mensual`,
        group: "Servicios mensuales",
        name: `${item.name} · mensualidad`,
        description: `Costo recurrente asociado a ${item.name.toLowerCase()}.`,
        amount: item.monthlyAmount,
        billing: "monthly",
        isFrom: true,
      },
    ];
  }),
  ...AI_SERVICES.flatMap<CatalogItem>((service) => [
    {
      key: `ia:${slug(service.name)}`,
      group: "Inteligencia artificial",
      name: `${service.name} · implementación`,
      description: service.description,
      amount: service.setupAmount,
      billing: "once",
      isFrom: true,
    },
    ...(service.monthlyAmount
      ? [
          {
            key: `ia:${slug(service.name)}:mensual`,
            group: "Inteligencia artificial" as const,
            name: `${service.name} · mensualidad`,
            description: "Operación mensual. No incluye el consumo de modelos de IA ni servicios de terceros.",
            amount: service.monthlyAmount,
            billing: "monthly" as const,
            isFrom: true,
          },
        ]
      : []),
  ]),
  ...MAINTENANCE_CATALOG.map<CatalogItem>((item) => ({
    key: `mant:${slug(item.name)}`,
    group: "Mantención mensual",
    name: item.name,
    description: item.includes.slice(0, 3).join(" · "),
    amount: item.amount,
    billing: "monthly",
    isFrom: true,
  })),
  {
    key: "servicio:automatizacion-whatsapp",
    group: "Servicios mensuales",
    name: "Automatización de WhatsApp para empresas",
    description: "Flujos automáticos de atención y derivación por WhatsApp.",
    amount: SERVICE_PRICE_AMOUNTS.automationWhatsapp,
    billing: "once",
    isFrom: true,
  },
  {
    key: "servicio:soporte-ti",
    group: "Servicios mensuales",
    name: "Soporte TI para pymes",
    description: "Soporte técnico y continuidad operativa para equipos y sistemas.",
    amount: SERVICE_PRICE_AMOUNTS.supportTi,
    billing: "monthly",
    isFrom: true,
  },
  {
    key: "flota:plataforma",
    group: "Flotas y GPS",
    name: "Plataforma de flota con GPS (por vehículo)",
    description:
      "Desarrollo de la plataforma según tramo, GPS e instalación por vehículo, y operación mensual por vehículo más mantención de la plataforma.",
    amount: 0,
    billing: "once",
    isFrom: true,
    fleet: true,
  },
];

const BY_KEY = new Map(QUOTE_CATALOG.map((item) => [item.key, item]));

export function findCatalogItem(key: string): CatalogItem | undefined {
  return BY_KEY.get(key);
}

// -- Cálculo ------------------------------------------------------------------

export type SelectionInput = { key: string; qty: number };

export type PricedLine = {
  key: string;
  name: string;
  detail?: string;
  qty: number;
  unit: string;
  unitPrice: number;
  /** Subtotal neto de la línea. */
  lineTotal: number;
  billing: "once" | "monthly";
  isFrom: boolean;
  requiresDiscovery: boolean;
};

export type QuotePricing = {
  lines: PricedLine[];
  /** Neto inicial (solo ítems de pago único), antes de descuento. */
  subtotal: number;
  discountPct: number;
  discountAmount: number;
  /** Neto inicial con descuento. */
  net: number;
  iva: number;
  total: number;
  /** Mensualidad neta recurrente (no incluida en el total inicial). */
  monthlyNet: number;
  monthlyIva: number;
  monthlyTotal: number;
  requiresDiscovery: boolean;
  /** Errores de validación legibles; si hay alguno, no se debe guardar. */
  errors: string[];
};

function normalizeQty(value: unknown): number {
  const qty = Math.floor(Number(value));
  if (!Number.isFinite(qty)) return 0;
  return Math.min(MAX_QTY, Math.max(0, qty));
}

const clampPct = (value: unknown): number => {
  const pct = Number(value);
  if (!Number.isFinite(pct)) return 0;
  return Math.min(MAX_EXECUTIVE_DISCOUNT_PCT, Math.max(0, Math.round(pct * 100) / 100));
};

export function priceSelection(
  selection: SelectionInput[],
  discountPct: unknown = 0,
): QuotePricing {
  const errors: string[] = [];
  const lines: PricedLine[] = [];
  const seen = new Set<string>();

  for (const entry of selection) {
    const item = findCatalogItem(String(entry?.key ?? ""));
    if (!item) {
      errors.push(`El ítem "${String(entry?.key ?? "")}" no existe en el catálogo de Zyteron.`);
      continue;
    }
    if (seen.has(item.key)) {
      errors.push(`"${item.name}" está repetido: ajusta la cantidad en lugar de duplicarlo.`);
      continue;
    }
    seen.add(item.key);
    const qty = normalizeQty(entry.qty);
    if (qty < 1) {
      errors.push(`La cantidad de "${item.name}" debe ser al menos 1.`);
      continue;
    }

    if (item.fleet) {
      const fleet = fleetQuote(qty);
      lines.push(
        {
          key: `${item.key}#desarrollo`,
          name: `Desarrollo plataforma de flota · ${fleet.tier.label}`,
          detail: `Tramo ${fleet.tier.label} (${fleet.count} vehículo(s)). Valor referencial del tramo.`,
          qty: 1,
          unit: "proyecto",
          unitPrice: fleet.development,
          lineTotal: fleet.development,
          billing: "once",
          isFrom: true,
          requiresDiscovery: true,
        },
        {
          key: `${item.key}#gps`,
          name: "Equipo GPS configurado e integrado",
          qty: fleet.count,
          unit: "vehículo",
          unitPrice: FLEET_HARDWARE_AMOUNTS.gps,
          lineTotal: fleet.gps,
          billing: "once",
          isFrom: false,
          requiresDiscovery: false,
        },
        {
          key: `${item.key}#instalacion`,
          name: "Instalación profesional por vehículo",
          qty: fleet.count,
          unit: "vehículo",
          unitPrice: FLEET_HARDWARE_AMOUNTS.installation,
          lineTotal: fleet.installation,
          billing: "once",
          isFrom: false,
          requiresDiscovery: false,
        },
        {
          key: `${item.key}#infra`,
          name: "Infraestructura mensual por vehículo conectado",
          detail: `Tramo ${fleet.tier.label}.`,
          qty: fleet.count,
          unit: "vehículo/mes",
          unitPrice: fleet.tier.perVehicle,
          lineTotal: fleet.infrastructure,
          billing: "monthly",
          isFrom: false,
          requiresDiscovery: false,
        },
        {
          key: `${item.key}#mantencion`,
          name: "Mantención mensual de la plataforma de flota",
          qty: 1,
          unit: "mes",
          unitPrice: FLEET_PLATFORM_MAINTENANCE,
          lineTotal: FLEET_PLATFORM_MAINTENANCE,
          billing: "monthly",
          isFrom: false,
          requiresDiscovery: false,
        },
      );
      continue;
    }

    lines.push({
      key: item.key,
      name: item.name,
      detail: item.description,
      qty,
      unit: item.billing === "monthly" ? "mes" : "unidad",
      unitPrice: item.amount,
      lineTotal: item.amount * qty,
      billing: item.billing,
      isFrom: item.isFrom,
      requiresDiscovery: Boolean(item.requiresDiscovery),
    });
  }

  if (lines.length === 0 && errors.length === 0) {
    errors.push("Agrega al menos un servicio del catálogo.");
  }

  const pct = clampPct(discountPct);
  const subtotal = lines.filter((l) => l.billing === "once").reduce((sum, l) => sum + l.lineTotal, 0);
  const discountAmount = Math.round((subtotal * pct) / 100);
  const net = subtotal - discountAmount;
  const iva = Math.round(net * IVA_RATE);
  const monthlyNet = lines.filter((l) => l.billing === "monthly").reduce((sum, l) => sum + l.lineTotal, 0);
  const monthlyIva = Math.round(monthlyNet * IVA_RATE);

  if (Number(discountPct) > MAX_EXECUTIVE_DISCOUNT_PCT) {
    errors.push(`El descuento solicitado no puede superar el ${MAX_EXECUTIVE_DISCOUNT_PCT}%.`);
  }
  if (net <= 0 && monthlyNet > 0) {
    errors.push(
      "La cotización solo tiene servicios mensuales. Agrega la implementación o el servicio inicial para poder emitirla.",
    );
  }

  return {
    lines,
    subtotal,
    discountPct: pct,
    discountAmount,
    net,
    iva,
    total: net + iva,
    monthlyNet,
    monthlyIva,
    monthlyTotal: monthlyNet + monthlyIva,
    requiresDiscovery: lines.some((l) => l.requiresDiscovery),
    errors,
  };
}

/** Comisión estimada (sobre el neto efectivamente cobrado). */
export function estimateCommission(netAmount: number, pct: number): number {
  const base = Math.max(0, Math.round(Number(netAmount) || 0));
  const rate = Math.min(100, Math.max(0, Number(pct) || 0));
  return Math.round((base * rate) / 100);
}
