import { PLAN_PRICE_AMOUNTS, clp } from "./pricing";
import { siteConfig } from "./site";

/**
 * OFERTA DE DICIEMBRE 2026 · Landing Page + dominio por 1 año
 * -----------------------------------------------------------
 * Fuente única de la promoción: el anuncio de la web, el pago en línea y las
 * pruebas leen todo desde aquí. Para cambiar precio, vigencia o alcance basta
 * editar este archivo.
 *
 * Alcance tomado de la "Web Básica" del tarifario (src/lib/manual-quote/catalog.ts)
 * más el dominio por 1 año, que es lo que añade esta promoción. Como en el resto
 * del sitio, el precio NO incluye IVA y el cobro en línea suma el 19 %.
 */

/** Clave del servicio en `SERVICE_PAYMENT_ITEMS` (pago en línea con Flow). */
export const DECEMBER_OFFER_KEY = "oferta_landing_diciembre";

/** Precio promocional, sin IVA. */
export const DECEMBER_OFFER_AMOUNT = 49990;

/** Precio normal de la Web Básica, para mostrar el ahorro. */
export const DECEMBER_OFFER_REGULAR_AMOUNT = PLAN_PRICE_AMOUNTS["web-basica"];

export const DECEMBER_OFFER_SAVINGS = DECEMBER_OFFER_REGULAR_AMOUNT - DECEMBER_OFFER_AMOUNT;

/**
 * Fin de la oferta: la promoción deja de existir al comenzar el 1 de enero de
 * 2027 (hora de Chile continental en verano, UTC-3). El servidor rechaza pagos
 * desde este instante; el anuncio desaparece solo.
 */
export const DECEMBER_OFFER_ENDS_AT = "2027-01-01T00:00:00-03:00";

export const DECEMBER_OFFER_NAME = "Landing Page + dominio por 1 año";
export const DECEMBER_OFFER_SERVICE_LABEL = "Oferta Diciembre 2026: Landing Page + dominio por 1 año";
export const DECEMBER_OFFER_SOURCE = "oferta-diciembre-2026";
export const DECEMBER_OFFER_DELIVERY = "5 a 10 días hábiles";

export const DECEMBER_OFFER_PRICE_LABEL = `${clp(DECEMBER_OFFER_AMOUNT)} + IVA`;
export const DECEMBER_OFFER_REGULAR_LABEL = `${clp(DECEMBER_OFFER_REGULAR_AMOUNT)} + IVA`;

/** Qué incluye. Mantener alineado con la Web Básica del cotizador. */
export const DECEMBER_OFFER_INCLUDES: ReadonlyArray<{ title: string; detail: string }> = [
  {
    title: "Dominio por 1 año incluido",
    detail: "Tu dirección propia (.cl) registrada y configurada, sin costo extra el primer año.",
  },
  {
    title: "Landing page profesional de 1 página",
    detail: "Hasta 4 secciones: inicio, servicios, empresa y contacto.",
  },
  {
    title: "Diseño adaptable a celular y computador",
    detail: "Se ve y funciona perfecto en cualquier pantalla.",
  },
  {
    title: "Botón de WhatsApp",
    detail: "Tus clientes te escriben con un toque, ya con el mensaje listo.",
  },
  {
    title: "Formulario de contacto",
    detail: "Hasta 5 campos; las consultas llegan directo a tu correo.",
  },
  {
    title: "SEO técnico inicial",
    detail: "Títulos, descripciones, sitemap e indexabilidad para que Google te encuentre.",
  },
  {
    title: "HTTPS y Analytics conectado",
    detail: "Sitio seguro con candado y medición de visitas desde el primer día.",
  },
  {
    title: "Carga de tu contenido",
    detail: "Hasta 8 imágenes y 1.500 palabras que tú nos entregas.",
  },
  {
    title: "2 rondas de ajustes y 30 días de garantía",
    detail: "Corregimos fallas reproducibles del alcance entregado durante 30 días corridos.",
  },
];

/** Lo que NO incluye, dicho sin letra chica. Coherente con los términos de cotización. */
export const DECEMBER_OFFER_EXCLUDES =
  "No incluye hosting, correo corporativo, fotografías ni redacción de textos, panel de edición, blog ni tienda online. Más páginas o funciones se cotizan aparte.";

export const DECEMBER_OFFER_TERMS =
  `El plazo (${DECEMBER_OFFER_DELIVERY}) comienza cuando se confirma el pago y recibimos tus textos, imágenes y accesos. ` +
  "Pago único en pesos chilenos, sin suscripciones automáticas. El dominio corresponde al primer año de registro; " +
  "su renovación es opcional y se informa antes del vencimiento. Promoción válida hasta el 31 de diciembre de 2026.";

// ---------------------------------------------------------------------------
// Utilidades puras (sin DOM): se prueban en december-offer.test.ts
// ---------------------------------------------------------------------------

export function decemberOfferEndsAtMs(): number {
  return Date.parse(DECEMBER_OFFER_ENDS_AT);
}

export function isDecemberOfferActive(nowMs: number = Date.now()): boolean {
  return nowMs < decemberOfferEndsAtMs();
}

export type OfferCountdown = {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function getOfferCountdown(nowMs: number = Date.now()): OfferCountdown {
  const remaining = Math.max(0, decemberOfferEndsAtMs() - nowMs);
  const total = Math.floor(remaining / 1000);
  return {
    expired: remaining <= 0,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/**
 * Normaliza un teléfono chileno a formato internacional. Acepta "9 1234 5678",
 * "+56 9 1234 5678", "56912345678" o "(09) 1234-5678". Devuelve `null` si no
 * parece un número válido. Números extranjeros (8 a 15 dígitos con "+") se
 * conservan tal cual.
 */
export function normalizeOfferPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, "");
  const international = trimmed.startsWith("+");

  if (international && !digits.startsWith("56")) {
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  let national = digits;
  if (national.startsWith("56") && national.length >= 11) national = national.slice(2);
  if (national.startsWith("0") && national.length === 10) national = national.slice(1);

  // Móvil chileno: 9 + 8 dígitos. Fijo: 2 + 8 dígitos o 3x/4x/5x/6x/7x + 7 dígitos.
  if (/^9\d{8}$/.test(national)) return `+56${national}`;
  if (/^2\d{8}$/.test(national)) return `+56${national}`;
  if (/^[3-7]\d{8}$/.test(national)) return `+56${national}`;
  return null;
}

/** Sólo móviles chilenos sirven para WhatsApp. */
export function isChileanMobile(normalized: string | null): boolean {
  return !!normalized && /^\+569\d{8}$/.test(normalized);
}

export function formatOfferPhone(normalized: string): string {
  const m = /^\+56(9)(\d{4})(\d{4})$/.exec(normalized);
  return m ? `+56 ${m[1]} ${m[2]} ${m[3]}` : normalized;
}

/** Enlace a WhatsApp de Zyteron con el mensaje de la oferta ya escrito. */
export function buildOfferWhatsappUrl(name?: string): string {
  const who = name?.trim() ? ` Soy ${name.trim().slice(0, 60)}.` : "";
  const text =
    `Hola Zyteron, vi la oferta de diciembre: ${DECEMBER_OFFER_NAME} por ${DECEMBER_OFFER_PRICE_LABEL}.` +
    `${who} Quiero más información.`;
  return `${siteConfig.social.whatsapp}?text=${encodeURIComponent(text)}`;
}

/** Resumen que se guarda en el lead para que ventas vea todo de un vistazo. */
export function buildOfferLeadMessage(input: {
  business?: string;
  domain?: string;
  contactPhone: string;
  whatsapp: string;
  whatsappSameAsPhone: boolean;
  action: "pagar" | "whatsapp";
}): string {
  return [
    `${DECEMBER_OFFER_SERVICE_LABEL} — ${DECEMBER_OFFER_PRICE_LABEL} (normal ${DECEMBER_OFFER_REGULAR_LABEL}).`,
    `Acción del cliente: ${input.action === "pagar" ? "inició el pago en línea" : "pidió información por WhatsApp"}.`,
    `Teléfono: ${input.contactPhone}.`,
    `WhatsApp: ${input.whatsapp}${input.whatsappSameAsPhone ? " (mismo número)" : " (número distinto)"}.`,
    input.business ? `Negocio o marca: ${input.business}.` : "",
    input.domain ? `Dominio deseado: ${input.domain}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// ---------------------------------------------------------------------------
// Validación del formulario del anuncio
// ---------------------------------------------------------------------------

export type OfferFormValues = {
  name: string;
  email: string;
  phone: string;
  /** ¿El teléfono de contacto también sirve para WhatsApp? */
  whatsappSame: boolean;
  whatsapp: string;
  business: string;
  domain: string;
  accept: boolean;
};

export type OfferFormErrors = Partial<Record<keyof OfferFormValues, string>>;

export type OfferFormClean = {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  whatsappSame: boolean;
  business: string;
  domain: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** "https://www.MiNegocio.cl/inicio" → "minegocio.cl". Devuelve null si no es un dominio razonable. */
export function normalizeOfferDomain(raw: string): string | null {
  const value = raw
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#\s]/)[0];
  if (!value) return "";
  return /^(?=.{3,80}$)[a-z0-9ñ](?:[a-z0-9ñ-]*[a-z0-9ñ])?(?:\.[a-z0-9ñ](?:[a-z0-9ñ-]*[a-z0-9ñ])?)*$/.test(
    value,
  )
    ? value
    : null;
}

/**
 * Valida el formulario. `requireAccept` sólo se exige al pagar: pedir información
 * por WhatsApp no obliga a aceptar condiciones de compra.
 */
export function validateOfferForm(
  values: OfferFormValues,
  options: { requireAccept: boolean },
): { ok: true; clean: OfferFormClean } | { ok: false; errors: OfferFormErrors } {
  const errors: OfferFormErrors = {};
  const name = values.name.trim().replace(/\s+/g, " ");
  const email = values.email.trim().toLowerCase();
  const phone = normalizeOfferPhone(values.phone);
  const business = values.business.trim().replace(/\s+/g, " ");
  const domain = normalizeOfferDomain(values.domain);

  if (name.length < 2) errors.name = "Ingresa tu nombre.";
  else if (name.length > 120) errors.name = "El nombre es demasiado largo.";

  if (!EMAIL_RE.test(email) || email.length > 160) errors.email = "Ingresa un correo válido.";

  if (!phone) errors.phone = "Ingresa un teléfono válido, por ejemplo 9 1234 5678.";

  let whatsapp = "";
  if (values.whatsappSame) {
    if (phone && phone.startsWith("+56") && !isChileanMobile(phone)) {
      errors.whatsappSame =
        "Ese número no parece un celular. Elige «No» e indícanos tu número de WhatsApp.";
    } else if (phone) whatsapp = phone;
  } else {
    const normalized = normalizeOfferPhone(values.whatsapp);
    if (!normalized) errors.whatsapp = "Ingresa tu número de WhatsApp, por ejemplo 9 1234 5678.";
    else whatsapp = normalized;
  }

  if (business.length > 100) errors.business = "Máximo 100 caracteres.";
  if (domain === null)
    errors.domain = "Escribe sólo el nombre, por ejemplo minegocio.cl.";

  if (options.requireAccept && !values.accept)
    errors.accept = "Debes aceptar las condiciones de la oferta para pagar.";

  if (Object.keys(errors).length > 0 || !phone) return { ok: false, errors };
  return {
    ok: true,
    clean: {
      name,
      email,
      phone,
      whatsapp,
      whatsappSame: values.whatsappSame,
      business,
      domain: domain ?? "",
    },
  };
}
