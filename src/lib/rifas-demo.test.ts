import assert from "node:assert/strict";
import test from "node:test";
import {
  DEMO_TOTAL_NUMBERS,
  buildDemoSoldNumbers,
  buildDrawRecord,
  cartTotal,
  pickFreeNumbers,
  pickWinner,
  runWaterDraw,
  secureInt,
  shuffle,
  waterBatchSize,
} from "./rifas-demo";

test("los números vendidos ficticios son deterministas, únicos y están en rango", () => {
  const a = buildDemoSoldNumbers();
  const b = buildDemoSoldNumbers();
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, a.length);
  assert.ok(a.every((n) => n >= 1 && n <= DEMO_TOTAL_NUMBERS));
});

test("secureInt respeta el rango y rechaza argumentos inválidos", () => {
  for (let i = 0; i < 500; i += 1) {
    const value = secureInt(7);
    assert.ok(Number.isInteger(value) && value >= 0 && value < 7);
  }
  assert.throws(() => secureInt(0), RangeError);
  assert.throws(() => secureInt(1.5), RangeError);
});

test("secureInt no concentra resultados (distribución aproximadamente uniforme)", () => {
  const buckets = new Array(5).fill(0);
  const rounds = 20_000;
  for (let i = 0; i < rounds; i += 1) buckets[secureInt(5)] += 1;
  for (const count of buckets) {
    assert.ok(Math.abs(count - rounds / 5) < rounds * 0.03, `bucket fuera de rango: ${count}`);
  }
});

test("shuffle conserva los elementos y no muta la entrada", () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8];
  const copy = [...input];
  const out = shuffle(input);
  assert.deepEqual(input, copy);
  assert.deepEqual([...out].sort((a, b) => a - b), copy);
});

test("el sorteo al agua descarta a todos menos al ganador y no repite números", () => {
  const participants = buildDemoSoldNumbers();
  const run = runWaterDraw(participants);
  assert.equal(run.discarded.length, participants.length - 1);
  assert.ok(!run.discarded.includes(run.winner));
  assert.equal(new Set([...run.discarded, run.winner]).size, participants.length);
  assert.deepEqual([...run.discarded, run.winner].sort((a, b) => a - b), [...participants]);
});

test("el ganador de la ruleta siempre es un participante real", () => {
  const participants = [4, 9, 23, 57];
  for (let i = 0; i < 200; i += 1) {
    const { index, number } = pickWinner(participants);
    assert.equal(participants[index], number);
  }
  assert.throws(() => pickWinner([]), RangeError);
});

test("con un generador inyectado el resultado es reproducible", () => {
  const rng = () => 0;
  assert.equal(pickWinner([10, 20, 30], rng).number, 10);
  assert.equal(runWaterDraw([1, 2, 3], rng).winner, shuffle([1, 2, 3], rng).at(-1));
});

test("los paquetes eligen solo números libres y sin repetir", () => {
  const taken = new Set(buildDemoSoldNumbers());
  const picked = pickFreeNumbers(10, taken);
  assert.equal(picked.length, 10);
  assert.equal(new Set(picked).size, 10);
  assert.ok(picked.every((n) => !taken.has(n)));
  const all = new Set(Array.from({ length: DEMO_TOTAL_NUMBERS }, (_, i) => i + 1));
  assert.equal(pickFreeNumbers(5, all).length, 0);
});

test("el total del carrito aplica el mejor paquete", () => {
  assert.equal(cartTotal(0), 0);
  assert.equal(cartTotal(1), 2_000);
  assert.equal(cartTotal(5), 9_000);
  assert.equal(cartTotal(7), 13_000);
  assert.equal(cartTotal(10), 16_000);
  assert.equal(cartTotal(12), 20_000);
});

test("el registro verificable cambia si se altera cualquier dato", async () => {
  const base = {
    mode: "al-agua" as const,
    executedAt: "2026-12-09T12:00:00.000Z",
    participants: [3, 1, 2],
    discarded: [2, 1],
    winner: 3,
  };
  const a = await buildDrawRecord(base);
  const same = await buildDrawRecord({ ...base, participants: [1, 2, 3] });
  assert.equal(a.hash, same.hash, "el orden de entrada de los participantes no altera el hash");
  assert.equal(a.participantCount, 3);
  assert.equal(a.discardedCount, 2);
  for (const changed of [
    { ...base, winner: 2 },
    { ...base, discarded: [1, 2] },
    { ...base, executedAt: "2026-12-09T12:00:01.000Z" },
    { ...base, participants: [1, 2, 3, 4] },
    { ...base, mode: "ruleta" as const },
  ]) {
    assert.notEqual((await buildDrawRecord(changed)).hash, a.hash);
  }
});

test("el tamaño de lote del sorteo al agua desacelera al final", () => {
  assert.ok(waterBatchSize(60) >= waterBatchSize(15));
  assert.equal(waterBatchSize(3), 1);
});
