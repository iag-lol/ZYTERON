import { CLOSED_PLANS } from "@/lib/manual-quote/catalog";
import { planRequestHref } from "./calculator";
import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteRequestSchema } from "@/lib/quote-requests";
import { ADDON_PRICE_AMOUNTS } from "@/config/pricing";
import { prepareQuote } from "./calculator-intake";
import {
  PROJECT_TYPES,
  FEATURE_GROUPS,
  MAINTENANCE_OPTIONS,
  calculatorEstimate,
  decodeSelection,
  initialSelection,
} from "./calculator";

const contact = {
  clientSubmissionId: crypto.randomUUID(),
  contactName: "Cliente local",
  contactEmail: "demo@example.com",
  contactWhatsapp: "+56912345678",
};
test("Los ocho proyectos vuelven al mismo resumen y pasan la validación comercial", () => {
  assert.equal(PROJECT_TYPES.length, 8);
  for (const project of PROJECT_TYPES) {
    const s = initialSelection(undefined, project.id);
    const result = calculatorEstimate(s);
    assert.equal(result.oneTimeTotal, project.base);
    assert.equal(result.monthlyTotal, 0);
    for (const path of [result.editHref, result.quoteHref]) {
      const params = new URL(path, "https://example.com").searchParams;
      assert.deepEqual(decodeSelection(params.get("config")), s);
      assert.equal(params.get("plan"), project.id);
    }
    const body = prepareQuote({ ...contact, calculator: result.config });
    assert.ok(quoteRequestSchema.safeParse(body?.input).success);
    assert.ok(new URL(result.whatsapp).searchParams.get("text")?.includes(project.label));
  }
});
test("Opciones incluidas no se cobran dos veces y las mensualidades se separan", () => {
  const optional = MAINTENANCE_OPTIONS[1];
  const extras = FEATURE_GROUPS.flatMap((g) => g.features).filter((f) =>
    f.includedIn?.includes("ecommerce"),
  );
  assert.ok(extras.length > 0);
  const result = calculatorEstimate({
    ...initialSelection(undefined, "ecommerce"),
    extraPages: 1,
    selected: extras.map((f) => f.id),
    maintenance: optional.id,
  });
  assert.equal(result.oneTimeTotal, result.project.base + ADDON_PRICE_AMOUNTS.extraPage);
  assert.equal(result.monthlyTotal, optional.amount);
  assert.equal(result.yearOne, result.oneTimeTotal + optional.amount * 12);
  assert.equal(decodeSelection(result.config)?.maintenance, optional.id);
  assert.equal(result.activeFeatures.length, 0);
});
test("Alcance corporativo exige evaluación y la configuración completa cabe en el formulario", () => {
  const result = calculatorEstimate({
    ...initialSelection(undefined, "avanzado"),
    extraPages: 15,
    extraSections: 15,
    selected: FEATURE_GROUPS.flatMap((g) => g.features.map((f) => f.id)),
    maintenance: MAINTENANCE_OPTIONS[1].id,
  });
  assert.equal(result.needsDiscovery, true);
  assert.doesNotMatch(result.price, /\d/);
  const body = prepareQuote({ ...contact, calculator: result.config });
  assert.equal(body?.estimate?.grandTotal, 0);
  assert.ok(quoteRequestSchema.safeParse(body?.input).success);
});
test("Rechaza importes, planes inexistentes, adicionales repetidos y contadores inválidos", () => {
  const f = FEATURE_GROUPS[0].features[0].id;
  for (const invalid of [
    "v1~pyme~16~0~none~",
    "v1~pyme~0~-1~none~",
    "v1~empresa~0~0~none~" + f + "," + f,
    "v1~x~0~0~none~",
    "v1~pyme~0~0~none~$1",
    null,
    "",
    {},
    42,
  ]) {
    assert.equal(prepareQuote({ ...contact, calculator: invalid }), null);
  }
  assert.deepEqual(prepareQuote(contact)?.input, contact);
});

test("Las fichas usan el mismo importe y excluyen todos los módulos incluidos del catálogo comercial", () => {
  for (const plan of CLOSED_PLANS) {
    const result = calculatorEstimate({
      ...initialSelection(undefined, plan.id),
      selected: plan.includedAddons,
    });
    assert.equal(result.oneTimeTotal, plan.amount, plan.id);
    assert.equal(result.activeFeatures.length, 0);
    assert.equal(planRequestHref(plan.id), result.quoteHref);
  }
  assert.equal(planRequestHref("enterprise"), null);
});
