import { test, mock } from "node:test";
import assert from "node:assert/strict";
const { parseQuoteMessage, buildQuoteMeta, serializeQuoteMessage } =
  await import("../src/lib/admin/quote.ts").then((m) => m.default || m);
const { parseContactLeadDetails, serializeContactLeadDetails } =
  await import("../src/lib/admin/contact-lead.ts").then((m) => m.default || m);
const url = (file) => new URL(`../src/${file}`, import.meta.url).href;
let authorized = false;
let writes = 0;
const quote = {
  id: "local-quote",
  meta: { ...buildQuoteMeta({}), kind: "WEB_QUOTE_REQUEST", projectType: "sistema-web" },
};
const lead = {
  id: "local-contact",
  source: "CONTACTO_WEB",
  details: { brief: "Necesidad confirmada", projectType: "Tienda online" },
};
mock.module(url("lib/auth/portal-admin-api.ts"), {
  namedExports: {
    requirePortalAdminApiSession: async () =>
      authorized
        ? { session: { user: { id: "local-admin" } } }
        : { error: Response.json({ error: "No autenticado" }, { status: 401 }) },
  },
});
mock.module(url("lib/admin/repository.ts"), {
  namedExports: {
    getQuoteById: async () => quote,
    updateRowsWithFallback: async (table, patch) => {
      writes++;
      if (table === "Quote") quote.meta = parseQuoteMessage(patch.message);
      else lead.details = parseContactLeadDetails(patch.message);
    },
  },
});
mock.module(url("lib/admin/contact-workflow.ts"), {
  namedExports: { getLeadForWorkflow: async () => lead },
});
const { POST: contact } =
  await import("../src/app/admin/(protected)/contactos/[id]/calificacion/route.ts");
const { POST: quotation } =
  await import("../src/app/admin/(protected)/cotizaciones/[id]/calificacion/route.ts");
function request(data) {
  const body = new FormData();
  for (const [k, v] of Object.entries(data)) body.set(k, v);
  return new Request("http://localhost/admin/test", { method: "POST", body });
}
const context = { params: Promise.resolve({ id: "local" }) };
const qualified = {
  event: "qualify_lead",
  serviceFit: "on",
  needConfirmed: "on",
  viable: "on",
  nextStepAgreed: "on",
};
test("los dos endpoints exigen sesión antes de consultar o escribir", async () => {
  assert.equal((await contact(request(qualified), context)).status, 401);
  assert.equal((await quotation(request(qualified), context)).status, 401);
  assert.equal(writes, 0);
});
test("criterios incompletos no califican; calificación y venta persisten sin duplicarse", async () => {
  authorized = true;
  for (const [handler, row] of [
    [contact, lead],
    [quotation, quote],
  ]) {
    const bad = await handler(request({ event: "qualify_lead" }), context);
    assert.match(bad.headers.get("location"), /funnel_error/);
    await handler(request(qualified), context);
    const details = () => row.meta || row.details;
    const first = details().commercialFunnel.qualifiedAt;
    await handler(request(qualified), context);
    assert.equal(details().commercialFunnel.qualifiedAt, first);
    await handler(
      request({ event: "close_convert_lead", saleConfirmed: "on", agreedValue: "350000" }),
      context,
    );
    const sale = details().commercialFunnel;
    await handler(
      request({ event: "close_convert_lead", saleConfirmed: "on", agreedValue: "750000" }),
      context,
    );
    assert.deepEqual(details().commercialFunnel, sale);
    assert.equal(sale.agreedValue, 350000);
    assert.ok(sale.convertedAt);
  }
  assert.equal(
    parseContactLeadDetails(serializeContactLeadDetails(lead.details)).brief,
    "Necesidad confirmada",
  );
  assert.equal(parseQuoteMessage(serializeQuoteMessage(quote.meta)).kind, "WEB_QUOTE_REQUEST");
});
