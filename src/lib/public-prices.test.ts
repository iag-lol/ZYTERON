import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  QUOTE_FALLBACK_TEXT,
  containsPrice,
  publicContent,
  stripPriceSentences,
} from "./public-prices";

describe("detección de precios", () => {
  it("reconoce los formatos del sitio", () => {
    for (const text of [
      "desde $99.990 + IVA",
      "$1.990.000",
      "549.990 CLP",
      "349.990 + IVA",
      "entre $299.990 y $549.990",
      "$24990",
      "UF 5",
    ])
      assert.equal(containsPrice(text), true, text);
  });

  it("no confunde plazos, páginas ni cifras sueltas", () => {
    for (const text of [
      "Entrega en 5 a 10 días hábiles.",
      "Hasta 1.500 palabras y 8 imágenes.",
      "30 días de garantía",
      "Desde 2019 en Santiago",
      "El IVA se muestra por separado.",
    ])
      assert.equal(containsPrice(text), false, text);
  });
});

describe("quitar frases con precio", () => {
  it("deja el resto del texto y no deja oraciones rotas", () => {
    const out = stripPriceSentences(
      "Web de una página desde $99.990 + IVA. Compara sitios para pymes y solicita una cotización sin registro.",
    );
    assert.equal(out, "Compara sitios para pymes y solicita una cotización sin registro.");
  });

  it("usa la invitación a cotizar si todo era precio", () => {
    assert.equal(
      stripPriceSentences("Cuesta desde $99.990 CLP + IVA con plazo de 10 días."),
      QUOTE_FALLBACK_TEXT,
    );
  });

  it("no toca un texto sin precios", () => {
    const text = "Diseño adaptable. Entrega en 10 días.";
    assert.equal(stripPriceSentences(text), text);
  });

  it("no corta en los puntos de los miles", () => {
    assert.equal(
      stripPriceSentences("Parte en $1.990.000 + IVA. Incluye panel y usuarios."),
      "Incluye panel y usuarios.",
    );
  });
});

describe("contenido completo", () => {
  const faq = {
    slug: "paginas-web",
    title: "Páginas web",
    items: [
      { question: "¿Cuánto cuesta?", answer: "Desde $99.990 + IVA según el alcance." },
      { question: "¿Cuánto demora?", answer: "Entre 5 y 10 días hábiles." },
    ],
    bullets: ["Desde $99.990 + IVA", "Diseño adaptable"],
  };

  it("limpia textos anidados y elimina ítems que eran sólo precio", () => {
    const out = publicContent(faq, false);
    assert.equal(out.slug, "paginas-web");
    assert.equal(out.items[0].answer, QUOTE_FALLBACK_TEXT);
    assert.equal(out.items[1].answer, "Entre 5 y 10 días hábiles.");
    assert.deepEqual(out.bullets, ["Diseño adaptable"]);
  });

  it("con el interruptor encendido devuelve el contenido idéntico", () => {
    assert.equal(publicContent(faq, true), faq);
  });

  it("no modifica el original", () => {
    publicContent(faq, false);
    assert.equal(faq.items[0].answer, "Desde $99.990 + IVA según el alcance.");
  });
});
