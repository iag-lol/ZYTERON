import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Rutas reales; persistencia e integraciones sustituidas por adaptadores locales.
// Ninguna prueba entrega correos, WhatsApp ni datos a servicios de producción.
const directory = mkdtempSync(path.join(tmpdir(), "zyteron-reception-"));
const filename = path.join(directory, "reception.sqlite");
let db = new DatabaseSync(filename);
db.exec(
  "CREATE TABLE records (kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(kind,id)); CREATE TABLE inbox (kind TEXT, record_id TEXT, body TEXT)",
);
let persistenceFails = false;
let notificationFails = false;
let crmCalls = 0;
const moduleUrl = (file) => new URL(`../src/${file}`, import.meta.url).href;
const insertRow = async (kind, data) => {
  if (persistenceFails) throw new Error("Controlled database outage");
  try {
    db.prepare("INSERT INTO records VALUES(?,?,?)").run(kind, data.id, JSON.stringify(data));
  } catch {
    throw new Error("duplicate key value violates unique constraint (23505)");
  }
  return { id: data.id };
};
mock.module(moduleUrl("lib/admin/repository.ts"), {
  namedExports: {
    insertRow,
    updateRowsWithFallback: async (kind, patch, filter) => {
      const row = db.prepare("SELECT body FROM records WHERE kind=? AND id=?").get(kind, filter.id);
      if (row)
        db.prepare("UPDATE records SET body=? WHERE kind=? AND id=?").run(
          JSON.stringify({ ...JSON.parse(row.body), ...patch }),
          kind,
          filter.id,
        );
    },
  },
});
mock.module(moduleUrl("lib/notifications/lead-alert.ts"), {
  namedExports: {
    sendLeadAlertEmail: async (data) => {
      if (notificationFails) throw new Error("Controlled mail outage");
      db.prepare("INSERT INTO inbox VALUES(?,?,?)").run("email", data.leadId, JSON.stringify(data));
      return { sent: true, id: "local-email" };
    },
  },
});
mock.module(moduleUrl("lib/notifications/admin-whatsapp.ts"), {
  namedExports: {
    sendAdminWhatsappNotification: async (message) => {
      db.prepare("INSERT INTO inbox VALUES(?,?,?)").run("whatsapp", "local", message);
      return { sent: true, messageSids: ["local-whatsapp"] };
    },
  },
});
mock.module(moduleUrl("lib/sales-ai/web-leads.ts"), {
  namedExports: {
    registerWebLeadSafe: () => {
      crmCalls++;
    },
  },
});
mock.module(moduleUrl("lib/prisma.ts"), {
  namedExports: {
    prisma: {
      quote: { create: async ({ data }) => insertRow("Quote", data), update: async () => ({}) },
      lead: { create: async ({ data }) => insertRow("Lead", data) },
    },
  },
});
mock.method(globalThis, "fetch", async () => {
  throw new Error("External network prohibited in reception tests");
});

const { POST: contact } = await import("../src/app/api/contacto/route.ts");
const { POST: quote } = await import("../src/app/api/cotizaciones/route.ts");
let ip = 0;
const request = (endpoint, data) =>
  new Request(`http://localhost/${endpoint}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": `192.0.2.${++ip}`,
      referer: "http://localhost/contacto?tipo=sistema&plan=sistema",
    },
    body: JSON.stringify(data),
  });
const count = (kind) => db.prepare("SELECT count(*) AS n FROM records WHERE kind=?").get(kind).n;
const contactData = {
  clientSubmissionId: "a1000000-0000-4000-a000-000000000001",
  name: "Prueba local",
  email: "test@example.com",
  phone: "+56911111111",
  projectType: "Sistema interno",
  company: "Prueba",
  marketingSource: "tipo=sistema | plan=sistema",
  message: "Controlar documentos y aprobaciones.",
};
const quoteData = {
  clientSubmissionId: "a1000000-0000-4000-a000-000000000002",
  projectType: "tienda-online",
  businessName: "Prueba",
  hasWebsite: "no",
  hasLogo: "no-se",
  hasDomain: "no",
  hasContent: "no-se",
  projectAnswers: [{ key: "objetivo", label: "Objetivo", value: "Vender productos con pagos" }],
  budgetRange: "no-claro",
  deadline: "no-claro",
  urgency: "medio",
  contactName: "Prueba local",
  contactWhatsapp: "+56911111111",
  contactEmail: "test@example.com",
};

test("contacto: persistencia, aviso, CRM y dos clics generan una única recepción", async () => {
  const responses = await Promise.all([
    contact(request("api/contacto", contactData)),
    contact(request("api/contacto", contactData)),
  ]);
  const receipts = await Promise.all(responses.map((r) => r.json()));
  assert.ok(responses.every((r) => r.status === 200));
  assert.equal(receipts[0].leadId, receipts[1].leadId);
  assert.equal(count("Lead"), 1);
  assert.equal(db.prepare("SELECT count(*) AS n FROM inbox WHERE kind='email'").get().n, 1);
  assert.equal(crmCalls, 1);
  const saved = JSON.parse(db.prepare("SELECT body FROM records WHERE kind='Lead'").get().body);
  assert.match(saved.message, /sistemas_automatizacion/);
  assert.match(saved.message, /plan=sistema/);
});

test("cotización: recepción persistente, alertas y reintento después de reiniciar la conexión", async () => {
  const first = await quote(request("api/cotizaciones", quoteData));
  assert.equal(first.status, 200);
  const receipt = await first.json();
  assert.ok(receipt.quoteId && receipt.reference);
  assert.equal(count("Quote"), 1);
  assert.equal(count("Lead"), 2);
  const inboxBefore = db.prepare("SELECT count(*) AS n FROM inbox").get().n;
  globalThis.zyteronQuoteRequestIdempotency.clear();
  db.close();
  db = new DatabaseSync(filename);
  const retry = await quote(request("api/cotizaciones", quoteData));
  assert.deepEqual(await retry.json(), receipt);
  assert.equal(count("Quote"), 1);
  assert.equal(count("Lead"), 2);
  assert.equal(db.prepare("SELECT count(*) AS n FROM inbox").get().n, inboxBefore);
});

test("base de datos caída: no se anuncia éxito ni se manda aviso comercial", async () => {
  persistenceFails = true;
  const before = db.prepare("SELECT count(*) AS n FROM inbox").get().n;
  try {
    const response = await contact(
      request("api/contacto", {
        ...contactData,
        clientSubmissionId: "a1000000-0000-4000-a000-000000000003",
      }),
    );
    assert.equal(response.status, 500);
    assert.equal((await response.json()).ok, undefined);
    assert.equal(db.prepare("SELECT count(*) AS n FROM inbox").get().n, before);
  } finally {
    persistenceFails = false;
  }
});

test("error de aviso: la solicitud permanece recibida y el fallo se conserva en la ficha", async () => {
  notificationFails = true;
  try {
    const response = await quote(
      request("api/cotizaciones", {
        ...quoteData,
        clientSubmissionId: "a1000000-0000-4000-a000-000000000004",
      }),
    );
    assert.equal(response.status, 200);
    const receipt = await response.json();
    const saved = db
      .prepare("SELECT body FROM records WHERE kind='Quote' AND id=?")
      .get(receipt.quoteId);
    assert.match(saved.body, /failed/);
    assert.match(saved.body, /Controlled mail outage/);
  } finally {
    notificationFails = false;
  }
});

test("entrada inválida y honeypot no generan registros ni conversiones confirmadas", async () => {
  const before = count("Lead");
  assert.equal(
    (await contact(request("api/contacto", { ...contactData, email: "invalid" }))).status,
    400,
  );
  const filtered = await contact(
    request("api/contacto", { ...contactData, website: "bot.example" }),
  );
  assert.equal((await filtered.json()).leadId, undefined);
  assert.equal(count("Lead"), before);
});

test.after(() => {
  db.close();
  console.log(`Persistencia local de prueba: ${filename}`);
});
