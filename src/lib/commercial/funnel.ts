import { serviceLineFor, type ServiceLine } from "./request-context";

export type CommercialFunnel = {
  firstContactAt?: string;
  qualifiedAt?: string;
  convertedAt?: string;
  agreedValue?: number;
};

export function parseCommercialFunnel(value: unknown): CommercialFunnel {
  if (!value || typeof value !== "object") return {};
  const raw = value as Record<string, unknown>;
  const result: CommercialFunnel = {};
  for (const key of ["firstContactAt", "qualifiedAt", "convertedAt"] as const) {
    if (typeof raw[key] === "string" && Number.isFinite(Date.parse(raw[key])))
      result[key] = raw[key];
  }
  if (
    typeof raw.agreedValue === "number" &&
    Number.isFinite(raw.agreedValue) &&
    raw.agreedValue > 0
  )
    result.agreedValue = raw.agreedValue;
  return result;
}

export function recordCommercialEvent(
  current: CommercialFunnel,
  input: {
    event: "qualify_lead" | "close_convert_lead";
    serviceFit: boolean;
    needConfirmed: boolean;
    viable: boolean;
    nextStepAgreed: boolean;
    saleConfirmed: boolean;
    agreedValue?: number;
  },
  now = new Date().toISOString(),
): CommercialFunnel {
  if (input.event === "qualify_lead") {
    if (![input.serviceFit, input.needConfirmed, input.viable, input.nextStepAgreed].every(Boolean))
      throw new Error("Confirma ajuste al servicio, necesidad, viabilidad y siguiente paso.");
    return { ...current, qualifiedAt: current.qualifiedAt || now };
  }
  if (
    !current.qualifiedAt ||
    !input.saleConfirmed ||
    !Number.isFinite(input.agreedValue) ||
    Number(input.agreedValue) <= 0
  )
    throw new Error(
      "La venta requiere calificación previa, aceptación confirmada y un importe neto acordado.",
    );
  if (current.convertedAt) return current;
  return { ...current, convertedAt: now, agreedValue: input.agreedValue };
}

export type FunnelEvent = {
  event_name: "qualify_lead" | "close_convert_lead";
  event_id: string;
  lead_id: string;
  occurred_at: string;
  service_line: ServiceLine;
  value?: number;
  currency?: "CLP";
};
export function commercialEvents(
  id: string,
  projectType: string,
  funnel: CommercialFunnel,
): FunnelEvent[] {
  const base = { lead_id: id, service_line: serviceLineFor(projectType) };
  return [
    ...(funnel.qualifiedAt
      ? [
          {
            ...base,
            event_name: "qualify_lead" as const,
            event_id: `${id}:qualified`,
            occurred_at: funnel.qualifiedAt,
          },
        ]
      : []),
    ...(funnel.convertedAt
      ? [
          {
            ...base,
            event_name: "close_convert_lead" as const,
            event_id: `${id}:converted`,
            occurred_at: funnel.convertedAt,
            value: funnel.agreedValue,
            currency: "CLP" as const,
          },
        ]
      : []),
  ];
}
