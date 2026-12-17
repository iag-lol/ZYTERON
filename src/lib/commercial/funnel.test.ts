import assert from "node:assert/strict";
import { test } from "node:test";
import { commercialEvents, parseCommercialFunnel, recordCommercialEvent } from "./funnel";
import { parseContactLeadDetails, serializeContactLeadDetails } from "../admin/contact-lead";
import { parseQuoteMessage, serializeQuoteMessage, buildQuoteMeta } from "../admin/quote";

const qualified = {
  event: "qualify_lead" as const,
  serviceFit: true,
  needConfirmed: true,
  viable: true,
  nextStepAgreed: true,
  saleConfirmed: false,
};
test("la calificación exige los cuatro criterios y conserva su primera fecha", () => {
  assert.throws(() => recordCommercialEvent({}, { ...qualified, viable: false }));
  const saved = recordCommercialEvent({}, qualified, "2026-11-08T10:00:00Z");
  assert.deepEqual(recordCommercialEvent(saved, qualified), saved);
  assert.throws(() =>
    recordCommercialEvent(
      {},
      { ...qualified, event: "close_convert_lead", saleConfirmed: true, agreedValue: 500000 },
    ),
  );
});
test("una venta requiere aceptación e importe real y no se duplica por reintento", () => {
  const current = recordCommercialEvent({}, qualified);
  const sale = {
    ...qualified,
    event: "close_convert_lead" as const,
    saleConfirmed: true,
    agreedValue: 500000,
  };
  assert.throws(() => recordCommercialEvent(current, { ...sale, agreedValue: 0 }));
  assert.throws(() => recordCommercialEvent(current, { ...sale, saleConfirmed: false }));
  const result = recordCommercialEvent(current, sale);
  assert.deepEqual(recordCommercialEvent(result, { ...sale, agreedValue: 1000000 }), result);
  const events = commercialEvents("a1000000-0000-4000-a000-000000000001", "sistema-web", result);
  assert.equal(events.length, 2);
  assert.equal(events[1].value, 500000);
  assert.equal(events[1].service_line, "sistemas_automatizacion");
  assert.equal(new Set(events.map((e) => e.event_id)).size, 2);
  assert.ok(!JSON.stringify(events).includes("@"));
});
test("los metadatos de calificación sobreviven a la lectura y serialización existentes", () => {
  const funnel = recordCommercialEvent({}, qualified);
  const contact = parseContactLeadDetails(
    serializeContactLeadDetails({ brief: "Necesidad", commercialFunnel: funnel }),
  );
  assert.deepEqual(contact.commercialFunnel, funnel);
  const quote = parseQuoteMessage(
    serializeQuoteMessage({ ...buildQuoteMeta({}), commercialFunnel: funnel }),
  );
  assert.deepEqual(quote.commercialFunnel, funnel);
  assert.deepEqual(
    parseCommercialFunnel({
      qualifiedAt: "invalid",
      agreedValue: Infinity,
      email: "no@example.com",
    }),
    {},
  );
});
