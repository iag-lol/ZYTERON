import assert from "node:assert/strict";
import { test } from "node:test";
import { PLAN_PRICE_AMOUNTS, ADDON_PRICE_AMOUNTS, fleetQuote } from "../../config/pricing";
import {
  IVA_RATE,
  MAX_EXECUTIVE_DISCOUNT_PCT,
  QUOTE_CATALOG,
  estimateCommission,
  findCatalogItem,
  priceSelection,
} from "./quote-catalog";

test("el catálogo no repite claves y todo precio sale de pricing.ts", () => {
  const keys = QUOTE_CATALOG.map((item) => item.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(findCatalogItem("plan:pyme")?.amount, PLAN_PRICE_AMOUNTS.pyme);
  assert.equal(findCatalogItem("addon:blog")?.amount, ADDON_PRICE_AMOUNTS.blog);
  assert.ok(QUOTE_CATALOG.every((item) => item.fleet || item.amount > 0));
});

test("cubre planes, adicionales, IA, mantención y flotas", () => {
  const groups = new Set(QUOTE_CATALOG.map((item) => item.group));
  for (const group of [
    "Páginas y tiendas",
    "Sistemas web",
    "Plataformas corporativas",
    "Adicionales",
    "Inteligencia artificial",
    "Mantención mensual",
    "Flotas y GPS",
  ]) {
    assert.ok(groups.has(group as never), `falta el grupo ${group}`);
  }
});

test("calcula neto, IVA y total con el precio oficial del plan", () => {
  const result = priceSelection([{ key: "plan:pyme", qty: 1 }]);
  assert.deepEqual(result.errors, []);
  assert.equal(result.subtotal, PLAN_PRICE_AMOUNTS.pyme);
  assert.equal(result.net, PLAN_PRICE_AMOUNTS.pyme);
  assert.equal(result.iva, Math.round(PLAN_PRICE_AMOUNTS.pyme * IVA_RATE));
  assert.equal(result.total, result.net + result.iva);
});

test("los servicios mensuales no entran al total inicial", () => {
  const result = priceSelection([
    { key: "plan:emprendedor", qty: 1 },
    { key: "mant:mantencion-web-basica", qty: 1 },
  ]);
  assert.deepEqual(result.errors, []);
  assert.equal(result.net, PLAN_PRICE_AMOUNTS.emprendedor);
  assert.equal(result.monthlyNet, 49990);
  assert.equal(result.monthlyTotal, 49990 + Math.round(49990 * IVA_RATE));
});

test("aplica el descuento solicitado y lo limita al máximo permitido", () => {
  const ok = priceSelection([{ key: "plan:pyme", qty: 1 }], 5);
  assert.equal(ok.discountAmount, Math.round((PLAN_PRICE_AMOUNTS.pyme * 5) / 100));
  assert.equal(ok.net, PLAN_PRICE_AMOUNTS.pyme - ok.discountAmount);

  const excessive = priceSelection([{ key: "plan:pyme", qty: 1 }], 40);
  assert.equal(excessive.discountPct, MAX_EXECUTIVE_DISCOUNT_PCT);
  assert.ok(excessive.errors.some((message) => message.includes("descuento")));
});

test("rechaza ítems inexistentes, cantidades inválidas, duplicados y carritos vacíos", () => {
  assert.ok(priceSelection([{ key: "plan:no-existe", qty: 1 }]).errors.length > 0);
  assert.ok(priceSelection([{ key: "plan:pyme", qty: 0 }]).errors.length > 0);
  assert.ok(
    priceSelection([
      { key: "plan:pyme", qty: 1 },
      { key: "plan:pyme", qty: 2 },
    ]).errors.length > 0,
  );
  assert.ok(priceSelection([]).errors.length > 0);
});

test("una cotización solo con mensualidades no se puede emitir", () => {
  const result = priceSelection([{ key: "mant:mantencion-web-basica", qty: 1 }]);
  assert.ok(result.errors.length > 0);
});

test("la flota se expande por vehículo con el tramo correcto", () => {
  const result = priceSelection([{ key: "flota:plataforma", qty: 12 }]);
  const fleet = fleetQuote(12);
  assert.deepEqual(result.errors, []);
  assert.equal(result.subtotal, fleet.initialInvestment);
  assert.equal(result.monthlyNet, fleet.monthlyTotal);
  assert.equal(result.requiresDiscovery, true);
});

test("la comisión estimada usa el porcentaje sobre el neto", () => {
  assert.equal(estimateCommission(1_000_000, 15), 150_000);
  assert.equal(estimateCommission(299_990, 15), 44_999);
  assert.equal(estimateCommission(-5, 15), 0);
  assert.equal(estimateCommission(1000, 500), 1000);
});
