import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { zodMessageEs } from "./zod-es";

const schema = z.object({
  role: z.enum(["executive", "portfolio", "partner"]),
  commission_pct: z.number().max(100),
  name: z.string().min(2, "Ingresa el nombre."),
});

test("traduce un valor de enum no permitido", () => {
  const r = schema.safeParse({ role: "gerente", commission_pct: 10, name: "Ana" });
  assert.ok(!r.success);
  assert.equal(zodMessageEs(r.error), "El rol tiene un valor no permitido.");
});

test("traduce un máximo superado", () => {
  const r = schema.safeParse({ role: "partner", commission_pct: 150, name: "Ana" });
  assert.ok(!r.success);
  assert.equal(zodMessageEs(r.error), "El % de comisión supera el máximo permitido.");
});

test("conserva los mensajes escritos a mano", () => {
  const r = schema.safeParse({ role: "partner", commission_pct: 10, name: "A" });
  assert.ok(!r.success);
  assert.equal(zodMessageEs(r.error), "Ingresa el nombre.");
});

test("tipo faltante indica que el campo es obligatorio", () => {
  const r = schema.safeParse({ role: "partner", name: "Ana" });
  assert.ok(!r.success);
  assert.match(zodMessageEs(r.error), /obligatorio/);
});
