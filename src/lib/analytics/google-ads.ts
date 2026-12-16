import { isExcludedWebVisitPath, sanitizeWebVisitReferrer } from "@/lib/analytics/visit-privacy";
import { safeEventParams } from "@/lib/analytics/event-privacy";

import { publicPath, solutionFamilyFor } from "@/lib/commercial/request-context";
import { analyticsConfig } from "@/config/analytics";

type GoogleAdsEventParams = Record<string, string | number | boolean | null | undefined>;

let initialized = false;

// Encolar config antes del primer evento, incluso si el script externo sigue cargando.
export function initializePublicAnalytics() {
  if (
    typeof window === "undefined" ||
    !/^(www\.)?zyteron\.cl$/.test(window.location.hostname) ||
    isExcludedWebVisitPath(window.location.pathname)
  )
    return false;
  if (initialized) return true;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // gtag consume IArguments para distinguir sus órdenes de los arrays de datos.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
  }
  window.gtag("js", new Date());
  window.gtag("set", {
    page_location: window.location.origin + window.location.pathname,
    page_referrer: sanitizeWebVisitReferrer(document.referrer),
  });
  window.gtag("config", analyticsConfig.googleAdsTagId);
  if (/^G-[A-Z0-9]+$/.test(analyticsConfig.googleAnalyticsId)) {
    window.gtag("config", analyticsConfig.googleAnalyticsId, { send_page_view: false });
  }
  initialized = true;
  return true;
}

export function trackAnalyticsEvent(eventName: string, eventParams?: GoogleAdsEventParams) {
  try {
    if (!initializePublicAnalytics()) return;
    window.gtag("set", { page_location: window.location.origin + window.location.pathname });
    const destination =
      /^G-[A-Z0-9]+$/.test(analyticsConfig.googleAnalyticsId) && eventName !== "conversion"
        ? { send_to: analyticsConfig.googleAnalyticsId }
        : {};
    let entryPath = publicPath(window.location.pathname);
    try {
      const stored = sessionStorage.getItem("zyteron:entry-path");
      const saved = stored ? publicPath(stored) : "";
      if (saved) entryPath = saved;
      else sessionStorage.setItem("zyteron:entry-path", entryPath);
    } catch {
      /* La atribución no impide el envío del formulario. */
    }
    window.gtag("event", eventName, {
      ...safeEventParams({
        entry_path: entryPath,
        solution_family: solutionFamilyFor(window.location.pathname),
        ...eventParams,
      }),
      ...destination,
    });
  } catch {
    // La medicion nunca debe interrumpir el flujo principal del formulario.
  }
}

export function trackGoogleAdsEvent(eventName: string, eventParams?: GoogleAdsEventParams) {
  trackAnalyticsEvent(eventName, eventParams);
}

const emittedReceipts = new Set<string>();
function oncePerReceipt(event: string, params?: GoogleAdsEventParams) {
  const id = params?.lead_id;
  if (
    typeof id !== "string" ||
    !/^[a-f0-9-]{36}$/.test(id) ||
    typeof window === "undefined" ||
    typeof window.gtag !== "function"
  )
    return false;
  const key = `zyteron:receipt:${event}:${id}`;
  if (emittedReceipts.has(key)) return false;
  try {
    if (sessionStorage.getItem(key)) return false;
  } catch {
    /* Acceso opcional. */
  }
  emittedReceipts.add(key);
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    /* Deduplicación en memoria disponible. */
  }
  return true;
}

export function trackGenerateLead(params?: GoogleAdsEventParams) {
  if (oncePerReceipt("generate_lead", params)) trackAnalyticsEvent("generate_lead", params);
}

export function trackContactFormSubmit(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("contact_form_submit", params);
  trackGenerateLead({
    form_type: "contact",
    ...params,
  });
}

export function trackQuoteRequestSubmit(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("quote_request_submit", params);
  trackGenerateLead({
    form_type: "quote_request",
    ...params,
  });
}

export function trackBeginCheckout(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("begin_checkout", params);
}

export function trackQuoteRequestConversion(params?: GoogleAdsEventParams) {
  if (!oncePerReceipt("conversion", params)) return;
  trackAnalyticsEvent("conversion", {
    send_to: analyticsConfig.googleAdsQuoteRequestSendTo,
    transaction_id: params?.lead_id,
    ...params,
  });
}

/**
 * Embudo del cotizador. `quote_step` se emite en cada avance para poder medir
 * en qué paso se cae el usuario, no solo si terminó.
 */
export function trackQuoteStart(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("quote_start", params);
}

export function trackQuoteStep(step: number, params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("quote_step", { step, ...params });
}

export function trackQuoteComplete(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("quote_complete", params);
}

/** Clic en cualquier CTA que lleva al cotizador, desde cualquier página. */
export function trackCtaQuoteClick(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("cta_quote_click", params);
}

/** Chat IA: apertura, calificación del lead y traspaso a un humano. */
export function trackChatOpen(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("chat_open", params);
}

export function trackChatQualified(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("chat_qualified", params);
}

export function trackChatHandoff(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("chat_handoff", params);
}

/** Planes: vista de la vitrina y selección de un plan concreto. */
export function trackPlanView(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("plan_view", params);
}

export function trackPlanSelect(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("plan_select", params);
}

/** Vista de un caso de éxito, usado como señal de prueba social. */
export function trackCaseView(params?: GoogleAdsEventParams) {
  trackAnalyticsEvent("case_view", params);
}
