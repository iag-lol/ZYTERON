/**
 * Fuente única de precios, planes y textos legales de la línea «Desarrollo web
 * para rifas, sorteos y stickers digitales».
 *
 * Todos los montos son en pesos chilenos (CLP) y NO incluyen IVA. La página
 * pilar, las subpáginas, el JSON-LD, el formulario y las pruebas leen de aquí:
 * si un precio cambia, cambia en un solo lugar.
 *
 * No se publican costos internos de proveedores ni márgenes. Los valores
 * mensuales son precios de venta "desde"; los límites de capacidad definitivos
 * se fijan por contrato tras validar los costos reales de los proveedores.
 */

export const RIFAS_PATH = "/desarrollo-web-rifas-sorteos";
export const RIFAS_DEMO_PATH = "/demo/rifas-sorteos";
export const RIFAS_QUOTE_ANCHOR = "#cotizar";

/** Fecha real de la última revisión del contenido de la sección (se cambia al editar textos o precios). */
export const RIFAS_LAST_UPDATED = "2026-12-09";
export const RIFAS_LAST_UPDATED_LABEL = "9 de diciembre de 2026";

export type RaffleTierId = "rifa-inicial" | "rifa-profesional" | "rifa-empresarial";

export type RaffleTier = {
  id: RaffleTierId;
  name: string;
  shortName: string;
  /** Desarrollo inicial, pago único, CLP sin IVA. */
  developmentFrom: number;
  /** Infraestructura administrada mensual, CLP sin IVA. */
  infrastructureFrom: number;
  /** Soporte y mantenimiento mensual, CLP sin IVA. */
  supportFrom: number;
  /** Mensualidad total publicada, CLP sin IVA. Debe igualar infraestructura + soporte. */
  monthlyFrom: number;
  recommended: boolean;
  audience: string;
  /** Lo que se suma al plan anterior (o la lista completa en el plan de entrada). */
  includesBase: string | null;
  features: string[];
};

export const RAFFLE_TIERS: RaffleTier[] = [
  {
    id: "rifa-inicial",
    name: "Plan Rifa Inicial",
    shortName: "Inicial",
    developmentFrom: 749_990,
    infrastructureFrom: 60_000,
    supportFrom: 169_990,
    monthlyFrom: 229_990,
    recommended: false,
    audience: "Emprendedores y negocios que necesitan una plataforma inicial.",
    includesBase: null,
    features: [
      "Diseño web personalizado",
      "Diseño adaptable a computadores y celulares",
      "Configuración de dominio propio",
      "Catálogo de stickers digitales",
      "Venta individual y por paquetes",
      "Carrito de compras",
      "Integración con una pasarela de pagos compatible y autorizada",
      "Generación de identificadores únicos",
      "Prevención de números duplicados",
      "Confirmaciones automáticas por correo",
      "Panel administrativo",
      "Administración de compradores",
      "Una campaña activa",
      "Ficha técnica del vehículo o premio",
      "Galería de fotografías",
      "Contador regresivo configurable",
      "Barra de progreso basada en registros reales",
      "Publicación de resultados",
      "Exportación a Excel",
      "Base de datos independiente",
      "SEO técnico inicial",
    ],
  },
  {
    id: "rifa-profesional",
    name: "Plan Rifa Profesional",
    shortName: "Profesional",
    developmentFrom: 999_990,
    infrastructureFrom: 100_000,
    supportFrom: 169_990,
    monthlyFrom: 269_990,
    recommended: true,
    audience: "Organizadores con varias campañas, comunidad de compradores y necesidad de reportes.",
    includesBase: "Todo lo del Plan Rifa Inicial, más:",
    features: [
      "Dashboard comercial avanzado",
      "Múltiples campañas simultáneas",
      "Portal de compradores",
      "Consulta de stickers adquiridos",
      "Cupones y descuentos",
      "Gestión avanzada de paquetes",
      "Reportes comerciales",
      "Exportación avanzada de registros",
      "Google Analytics 4",
      "Meta Pixel",
      "SEO avanzado",
      "Códigos QR de verificación",
      "Personalización avanzada de campañas",
      "Ruleta digital",
      "Modalidad de sorteo «al agua»",
      "Visualización pública de resultados",
      "Historial de resultados y números descartados conforme a las bases",
    ],
  },
  {
    id: "rifa-empresarial",
    name: "Plan Rifa Empresarial",
    shortName: "Empresarial",
    developmentFrom: 1_399_990,
    infrastructureFrom: 150_000,
    supportFrom: 299_990,
    monthlyFrom: 449_990,
    recommended: false,
    audience: "Operaciones de mayor volumen, con equipos, auditoría e integraciones propias.",
    includesBase: "Todo lo del Plan Rifa Profesional, más:",
    features: [
      "Sorteos con múltiples premios",
      "Personalización visual avanzada de la ruleta",
      "Pantalla de presentación para transmisiones en vivo",
      "Integración con WhatsApp Business API, sujeta a aprobación",
      "Sistema de referidos",
      "Roles y permisos administrativos",
      "Auditoría avanzada",
      "Historial detallado de operaciones",
      "Integraciones mediante API",
      "Reportes empresariales",
      "Arquitectura preparada para ampliaciones de capacidad",
      "Automatizaciones adicionales",
      "SEO técnico especializado",
      "Soporte prioritario",
      "Integraciones comerciales personalizadas según alcance contratado",
    ],
  },
];

export const RAFFLE_ENTRY_PRICE = RAFFLE_TIERS[0].developmentFrom;

export function getRaffleTier(id: string): RaffleTier | undefined {
  return RAFFLE_TIERS.find((tier) => tier.id === id);
}

/** Formatea un monto CLP: 749990 → "$749.990". */
export function formatRaffleClp(amount: number): string {
  return `$${new Intl.NumberFormat("es-CL").format(amount)}`;
}

/** "Desde $749.990 + IVA". */
export function raffleFromPrice(amount: number): string {
  return `Desde ${formatRaffleClp(amount)} + IVA`;
}

/**
 * Comprueba que las mensualidades publicadas sean consistentes: la suma de
 * infraestructura y soporte debe igualar el total, y los planes deben escalar.
 * Se ejecuta en las pruebas automatizadas.
 */
export function validateRaffleTiers(tiers: RaffleTier[] = RAFFLE_TIERS): string[] {
  const problems: string[] = [];
  tiers.forEach((tier, index) => {
    if (tier.infrastructureFrom + tier.supportFrom !== tier.monthlyFrom) {
      problems.push(`${tier.id}: infraestructura + soporte no iguala la mensualidad publicada`);
    }
    const previous = tiers[index - 1];
    if (previous) {
      if (tier.developmentFrom <= previous.developmentFrom)
        problems.push(`${tier.id}: el desarrollo no escala respecto de ${previous.id}`);
      if (tier.monthlyFrom <= previous.monthlyFrom)
        problems.push(`${tier.id}: la mensualidad no escala respecto de ${previous.id}`);
    }
  });
  if (tiers.filter((tier) => tier.recommended).length !== 1)
    problems.push("debe existir exactamente un plan recomendado");
  return problems;
}

/** Qué cubre la mensualidad, "según el contrato". */
export const MONTHLY_SCOPE = [
  "Hosting administrado",
  "Base de datos",
  "Certificado SSL",
  "Almacenamiento",
  "Administración de infraestructura",
  "Actualizaciones de seguridad",
  "Mantenimiento correctivo",
  "Monitoreo",
  "Copias de seguridad según capacidad contratada",
  "Correos transaccionales dentro de los límites contratados",
  "Soporte técnico",
];

/** Conceptos que se cotizan aparte cuando corresponde. */
export const SEPARATE_COSTS = [
  "Consumos extraordinarios de infraestructura",
  "Registro y renovación de dominios",
  "Licencias de herramientas externas",
  "Mensajes de WhatsApp sobre los límites contratados",
  "Comisiones de la pasarela de pagos",
  "Correos transaccionales sobre los límites contratados",
];

export const PRICE_NOTE =
  "Valores en pesos chilenos (CLP), no incluyen IVA. Precios «desde»: el valor final depende del alcance, el volumen y las integraciones acordadas por escrito.";

export const COMMISSION_NOTE =
  "Zyteron no cobra comisión sobre las ventas de tu campaña. Las comisiones de la pasarela de pagos y de otros terceros son independientes y las define cada proveedor.";

export const ROLE_NOTE =
  "Zyteron desarrolla y mantiene la tecnología. No organiza los concursos, no recibe los fondos de los participantes y no determina a los ganadores: esas responsabilidades son del organizador de cada campaña.";

export const LEGAL_NOTE =
  "La puesta en marcha de una campaña real depende de la revisión jurídica de su modelo y sus bases, de las autorizaciones que apliquen, de la aprobación de la pasarela de pagos y de los proveedores de mensajería. Zyteron no garantiza la legalidad de una campaña por su denominación comercial y esta página no constituye asesoría legal.";

export const DEMO_NOTE =
  "Demostración con datos ficticios. No procesa pagos reales, no recopila datos de participantes ni entrega premios.";
