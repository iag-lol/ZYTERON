import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsConfig } from "@/config/analytics";
import {
  trackAnalyticsEvent,
  trackQuoteRequestSubmit,
  trackQuoteRequestConversion,
} from "./google-ads";
import { buildCtaClickEvent } from "./cta-click";

test("GA4 se inicia una sola vez antes de la vista y las conversiones requieren un comprobante", () => {
  const location = {
    hostname: "localhost",
    origin: "https://www.zyteron.cl",
    pathname: "/cotizador",
    search: "?email=prueba@example.com",
  };
  const dataLayer: IArguments[] = [];
  const win = { location, dataLayer };
  Reflect.set(globalThis, "window", win);
  Reflect.set(globalThis, "document", {
    referrer: "https://www.zyteron.cl/planes?phone=912345678",
  });
  try {
    trackAnalyticsEvent("page_view");
    assert.equal(dataLayer.length, 0);
    location.hostname = "www.zyteron.cl";
    location.pathname = "/administracion";
    trackAnalyticsEvent("page_view");
    assert.equal(dataLayer.length, 0);
    location.pathname = "/cotizador";
    trackAnalyticsEvent("page_view", { email: "prueba@example.com" });
    trackQuoteRequestSubmit({});
    trackQuoteRequestConversion({});
    const params = { lead_id: crypto.randomUUID() };
    for (let i = 0; i < 2; i++) {
      trackQuoteRequestSubmit(params);
      trackQuoteRequestConversion(params);
    }
    const events = dataLayer.map((entry) => Array.from(entry));
    const ga = events.filter(
      (e) => e[0] === "config" && e[1] === analyticsConfig.googleAnalyticsId,
    );
    assert.equal(ga.length, 1);
    assert.deepEqual(ga[0][2], { send_page_view: false });
    assert.ok(events.indexOf(ga[0]) < events.findIndex((e) => e[1] === "page_view"));
    for (const name of ["generate_lead", "conversion", "page_view"])
      assert.equal(events.filter((e) => e[1] === name).length, 1);
    assert.doesNotMatch(JSON.stringify(events), /prueba@example|912345678/);
    assert.equal(
      buildCtaClickEvent("/calculadora-precio-pagina-web?plan=pyme", location.origin + "/planes")
        ?.eventName,
      "calculator_cta_click",
    );
  } finally {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "window");
  }
});
