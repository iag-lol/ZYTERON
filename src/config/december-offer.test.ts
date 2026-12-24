import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeCheckoutTotals } from "../lib/checkout/tax";
import {
  getServicePaymentItem,
  isServicePaymentExpired,
} from "../lib/payments/service-catalog";
import {
  DECEMBER_OFFER_AMOUNT,
  DECEMBER_OFFER_ENDS_AT,
  DECEMBER_OFFER_EXCLUDES,
  DECEMBER_OFFER_INCLUDES,
  DECEMBER_OFFER_TERMS,
  DECEMBER_OFFER_KEY,
  DECEMBER_OFFER_REGULAR_AMOUNT,
  DECEMBER_OFFER_SAVINGS,
  buildOfferLeadMessage,
  buildOfferWhatsappUrl,
  getOfferCountdown,
  isChileanMobile,
  isDecemberOfferActive,
  normalizeOfferDomain,
  normalizeOfferPhone,
  validateOfferForm,
  type OfferFormValues,
} from "./december-offer";

const valid: OfferFormValues = {
  name: "  María  José Soto ",
  email: " MARIA@Correo.CL ",
  phone: "9 8765 4321",
  whatsappSame: true,
  whatsapp: "",
  business: "",
  domain: "",
  accept: true,
};

describe("oferta de diciembre · precios", () => {
  it("promociona $49.990 contra $99.990 de la Web Básica", () => {
    assert.equal(DECEMBER_OFFER_AMOUNT, 49990);
    assert.equal(DECEMBER_OFFER_REGULAR_AMOUNT, 99990);
    assert.equal(DECEMBER_OFFER_SAVINGS, 50000);
  });

  it("el cobro suma 19 % de IVA sobre el precio publicado", () => {
    const totals = computeCheckoutTotals({
      grossSubtotal: DECEMBER_OFFER_AMOUNT,
      netSubtotal: DECEMBER_OFFER_AMOUNT,
    });
    assert.equal(totals.taxAmount, 9498);
    assert.equal(totals.totalWithTax, 59488);
  });
});

describe("oferta de diciembre · vigencia", () => {
  it("vence al comenzar el 1 de enero de 2027 (hora de Chile)", () => {
    const end = Date.parse(DECEMBER_OFFER_ENDS_AT);
    assert.equal(new Date(end).toISOString(), "2027-01-01T03:00:00.000Z");
    assert.equal(isDecemberOfferActive(end - 1), true);
    assert.equal(isDecemberOfferActive(end), false);
  });

  it("la cuenta regresiva llega a cero y no es negativa", () => {
    const end = Date.parse(DECEMBER_OFFER_ENDS_AT);
    const oneDayTwoHours = end - (26 * 3600 + 5 * 60 + 9) * 1000;
    assert.deepEqual(getOfferCountdown(oneDayTwoHours), {
      expired: false,
      days: 1,
      hours: 2,
      minutes: 5,
      seconds: 9,
    });
    assert.equal(getOfferCountdown(end + 5000).expired, true);
    assert.equal(getOfferCountdown(end + 5000).seconds, 0);
  });

  it("el servidor rechaza pagos de la promoción pasada la fecha", () => {
    const item = getServicePaymentItem(DECEMBER_OFFER_KEY);
    assert.ok(item);
    assert.equal(item.amount, DECEMBER_OFFER_AMOUNT);
    assert.equal(item.mode, "checkout");
    const end = Date.parse(DECEMBER_OFFER_ENDS_AT);
    assert.equal(isServicePaymentExpired(item, end - 1), false);
    assert.equal(isServicePaymentExpired(item, end), true);
  });

  it("los servicios sin vencimiento nunca expiran", () => {
    const item = getServicePaymentItem("diagnostico_inicial");
    assert.ok(item);
    assert.equal(isServicePaymentExpired(item, Date.parse("2099-01-01")), false);
  });
});

describe("oferta de diciembre · teléfonos", () => {
  it("normaliza celulares chilenos escritos de distintas formas", () => {
    for (const raw of ["9 8765 4321", "+56 9 8765 4321", "56987654321", "(09) 8765-4321", "987654321"])
      assert.equal(normalizeOfferPhone(raw), "+56987654321", raw);
  });

  it("acepta fijos y números extranjeros con +", () => {
    assert.equal(normalizeOfferPhone("22 345 6789"), "+56223456789");
    assert.equal(normalizeOfferPhone("+54 9 11 2345 6789"), "+5491123456789");
  });

  it("rechaza basura", () => {
    for (const raw of ["", "   ", "abc", "1234", "12345678", "+1"])
      assert.equal(normalizeOfferPhone(raw), null, raw);
  });

  it("sólo los móviles chilenos sirven para WhatsApp", () => {
    assert.equal(isChileanMobile("+56987654321"), true);
    assert.equal(isChileanMobile("+56223456789"), false);
    assert.equal(isChileanMobile(null), false);
  });
});

describe("oferta de diciembre · dominio", () => {
  it("limpia protocolo, www y rutas", () => {
    assert.equal(normalizeOfferDomain("https://www.MiNegocio.cl/inicio?x=1"), "minegocio.cl");
    assert.equal(normalizeOfferDomain("  tienda-sol.cl "), "tienda-sol.cl");
    assert.equal(normalizeOfferDomain(""), "");
  });

  it("rechaza lo que no es un dominio", () => {
    for (const raw of ["mi negocio", "-malo.cl", "malo-.cl", "a@b.cl", "ñ", "x".repeat(90) + ".cl"])
      assert.equal(normalizeOfferDomain(raw), null, raw);
  });
});

describe("oferta de diciembre · formulario", () => {
  it("acepta datos válidos y los deja limpios", () => {
    const result = validateOfferForm(valid, { requireAccept: true });
    assert.ok(result.ok);
    assert.equal(result.clean.name, "María José Soto");
    assert.equal(result.clean.email, "maria@correo.cl");
    assert.equal(result.clean.phone, "+56987654321");
    assert.equal(result.clean.whatsapp, "+56987654321");
  });

  it("pide nombre, correo y teléfono", () => {
    const result = validateOfferForm(
      { ...valid, name: "", email: "x", phone: "" },
      { requireAccept: true },
    );
    assert.ok(!result.ok);
    assert.deepEqual(Object.keys(result.errors).sort(), ["email", "name", "phone"]);
  });

  it("si el teléfono no sirve para WhatsApp, exige el número de WhatsApp", () => {
    const missing = validateOfferForm(
      { ...valid, whatsappSame: false, whatsapp: "" },
      { requireAccept: true },
    );
    assert.ok(!missing.ok);
    assert.ok(missing.errors.whatsapp);

    const given = validateOfferForm(
      { ...valid, whatsappSame: false, whatsapp: "+56 9 1111 2222" },
      { requireAccept: true },
    );
    assert.ok(given.ok);
    assert.equal(given.clean.whatsapp, "+56911112222");
    assert.equal(given.clean.phone, "+56987654321");
  });

  it("no deja marcar «sí sirve para WhatsApp» con un teléfono fijo chileno", () => {
    const result = validateOfferForm(
      { ...valid, phone: "22 345 6789", whatsappSame: true },
      { requireAccept: true },
    );
    assert.ok(!result.ok);
    assert.ok(result.errors.whatsappSame);
  });

  it("exige aceptar condiciones sólo para pagar", () => {
    const pay = validateOfferForm({ ...valid, accept: false }, { requireAccept: true });
    assert.ok(!pay.ok);
    assert.ok(pay.errors.accept);
    assert.ok(validateOfferForm({ ...valid, accept: false }, { requireAccept: false }).ok);
  });

  it("rechaza un dominio mal escrito", () => {
    const result = validateOfferForm({ ...valid, domain: "mi negocio" }, { requireAccept: true });
    assert.ok(!result.ok);
    assert.ok(result.errors.domain);
  });
});

describe("oferta de diciembre · mensajes", () => {
  it("el enlace de WhatsApp lleva el mensaje de la oferta y el nombre", () => {
    const url = new URL(buildOfferWhatsappUrl("Ana"));
    assert.equal(url.origin + url.pathname, "https://wa.me/56939526626");
    const text = url.searchParams.get("text") ?? "";
    assert.match(text, /oferta de diciembre/);
    assert.match(text, /\$49\.990 \+ IVA/);
    assert.match(text, /Soy Ana/);
  });

  it("el lead deja claro qué número usar para WhatsApp", () => {
    const message = buildOfferLeadMessage({
      business: "Panadería Sol",
      domain: "panaderiasol.cl",
      contactPhone: "+56 9 8765 4321",
      whatsapp: "+56 9 1111 2222",
      whatsappSameAsPhone: false,
      action: "pagar",
    });
    assert.match(message, /WhatsApp: \+56 9 1111 2222 \(número distinto\)/);
    assert.match(message, /Dominio deseado: panaderiasol\.cl/);
    assert.ok(message.length >= 10 && message.length <= 4000);
  });
});

describe("oferta de diciembre · contenido", () => {
  const included = DECEMBER_OFFER_INCLUDES.join(" | ");

  it("incluye dominio y hosting por 1 año", () => {
    assert.match(included, /Dominio \.cl por 1 año/);
    assert.match(included, /Hosting incluido por 1 año/);
  });

  it("refuerza el SEO y ya no promete Analytics", () => {
    assert.match(included, /SEO técnico/);
    assert.match(included, /datos estructurados/);
    assert.match(included, /Search Console/);
    assert.doesNotMatch(included + DECEMBER_OFFER_EXCLUDES + DECEMBER_OFFER_TERMS, /analytics/i);
  });

  it("no dice que el hosting queda fuera y aclara que el SEO no garantiza posiciones", () => {
    assert.doesNotMatch(DECEMBER_OFFER_EXCLUDES, /hosting/i);
    assert.match(DECEMBER_OFFER_TERMS, /no garantiza posiciones/);
  });
});
