import type { ZodError } from "zod";

/** Nombres legibles de los campos que el admin y los ejecutivos pueden ver en un error. */
const FIELD_LABEL: Record<string, string> = {
  name: "El nombre",
  email: "El correo",
  phone: "El teléfono",
  rut: "El RUT",
  role: "El rol",
  status: "El estado",
  commission_pct: "El % de comisión",
  discountPct: "El descuento",
  netAmount: "El monto neto",
  newPassword: "La contraseña",
  password: "La contraseña",
  position: "El cargo",
  contract_type: "El tipo de vínculo",
  address: "La dirección",
  comuna: "La comuna",
  region: "La región",
  bank_name: "El banco",
  bank_account_type: "El tipo de cuenta",
  bank_account_number: "El número de cuenta",
  bank_account_holder: "El titular de la cuenta",
  bank_account_rut: "El RUT del titular",
  clientName: "El nombre del cliente",
  clientEmail: "El correo del cliente",
  notes: "Las notas",
  note: "La nota",
};

/**
 * Convierte el primer error de zod en un mensaje en español. Respeta los mensajes
 * ya escritos a mano (los que no son los genéricos en inglés de zod).
 */
export function zodMessageEs(error: ZodError, fallback = "Datos inválidos."): string {
  const issue = error.issues[0];
  if (!issue) return fallback;
  const generic = /^(Invalid|Too (big|small)|Required|Expected|Unrecognized)/i.test(issue.message);
  if (!generic) return issue.message;
  const key = String(issue.path[issue.path.length - 1] ?? "");
  const subject = FIELD_LABEL[key] ?? "Un campo";
  switch (issue.code) {
    case "invalid_value":
      return `${subject} tiene un valor no permitido.`;
    case "too_big":
      return `${subject} supera el máximo permitido.`;
    case "too_small":
      return `${subject} es demasiado corto o pequeño.`;
    case "invalid_type":
      return `${subject} es obligatorio o no tiene el formato correcto.`;
    case "invalid_format":
      return `${subject} no tiene un formato válido.`;
    default:
      return fallback;
  }
}
