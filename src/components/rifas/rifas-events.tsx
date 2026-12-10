"use client";

import { useEffect } from "react";
import { trackAnalyticsEvent } from "@/lib/analytics/google-ads";

export const RIFAS_SELECT_PLAN_EVENT = "rifas:select-plan";

type Props = {
  /** Evento de vista que corresponde a esta página. */
  view: "view_raffle_service" | "view_pricing" | "view_demo";
  /** Si existe, view_pricing se emite al llegar a la sección con ese id. */
  pricingAnchorId?: string;
};

const PLAN_ID = /^[a-z0-9_-]{1,80}$/;

/**
 * Eventos comerciales de la línea de rifas y sorteos:
 * view_raffle_service, view_pricing, select_plan, view_demo, click_whatsapp.
 *
 * Solo se envían dimensiones controladas (ruta pública, id de plan). Nunca
 * nombres, correos, teléfonos ni texto libre: la lista blanca vive en
 * lib/analytics/event-privacy.ts. Cada evento de vista se emite una sola vez
 * por carga de página.
 */
export function RifasEvents({ view, pricingAnchorId }: Props) {
  useEffect(() => {
    trackAnalyticsEvent(view, { page_path: window.location.pathname });

    let observer: IntersectionObserver | undefined;
    if (pricingAnchorId && view !== "view_pricing") {
      const target = document.getElementById(pricingAnchorId);
      if (target && "IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              trackAnalyticsEvent("view_pricing", { page_path: window.location.pathname });
              observer?.disconnect();
            }
          },
          { threshold: 0.25 },
        );
        observer.observe(target);
      }
    }

    function onClick(event: MouseEvent) {
      const origin = event.target instanceof Element ? event.target : null;
      const planLink = origin?.closest<HTMLElement>("[data-plan-id]");
      const planId = planLink?.dataset.planId;
      if (planId && PLAN_ID.test(planId)) {
        trackAnalyticsEvent("select_plan", {
          page_path: window.location.pathname,
          plan_id: planId,
        });
        window.dispatchEvent(new CustomEvent(RIFAS_SELECT_PLAN_EVENT, { detail: planId }));
      }
      const tracked = origin?.closest<HTMLElement>("[data-analytics-event]");
      if (tracked?.dataset.analyticsEvent === "click_whatsapp") {
        trackAnalyticsEvent("click_whatsapp", { page_path: window.location.pathname });
      }
    }

    document.addEventListener("click", onClick);
    return () => {
      observer?.disconnect();
      document.removeEventListener("click", onClick);
    };
  }, [view, pricingAnchorId]);

  return null;
}
