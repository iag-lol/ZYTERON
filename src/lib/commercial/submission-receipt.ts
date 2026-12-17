import { createHash } from "node:crypto";

/** La clave primaria garantiza unicidad entre procesos y tras reinicios. */
export function submissionRecordId(
  kind: "contact" | "quote" | "quote-lead",
  token: string,
  payload: unknown,
) {
  const hex = createHash("sha256")
    .update(`${kind}:${token}:${JSON.stringify(payload)}`)
    .digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function isDuplicateRecord(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /duplicate key|unique constraint|23505|P2002/i.test(message);
}
