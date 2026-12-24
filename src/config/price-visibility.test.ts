import assert from "node:assert/strict";
import { describe, it } from "node:test";

import nextConfig from "../../next.config";
import {
  PRICE_PAGE_SOURCES,
  PUBLIC_PRICES_VISIBLE,
  QUOTE_REQUEST_PATH,
  isPriceHidingRedirect,
} from "./price-visibility";

type Rule = { source: string; destination: string; permanent?: boolean };

describe("interruptor de precios públicos", () => {
  it("las páginas de precios redirigen (307) a la solicitud de cotización mientras están ocultas", async () => {
    const rules = (await nextConfig.redirects!()) as Rule[];
    for (const source of PRICE_PAGE_SOURCES) {
      const rule = rules.find((item) => item.source === source);
      if (PUBLIC_PRICES_VISIBLE) {
        assert.equal(rule, undefined, `${source} no debe redirigir con precios visibles`);
        continue;
      }
      assert.ok(rule, `${source} debe redirigir con precios ocultos`);
      assert.equal(rule.destination, QUOTE_REQUEST_PATH);
      assert.equal(
        rule.permanent,
        false,
        "temporal: al volver a mostrar precios no queda en caché",
      );
      assert.ok(isPriceHidingRedirect(rule));
    }
  });

  it("ninguna redirección termina en una página de precios mientras están ocultas", async () => {
    if (PUBLIC_PRICES_VISIBLE) return;
    const rules = (await nextConfig.redirects!()) as Rule[];
    for (const rule of rules) {
      assert.ok(
        !["/planes", "/calculadora-precio-pagina-web", "/cotizador/manual"].includes(
          rule.destination,
        ),
        `${rule.source} -> ${rule.destination} cae en una página de precios oculta`,
      );
    }
  });
});
