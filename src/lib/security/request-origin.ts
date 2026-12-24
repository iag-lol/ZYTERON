const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
type Environment = Record<string, string | undefined>;

/**
 * Flow llama estas rutas desde sus propios servidores o redirige al navegador
 * desde un dominio externo. La autenticidad de esos eventos se comprueba
 * consultando el token directamente contra Flow, no mediante Origin.
 */
const FLOW_EXTERNAL_ROUTES = new Set([
  "/api/checkout/flow/confirmation",
  "/api/checkout/flow/return",
  "/api/portal/payments/quotes/flow/confirmation",
  "/api/portal/payments/quotes/flow/return",
  "/api/portal/payments/receivables/flow/confirmation",
  "/api/portal/payments/receivables/flow/return",
  "/api/portal/payments/invoices/flow/confirmation",
  "/api/portal/payments/invoices/flow/return",
  "/api/portal/payments/quotes/subscription/confirmation",
  "/api/portal/payments/quotes/subscription/return",
]);

function normalizeOrigin(value: string | null | undefined) {
  const candidate = String(value || "").trim();
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function isFlowExternalRoute(pathname: string) {
  return FLOW_EXTERNAL_ROUTES.has(pathname.replace(/\/+$/, "") || "/");
}

export function isUnsafeHttpMethod(method: string) {
  return !SAFE_METHODS.has(String(method || "GET").toUpperCase());
}

export function configuredRequestOrigins(env: Environment = process.env) {
  const candidates = [
    env.NEXTAUTH_URL,
    env.NEXT_PUBLIC_SITE_URL,
    env.PUBLIC_SITE_URL,
    env.RENDER_EXTERNAL_URL,
    env.FLOW_PUBLIC_BASE_URL,
  ];

  return candidates.map(normalizeOrigin).filter((origin): origin is string => Boolean(origin));
}

/**
 * ¿El Origin del navegador es el mismo host al que se hizo la petición?
 *
 * `new URL(req.url).origin` no sirve para esto detrás de un proxy (Render) ni al
 * abrir el sitio por 127.0.0.1 o la IP de la red local: allí Next reporta otro
 * host que el que escribió la persona. El navegador sí envía el Origin real y el
 * proxy conserva el Host original, así que se comparan ambos. Un sitio ajeno no
 * puede hacer coincidir su Origin con el Host de Zyteron.
 */
export function originMatchesRequestHost(input: {
  origin?: string | null;
  host?: string | null;
  forwardedHost?: string | null;
}) {
  const origin = normalizeOrigin(input.origin);
  if (!origin) return false;
  const originHost = new URL(origin).host;
  // x-forwarded-host puede traer varios valores separados por coma: vale el primero.
  const hosts = [input.forwardedHost?.split(",")[0], input.host]
    .map((value) => String(value || "").trim().toLowerCase())
    .filter(Boolean);
  return hosts.includes(originHost);
}

export function isAllowedMutationOrigin(input: {
  requestOrigin: string;
  origin?: string | null;
  referer?: string | null;
  secFetchSite?: string | null;
  allowedOrigins?: string[];
  hasBearerAuthorization?: boolean;
}) {
  // Tokens Bearer no son credenciales ambientales del navegador y, por ello,
  // no están expuestos al ataque CSRF que esta guarda mitiga.
  if (input.hasBearerAuthorization) return true;

  const allowed = new Set(
    [input.requestOrigin, ...(input.allowedOrigins || [])]
      .map(normalizeOrigin)
      .filter((origin): origin is string => Boolean(origin)),
  );

  if (String(input.origin || "").trim()) {
    const suppliedOrigin = normalizeOrigin(input.origin);
    return Boolean(suppliedOrigin && allowed.has(suppliedOrigin));
  }

  if (String(input.referer || "").trim()) {
    const refererOrigin = normalizeOrigin(input.referer);
    return Boolean(refererOrigin && allowed.has(refererOrigin));
  }

  // Algunos clientes omiten Origin/Referer. Sec-Fetch-Site conserva
  // compatibilidad con navegadores modernos sin aceptar peticiones cross-site.
  return String(input.secFetchSite || "").toLowerCase() === "same-origin";
}
