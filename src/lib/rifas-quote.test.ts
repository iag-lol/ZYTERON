import assert from "node:assert/strict";
import test from "node:test";
import { PROJECT_TYPE_LABELS, quoteRequestSchema } from "./quote-requests";
import { buildRifasQuotePayload, readUtm, type RifasQuoteInput } from "./rifas-quote";

const base: RifasQuoteInput = {
  contactName: "Persona de prueba",
  brand: "Marca de ejemplo",
  contactEmail: "prueba@example.com",
  contactWhatsapp: "+56 9 1234 5678",
  planId: "rifa-profesional",
  platformType: "Ambas: tienda y sorteo",
  campaigns: "2 a 3 campañas",
  volume: "500 a 5.000 stickers por campaña",
  integrations: ["Pasarela de pagos", "WhatsApp Business API"],
  roulette: "Sí",
  water: "Sí",
  whatsapp: "Sí",
  hasDomain: "No",
  hasLogo: "Sí",
  budgetLabel: "$1.000.000 a $2.000.000 + IVA",
  deadlineLabel: "Lo antes posible",
  notes: "Observación de prueba",
  honeypot: "",
  utm: "utm_source=google | utm_medium=organic",
  referrerHost: "www.google.com",
  origin: "pilar-rifas-sorteos",
};

test("el payload de rifas es aceptado por el esquema real de /api/cotizaciones", () => {
  const { payload } = buildRifasQuotePayload(base);
  const parsed = quoteRequestSchema.safeParse({
    ...payload,
    clientSubmissionId: "0f8fad5b-d9cb-469f-a165-70867728950e",
  });
  assert.ok(parsed.success, parsed.success ? "" : JSON.stringify(parsed.error.issues));
  assert.equal(parsed.data.projectType, "plataforma-sorteos");
  assert.equal(PROJECT_TYPE_LABELS["plataforma-sorteos"], "Plataforma de rifas, sorteos y stickers digitales");
});

test("el payload registra todos los campos comerciales pedidos", () => {
  const { payload } = buildRifasQuotePayload(base);
  const keys = payload.projectAnswers.map((answer) => answer.key);
  for (const required of [
    "plan",
    "tipo-plataforma",
    "campanas",
    "volumen",
    "integraciones",
    "ruleta",
    "al-agua",
    "whatsapp",
    "presupuesto",
    "origen",
    "utm",
  ]) {
    assert.ok(keys.includes(required), `falta la respuesta ${required}`);
  }
  assert.equal(payload.contactCompany, "Marca de ejemplo");
  assert.equal(payload.budgetRange, "700000-2000000");
  assert.equal(payload.urgency, "alto");
});

test("sin UTM ni referrer no se agregan respuestas vacías", () => {
  const { payload } = buildRifasQuotePayload({ ...base, utm: "", referrerHost: "" });
  const keys = payload.projectAnswers.map((answer) => answer.key);
  assert.ok(!keys.includes("utm") && !keys.includes("referrer"));
});

test("un plan desconocido cae en el Profesional y el honeypot se conserva para el filtro del servidor", () => {
  const { tier, payload } = buildRifasQuotePayload({ ...base, planId: "inexistente", honeypot: "bot" });
  assert.equal(tier.id, "rifa-profesional");
  assert.equal(payload.honeypot, "bot");
});

test("el payload no incluye RUT ni datos bancarios y el correo solo va en el campo de contacto", () => {
  const { payload } = buildRifasQuotePayload(base);
  const answers = JSON.stringify(payload.projectAnswers);
  assert.ok(!answers.includes(base.contactEmail));
  assert.ok(!answers.includes(base.contactWhatsapp));
});

test("readUtm conserva solo parámetros seguros y cortos", () => {
  assert.equal(
    readUtm("?utm_source=google&utm_medium=cpc&x=1&utm_campaign=<script>"),
    "utm_source=google | utm_medium=cpc",
  );
  assert.equal(readUtm(""), "");
  assert.equal(readUtm(`?utm_term=${"a".repeat(200)}`).length, "utm_term=".length + 80);
});
