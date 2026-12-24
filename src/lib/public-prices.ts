import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";

/**
 * Limpieza de precios en textos públicos.
 *
 * Con el interruptor apagado, las frases que mencionan un monto se quitan del
 * texto en lugar de borrar sólo el número, para no dejar oraciones rotas
 * ("Web Básica: . Plan Pyme: ."). El contenido original no se modifica: la
 * limpieza ocurre al exportarlo, así que al encender el interruptor todo vuelve.
 */

/** "$99.990", "$1.990.000", "99.990 CLP", "349.990 + IVA", "UF 5". */
const PRICE_PATTERN =
  /\$\s?\d{1,3}(?:[.,]\d{3})+|\$\s?\d{4,}|\b\d{1,3}(?:\.\d{3})+\s*(?:CLP|pesos|\+\s*IVA)|\bUF\s?\d/i;

export const QUOTE_FALLBACK_TEXT =
  "El valor depende del alcance de cada proyecto. Solicita una cotización sin costo y te enviaremos una propuesta con alcance, plazos y condiciones.";

export function containsPrice(text: string): boolean {
  return PRICE_PATTERN.test(text);
}

function splitSentences(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+(?=[A-ZÁÉÍÓÚÑ¿¡"“(])/);
}

/**
 * Quita las frases con montos. Si no queda nada, devuelve `fallback`
 * (por defecto, una invitación a cotizar).
 */
export function stripPriceSentences(text: string, fallback: string = QUOTE_FALLBACK_TEXT): string {
  if (!containsPrice(text)) return text;
  const kept = splitSentences(text).filter((sentence) => !containsPrice(sentence));
  const joined = kept.join(" ").trim();
  return joined || fallback;
}

/**
 * Recorre un contenido (textos, listas, objetos) y limpia los precios de sus
 * textos. En listas de textos, un ítem que era sólo un precio se elimina en vez
 * de reemplazarse. Con el interruptor encendido devuelve el contenido tal cual.
 */
export function publicContent<T>(value: T, visible: boolean = PUBLIC_PRICES_VISIBLE): T {
  if (visible) return value;
  return clean(value, false) as T;
}

function clean(value: unknown, inList: boolean): unknown {
  if (typeof value === "string") {
    if (!containsPrice(value)) return value;
    return stripPriceSentences(value, inList ? "" : QUOTE_FALLBACK_TEXT);
  }
  if (Array.isArray(value))
    return value
      .map((item) => clean(item, true))
      .filter((item) => !(typeof item === "string" && item === ""));
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        clean(item, false),
      ]),
    );
  }
  return value;
}
