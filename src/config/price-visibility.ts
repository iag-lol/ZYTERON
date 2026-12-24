/**
 * INTERRUPTOR DE PRECIOS PÚBLICOS
 * -------------------------------
 * Mientras valga `false`, el sitio no muestra ningún precio (planes, calculadora,
 * cotizador con montos, textos SEO, datos estructurados, asistente de IA…) y todo
 * se enfoca en "Solicitar cotización". Nada se borró: los precios siguen en
 * `config/pricing.ts` y en cada página, sólo se ocultan.
 *
 * La única excepción es la oferta de diciembre ($49.990), que vive aparte en
 * `config/december-offer.ts` y no depende de este interruptor.
 *
 * Para volver a mostrar los precios, cualquiera de las dos opciones:
 *   1. Cambiar la variable de entorno NEXT_PUBLIC_SHOW_PRICES a "true" y volver a desplegar.
 *   2. Cambiar `false` por `true` en la constante de abajo.
 */
const ENV_OVERRIDE = process.env.NEXT_PUBLIC_SHOW_PRICES;

export const PUBLIC_PRICES_VISIBLE: boolean = ENV_OVERRIDE ? ENV_OVERRIDE === "true" : false;

/**
 * Páginas dedicadas a precios. Con los precios ocultos, next.config.ts las
 * redirige (307, temporal) a la solicitud de cotización; al volver a mostrarlos
 * la redirección desaparece sola y las páginas siguen intactas.
 */
export const PRICE_PAGE_SOURCES = [
  "/planes",
  "/planes/:path*",
  "/calculadora-precio-pagina-web",
  "/cotizador/manual",
  "/cotizador/manual/:path*",
  "/desarrollo-web-rifas-sorteos/precios",
] as const;

/** Rutas cuyo destino ya no debe usarse como destino final mientras estén ocultas. */
export const PRICE_PAGE_DESTINATIONS: ReadonlySet<string> = new Set([
  "/planes",
  "/calculadora-precio-pagina-web",
  "/cotizador/manual",
]);

/** ¿Es una de las redirecciones temporales que oculta las páginas de precios? */
export function isPriceHidingRedirect(rule: { source: string; permanent?: boolean }): boolean {
  return (
    rule.permanent === false && (PRICE_PAGE_SOURCES as readonly string[]).includes(rule.source)
  );
}

/** A dónde van quienes buscaban precios, planes o calculadora: a pedir cotización. */
export const QUOTE_REQUEST_PATH = "/cotizador";
