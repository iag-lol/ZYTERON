import assert from "node:assert/strict";
import test from "node:test";
import {
  RAFFLE_ENTRY_PRICE,
  RAFFLE_TIERS,
  formatRaffleClp,
  getRaffleTier,
  raffleFromPrice,
  validateRaffleTiers,
} from "./rifas-sorteos";

test("los precios publicados coinciden con la oferta comercial", () => {
  assert.deepEqual(
    RAFFLE_TIERS.map((tier) => [
      tier.id,
      tier.developmentFrom,
      tier.infrastructureFrom,
      tier.supportFrom,
      tier.monthlyFrom,
    ]),
    [
      ["rifa-inicial", 749_990, 60_000, 169_990, 229_990],
      ["rifa-profesional", 999_990, 100_000, 169_990, 269_990],
      ["rifa-empresarial", 1_399_990, 150_000, 299_990, 449_990],
    ],
  );
  assert.equal(RAFFLE_ENTRY_PRICE, 749_990);
});

test("infraestructura más soporte iguala la mensualidad y los planes escalan", () => {
  assert.deepEqual(validateRaffleTiers(), []);
});

test("la validación detecta una mensualidad inconsistente", () => {
  const broken = RAFFLE_TIERS.map((tier, index) =>
    index === 1 ? { ...tier, monthlyFrom: tier.monthlyFrom + 1 } : tier,
  );
  assert.match(validateRaffleTiers(broken).join("\n"), /rifa-profesional/);
});

test("hay un único plan recomendado y es el Profesional", () => {
  const recommended = RAFFLE_TIERS.filter((tier) => tier.recommended);
  assert.equal(recommended.length, 1);
  assert.equal(recommended[0].id, "rifa-profesional");
});

test("el formato de precios usa separador chileno y aclara el IVA", () => {
  assert.equal(formatRaffleClp(749_990), "$749.990");
  assert.equal(raffleFromPrice(1_399_990), "Desde $1.399.990 + IVA");
  assert.equal(getRaffleTier("rifa-inicial")?.shortName, "Inicial");
  assert.equal(getRaffleTier("inexistente"), undefined);
});
