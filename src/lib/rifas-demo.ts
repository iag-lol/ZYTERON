/**
 * Lógica de la demostración «/demo/rifas-sorteos».
 *
 * Todo es ficticio: números, precios, compradores y premio. Aquí vive la parte
 * determinista y verificable (aleatoriedad sin sesgo, secuencia «al agua»,
 * registro con hash) para poder probarla con pruebas automatizadas sin
 * navegador. No hay pagos, ni datos de personas, ni acceso a servidor.
 */

export type Rng = (maxExclusive: number) => number;

/** Entero uniforme en [0, maxExclusive) con crypto.getRandomValues y rechazo (sin sesgo de módulo). */
export const secureInt: Rng = (maxExclusive) => {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0 || maxExclusive > 2 ** 32) {
    throw new RangeError("maxExclusive debe ser un entero entre 1 y 2^32");
  }
  const limit = Math.floor(2 ** 32 / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % maxExclusive;
};

/** Fisher–Yates sobre una copia: no modifica el arreglo original. */
export function shuffle<T>(items: readonly T[], rng: Rng = secureInt): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = rng(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const DEMO_TOTAL_NUMBERS = 100;

export const formatTicket = (n: number) => String(n).padStart(3, "0");

/**
 * Números «vendidos» ficticios y deterministas (misma lista en servidor y
 * cliente: evita diferencias de hidratación). Generador congruencial simple.
 */
export function buildDemoSoldNumbers(total = DEMO_TOTAL_NUMBERS, soldCount = 58): number[] {
  const all = Array.from({ length: total }, (_, i) => i + 1);
  let seed = 20261209;
  const rng: Rng = (max) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % max;
  };
  return shuffle(all, rng)
    .slice(0, soldCount)
    .sort((a, b) => a - b);
}

export type DemoPackage = { id: string; label: string; quantity: number; price: number };

/** Precios ficticios de ejemplo en CLP. */
export const DEMO_UNIT_PRICE = 2_000;
export const DEMO_PACKAGES: DemoPackage[] = [
  { id: "uno", label: "1 sticker", quantity: 1, price: 2_000 },
  { id: "cinco", label: "Pack 5 stickers", quantity: 5, price: 9_000 },
  { id: "diez", label: "Pack 10 stickers", quantity: 10, price: 16_000 },
];

/** Precio de un carrito: aplica el mejor paquete posible y completa con unidades. */
export function cartTotal(quantity: number, packages: DemoPackage[] = DEMO_PACKAGES): number {
  if (quantity <= 0) return 0;
  const sorted = [...packages].sort((a, b) => b.quantity - a.quantity);
  let remaining = quantity;
  let total = 0;
  for (const pack of sorted) {
    const count = Math.floor(remaining / pack.quantity);
    total += count * pack.price;
    remaining -= count * pack.quantity;
  }
  return total;
}

/** Elige `count` números libres al azar para un paquete (sin repetir ni tomar vendidos). */
export function pickFreeNumbers(
  count: number,
  taken: ReadonlySet<number>,
  total = DEMO_TOTAL_NUMBERS,
  rng: Rng = secureInt,
): number[] {
  const free = Array.from({ length: total }, (_, i) => i + 1).filter((n) => !taken.has(n));
  return shuffle(free, rng).slice(0, Math.min(count, free.length)).sort((a, b) => a - b);
}

/** Resultado de una ruleta: índice y número ganador sobre TODOS los participantes. */
export function pickWinner(participants: readonly number[], rng: Rng = secureInt) {
  if (participants.length === 0) throw new RangeError("No hay participantes");
  const index = rng(participants.length);
  return { index, number: participants[index] };
}

export type WaterRun = {
  /** Orden en que se descartan los números. */
  discarded: number[];
  winner: number;
};

/** Sorteo al agua: descarta números en orden aleatorio hasta que queda uno. */
export function runWaterDraw(participants: readonly number[], rng: Rng = secureInt): WaterRun {
  if (participants.length === 0) throw new RangeError("No hay participantes");
  const order = shuffle(participants, rng);
  const winner = order[order.length - 1];
  return { discarded: order.slice(0, -1), winner };
}

/** Cuántos números descartar por paso para que el sorteo dure pocos segundos. */
export function waterBatchSize(remaining: number): number {
  if (remaining > 40) return 4;
  if (remaining > 20) return 3;
  if (remaining > 8) return 2;
  return 1;
}

export type DrawRecord = {
  id: string;
  mode: "ruleta" | "al-agua";
  executedAt: string;
  participantCount: number;
  winner: number;
  discardedCount: number;
  hash: string;
};

/** SHA-256 en hexadecimal de un texto (Web Crypto, disponible en navegador y Node ≥ 19). */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Registro verificable: el hash cubre modo, instante, lista completa de
 * participantes, secuencia de descartes y resultado. Cualquier cambio posterior
 * a cualquiera de esos datos produce un hash distinto.
 */
export async function buildDrawRecord(input: {
  mode: DrawRecord["mode"];
  executedAt: string;
  participants: readonly number[];
  winner: number;
  discarded?: readonly number[];
}): Promise<DrawRecord> {
  const canonical = JSON.stringify({
    mode: input.mode,
    executedAt: input.executedAt,
    participants: [...input.participants].sort((a, b) => a - b),
    discarded: input.discarded ?? [],
    winner: input.winner,
  });
  const hash = await sha256Hex(canonical);
  return {
    id: hash.slice(0, 8).toUpperCase(),
    mode: input.mode,
    executedAt: input.executedAt,
    participantCount: input.participants.length,
    winner: input.winner,
    discardedCount: input.discarded?.length ?? 0,
    hash,
  };
}
