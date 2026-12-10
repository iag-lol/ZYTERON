/**
 * QA de la sección «rifas, sorteos y stickers digitales».
 *
 * Uso: node scripts/qa-rifas.mjs [origen=http://127.0.0.1:3111] [salida=output/rifas-qa]
 *
 * Solo corre contra localhost. Bloquea analítica de terceros y intercepta el
 * POST a /api/cotizaciones (no escribe en ninguna base de datos real).
 * Verifica: desbordes horizontales, errores de consola, accesibilidad (axe),
 * formulario (validación, payload, plan preseleccionado), eventos de analítica
 * sin datos personales y el recorrido completo de la demostración.
 */
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const origin = process.argv[2] || "http://127.0.0.1:3111";
const output = process.argv[3] || "output/rifas-qa";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))
  throw new Error("Esta prueba solo puede ejecutarse contra localhost.");
await mkdir(output, { recursive: true });

const PAGES = [
  "/desarrollo-web-rifas-sorteos",
  "/desarrollo-web-rifas-sorteos/precios",
  "/desarrollo-web-rifas-sorteos/stickers-digitales",
  "/desarrollo-web-rifas-sorteos/ruleta-digital",
  "/desarrollo-web-rifas-sorteos/sorteo-al-agua",
  "/demo/rifas-sorteos",
];
const PII = ["qa.persona@example.com", "+56 9 8765 4321", "987654321", "Marca QA Rifas"];
const report = [];
const log = (name, ok, detail = "") => {
  report.push({ name, ok, detail });
  console.log(`${ok ? "OK " : "FALLA"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const browser = await chromium.launch({ channel: "chrome", headless: true });

/** Espera a que React hidrate el elemento: interactuar antes provoca envíos nativos del formulario. */
async function hydrated(page, selector) {
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      return Boolean(el) && Object.keys(el).some((key) => key.startsWith("__reactProps"));
    },
    selector,
    { timeout: 20000 },
  );
}

async function newPage(width, reducedMotion = "reduce") {
  const context = await browser.newContext({
    viewport: { width, height: width >= 1000 ? 1000 : 844 },
    reducedMotion,
    serviceWorkers: "block",
  });
  const posts = [];
  await context.route("**/*", (route) => {
    const req = route.request();
    const url = req.url();
    if (/googletagmanager|google-analytics|googleadservices|doubleclick/.test(url)) return route.abort();
    if (req.method() === "POST" && url.endsWith("/api/cotizaciones")) {
      posts.push(req.postDataJSON());
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          reference: "ZY-QA-0001",
          quoteId: "11111111-1111-4111-8111-111111111111",
          leadId: "22222222-2222-4222-8222-222222222222",
        }),
      });
    }
    if (req.method() !== "GET" && req.method() !== "HEAD") return route.abort();
    return route.continue();
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error" && !/Failed to load resource|ERR_FAILED|net::/.test(msg.text()))
      errors.push(`console: ${msg.text()}`);
  });
  return { context, page, errors, posts };
}

try {
  /* ---------- Desbordes, errores de consola y accesibilidad ---------- */
  for (const width of [1440, 390, 360]) {
    const { context, page, errors } = await newPage(width);
    for (const route of PAGES) {
      errors.length = 0;
      const response = await page.goto(origin + route, { waitUntil: "networkidle" });
      assert.equal(response?.status(), 200, `${route} respondió ${response?.status()}`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      log(`${width}px ${route}: sin desborde horizontal`, overflow <= 0, `exceso ${overflow}px`);
      log(`${width}px ${route}: sin errores de consola`, errors.length === 0, errors.join(" | "));
      if (width !== 360) {
        const axe = await new AxeBuilder({ page }).exclude(".site-header").analyze();
        const serious = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
        log(
          `${width}px ${route}: axe sin violaciones graves`,
          serious.length === 0,
          serious.map((v) => `${v.id}(${v.nodes.length})`).join(", "),
        );
        if (serious.length)
          for (const v of serious)
            console.log("   ", v.id, v.help, v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | "));
      }
      if (width !== 360 && route !== "/demo/rifas-sorteos") {
        const slug = route.split("/").pop();
        await page.screenshot({ path: `${output}/${width}-${slug}.png`, fullPage: true });
      }
    }
    await context.close();
  }

  /* ---------- Pilar: contenido, enlaces y plan preseleccionado ---------- */
  {
    const { context, page, posts } = await newPage(1440);
    await page.goto(origin + "/desarrollo-web-rifas-sorteos", { waitUntil: "networkidle" });
    const h1 = await page.locator("h1").allInnerTexts();
    log("pilar: un único H1 con el texto pedido", h1.length === 1 && /rifas, sorteos de autos y venta de stickers digitales en Chile/.test(h1[0]));
    for (const label of ["Cotizar mi plataforma", "Ver planes y precios", "Explorar demostración", "Hablar con un especialista"])
      log(`pilar: botón «${label}»`, (await page.getByRole("link", { name: label }).count()) > 0);

    // Enlaces internos: ninguno roto
    const hrefs = await page.$$eval("main a[href^='/']", (as) => [...new Set(as.map((a) => a.getAttribute("href").split("#")[0]))].filter(Boolean));
    const broken = [];
    for (const href of hrefs) {
      const r = await page.request.get(origin + href);
      if (r.status() >= 400) broken.push(`${href}(${r.status()})`);
    }
    log(`pilar: ${hrefs.length} enlaces internos sin roturas`, broken.length === 0, broken.join(", "));

    // Evento de plan + preselección
    await page.evaluate(() => (window.dataLayer = []));
    await hydrated(page, "form");
    await page.getByRole("link", { name: "Cotizar Rifa Empresarial" }).click();
    await page.waitForTimeout(150);
    const selected = await page.locator("#rf-plan").inputValue();
    log("pilar: «Cotizar Empresarial» preselecciona el plan en el formulario", selected === "rifa-empresarial", selected);

    // Validación sin enviar
    await page.getByRole("button", { name: "Cotizar mi plataforma" }).click();
    const errs = await page.locator("form [class*='error']").count();
    log("formulario: valida campos vacíos y no envía", errs >= 4 && posts.length === 0, `${errs} errores, ${posts.length} envíos`);

    // Envío válido
    await page.fill("#rf-name", "Persona QA");
    await page.fill("#rf-brand", "Marca QA Rifas");
    await page.fill("#rf-email", "qa.persona@example.com");
    await page.fill("#rf-phone", "+56 9 8765 4321");
    await page.getByLabel("Pasarela de pagos").check();
    await page.selectOption("#rf-budget", { label: "$1.000.000 a $2.000.000 + IVA" });
    await page.check("input[name=consent]");
    await page.getByRole("button", { name: "Cotizar mi plataforma" }).click();
    await page.getByRole("status").filter({ hasText: "Solicitud recibida" }).waitFor({ timeout: 5000 });
    log("formulario: confirmación con referencia", true);
    assert.equal(posts.length, 1);
    const sent = posts[0];
    log("formulario: tipo de proyecto y plan en el payload", sent.projectType === "plataforma-sorteos" && sent.projectAnswers.some((a) => a.key === "plan" && /Empresarial/.test(a.value)));
    log("formulario: lleva clientSubmissionId para evitar duplicados", typeof sent.clientSubmissionId === "string" && sent.clientSubmissionId.length >= 8);
    log("formulario: honeypot vacío", sent.honeypot === "");

    // Analítica: eventos esperados y ausencia de datos personales
    const events = await page.evaluate(() =>
      (window.dataLayer || []).filter((e) => e[0] === "event").map((e) => ({ name: e[1], params: e[2] || {} })),
    );
    const names = events.map((e) => e.name);
    for (const expected of ["select_plan", "begin_quote", "submit_quote", "generate_lead"])
      log(`analítica: evento ${expected}`, names.includes(expected), names.join(","));
    log("analítica: generate_lead una sola vez", names.filter((n) => n === "generate_lead").length === 1);
    const blob = JSON.stringify(events);
    log("analítica: sin nombre, correo ni teléfono en los eventos", !PII.some((p) => blob.includes(p)));
    await context.close();
  }

  /* ---------- Eventos de vista y WhatsApp ---------- */
  {
    const { context, page } = await newPage(1440);
    await page.goto(origin + "/desarrollo-web-rifas-sorteos", { waitUntil: "networkidle" });
    await hydrated(page, "form");
    await page.evaluate(() => document.getElementById("planes").scrollIntoView());
    await page.waitForTimeout(400);
    const wa = page.getByRole("link", { name: "Hablar con un especialista" });
    await wa.evaluate((a) => a.addEventListener("click", (e) => e.preventDefault(), { capture: true }));
    await wa.click();
    await page.waitForTimeout(150);
    const names = await page.evaluate(() => (window.dataLayer || []).filter((e) => e[0] === "event").map((e) => e[1]));
    for (const expected of ["view_raffle_service", "view_pricing", "click_whatsapp"])
      log(`analítica: evento ${expected}`, names.includes(expected), names.join(","));
    log("analítica: click_whatsapp sin duplicado con whatsapp_click", !names.includes("whatsapp_click"), names.join(","));
    await context.close();

    const demo = await newPage(1440);
    await demo.page.goto(origin + "/demo/rifas-sorteos", { waitUntil: "networkidle" });
    const demoNames = await demo.page.evaluate(() => (window.dataLayer || []).filter((e) => e[0] === "event").map((e) => e[1]));
    log("analítica: evento view_demo", demoNames.includes("view_demo"), demoNames.join(","));
    await demo.context.close();
  }

  /* ---------- Demostración: recorrido completo ---------- */
  for (const [width, motion] of [
    [1440, "reduce"],
    [390, "reduce"],
    [1440, "no-preference"],
  ]) {
    const { context, page, errors, posts } = await newPage(width, motion);
    const tag = `demo ${width}px ${motion}`;
    await page.goto(origin + "/demo/rifas-sorteos", { waitUntil: "networkidle" });
    await hydrated(page, "[role=tablist] button");
    log(`${tag}: cartel de demostración visible`, await page.getByText("DEMOSTRACIÓN").first().isVisible());

    await page.locator("button[class*='number']:not([disabled])").first().click();
    await page.getByRole("button", { name: "Pack 5 stickers · $9.000" }).click();
    const cartText = await page.getByLabel("Carrito de compras simulado").innerText();
    log(`${tag}: carrito con 6 stickers y total ficticio`, /6 sticker/.test(cartText) && /\$/.test(cartText), cartText.replace(/\s+/g, " ").slice(0, 90));
    await page.getByRole("button", { name: "Ir a pagar (simulado)" }).click();
    log(`${tag}: pasarela simulada sin campos de pago`, (await page.locator("aside input").count()) === 0 && (await page.getByText("No se procesa ningún pago").count()) > 0);
    await page.getByRole("button", { name: "Confirmar compra simulada" }).click();
    log(`${tag}: confirmación y correo de ejemplo`, (await page.getByText("Compra simulada confirmada").count()) > 0);

    await page.getByRole("tab", { name: /Panel administrativo/ }).click();
    log(`${tag}: panel muestra el pedido simulado`, (await page.getByRole("cell", { name: "#0004" }).count()) > 0);

    await page.getByRole("tab", { name: /Ruleta y sorteo/ }).click();
    await page.getByRole("button", { name: "Iniciar sorteo de demostración" }).click();
    await page.getByText(/Resultado de la demostración: número/).waitFor({ timeout: 9000 });
    log(`${tag}: ruleta entrega resultado`, true);
    const hash = await page.getByText(/SHA-256:/).first().innerText();
    log(`${tag}: registro con hash SHA-256`, /[a-f0-9]{64}/.test(hash));

    await page.getByRole("button", { name: "Sorteo al agua" }).click();
    await page.getByRole("button", { name: "Iniciar sorteo de demostración" }).click();
    await page.getByText(/Resultado de la demostración: número/).waitFor({ timeout: 20000 });
    log(`${tag}: sorteo al agua entrega resultado`, true);
    const waterOut = await page.locator("[class*='waterOut']").count();
    log(`${tag}: historial de descartados visible`, waterOut > 0, `${waterOut} descartados`);

    await page.getByRole("tab", { name: /Publicación de resultados/ }).click();
    log(`${tag}: resultados publicados con sello de demostración`, (await page.getByText("Resultado de demostración").count()) > 0);
    log(`${tag}: la demo no envía datos al servidor`, posts.length === 0);
    log(`${tag}: sin errores de consola`, errors.length === 0, errors.join(" | "));
    if (motion === "reduce") await page.screenshot({ path: `${output}/demo-${width}.png`, fullPage: true });
    // teclado: flechas entre pestañas
    await page.getByRole("tab", { name: /Plataforma del comprador/ }).focus();
    await page.keyboard.press("ArrowRight");
    log(`${tag}: pestañas navegables con el teclado`, (await page.getByRole("tab", { selected: true }).innerText()).includes("Panel"));
    await context.close();
  }
} finally {
  await browser.close();
}

const failed = report.filter((r) => !r.ok);
console.log(`\n${report.length - failed.length}/${report.length} comprobaciones correctas`);
if (failed.length) {
  console.log("Fallas:\n" + failed.map((f) => ` - ${f.name}: ${f.detail}`).join("\n"));
  process.exitCode = 1;
}
