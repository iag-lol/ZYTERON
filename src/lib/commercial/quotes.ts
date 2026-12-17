import { randomUUID } from "node:crypto";
import { QUOTE_EDITABLE_STATUSES, currentPeriod, formatCLP } from "@/config/commercial";
import { buildQuoteMeta, serializeQuoteMessage, type QuoteLineItem } from "@/lib/admin/quote";
import { findOrCreateClientByEmail } from "@/lib/admin/repository";
import { sendAdminPushNotification } from "@/lib/notifications/admin-web-push";
import { normalizeQuoteMetaPayment } from "@/lib/payments/quote-payments";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notifyCommercialUser, recordAudit } from "@/lib/commercial/audit";
import { createCommission } from "@/lib/commercial/finance";
import {
  IVA_RATE,
  estimateCommission,
  priceSelection,
  type PricedLine,
  type QuotePricing,
  type SelectionInput,
} from "@/lib/commercial/quote-catalog";
import {
  commercialDb,
  getCommercialUserById,
  getLeadByOwner,
  type CommercialUser,
} from "@/lib/commercial/store";

/**
 * Cotizaciones y ventas del área comercial.
 *
 * Ciclo de vida (ver `QUOTE_STATUS_INFO`):
 *   draft → pending_review → approved → client_accepted → paid
 *                ↘ rejected (el ejecutivo corrige y reenvía)
 *   cualquier estado no cerrado → cancelled
 *
 * Reglas de negocio que viven aquí, no en la interfaz:
 *  - Los precios salen SIEMPRE del catálogo oficial (`quote-catalog.ts`).
 *  - El ejecutivo solo toca sus propias cotizaciones y solo mientras son editables.
 *  - Al aprobar se crea la cotización oficial en la tabla `Quote`, con PDF, envío
 *    y control de pagos del flujo administrativo existente.
 *  - Cuando el cliente decide comprar, el control pasa a Zyteron: el ejecutivo ya
 *    no puede mover la cotización ni el registro.
 *  - La comisión se libera solo cuando administración valida un pago, en la misma
 *    proporción en que el cliente paga (regla 3 del convenio).
 */

const TABLE = "commercial_quotes";

export type StoredQuoteItems = {
  selection: SelectionInput[];
  lines: PricedLine[];
  requiresDiscovery: boolean;
  monthlyTotal: number;
};

export type CommercialQuote = {
  id: string;
  owner_id: string;
  lead_id: string | null;
  folio: string | null;
  status: string;
  client_name: string;
  client_company: string | null;
  client_rut: string | null;
  client_email: string;
  client_phone: string | null;
  items: StoredQuoteItems;
  discount_pct: number;
  subtotal_amount: number;
  discount_amount: number;
  net_amount: number;
  iva_amount: number;
  total_amount: number;
  monthly_net_amount: number;
  notes: string | null;
  admin_notes: string | null;
  quote_id: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  accepted_at: string | null;
  paid_net_amount: number;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AdminCommercialQuote = CommercialQuote & {
  owner_name: string;
  owner_role: string;
  owner_commission_pct: number;
  lead_name: string | null;
  /** Comisión estimada sobre el neto aún no cobrado. */
  commission_expected: number;
  /** Comisión ya liberada por pagos validados. */
  commission_released: number;
};

const COLS =
  "id,owner_id,lead_id,folio,status,client_name,client_company,client_rut,client_email,client_phone,items,discount_pct," +
  "subtotal_amount,discount_amount,net_amount,iva_amount,total_amount,monthly_net_amount,notes,admin_notes,quote_id," +
  "submitted_at,reviewed_at,reviewed_by,accepted_at,paid_net_amount,paid_at,created_at,updated_at";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

type Actor = { id: string; name?: string | null };

const MIGRATION_MESSAGE =
  "El módulo de cotizaciones aún no está habilitado en la base de datos. Pide a administración ejecutar supabase/commercial_sales_flow.sql.";

type DbError = { code?: string; message?: string } | null | undefined;

/** La tabla todavía no existe (migración pendiente). */
export function isMissingQuotesTable(error: DbError): boolean {
  if (!error) return false;
  const text = `${error.code ?? ""} ${error.message ?? ""}`;
  return /42P01|PGRST205|does not exist|schema cache/i.test(text);
}

function friendly(error: DbError): string {
  if (isMissingQuotesTable(error)) return MIGRATION_MESSAGE;
  return error?.message || "No se pudo completar la operación.";
}

function normalizeItems(raw: unknown): StoredQuoteItems {
  if (Array.isArray(raw)) {
    return { selection: [], lines: raw as PricedLine[], requiresDiscovery: false, monthlyTotal: 0 };
  }
  const value = (raw ?? {}) as Partial<StoredQuoteItems>;
  return {
    selection: Array.isArray(value.selection) ? value.selection : [],
    lines: Array.isArray(value.lines) ? value.lines : [],
    requiresDiscovery: Boolean(value.requiresDiscovery),
    monthlyTotal: Number(value.monthlyTotal) || 0,
  };
}

function toQuote(row: unknown): CommercialQuote {
  const data = row as CommercialQuote;
  return {
    ...data,
    items: normalizeItems((row as { items?: unknown }).items),
    discount_pct: Number(data.discount_pct) || 0,
    subtotal_amount: Number(data.subtotal_amount) || 0,
    discount_amount: Number(data.discount_amount) || 0,
    net_amount: Number(data.net_amount) || 0,
    iva_amount: Number(data.iva_amount) || 0,
    total_amount: Number(data.total_amount) || 0,
    monthly_net_amount: Number(data.monthly_net_amount) || 0,
    paid_net_amount: Number(data.paid_net_amount) || 0,
  };
}

// -- Lectura -----------------------------------------------------------------

export async function listQuotesByOwner(ownerId: string): Promise<CommercialQuote[]> {
  const { data, error } = await commercialDb()
    .from(TABLE)
    .select(COLS)
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []).map(toQuote);
}

/** Igual que `listQuotesByOwner`, pero avisa si la migración aún no se aplicó. */
export async function listQuotesByOwnerWithStatus(
  ownerId: string,
): Promise<{ quotes: CommercialQuote[]; migrationPending: boolean }> {
  const { data, error } = await commercialDb()
    .from(TABLE)
    .select(COLS)
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (isMissingQuotesTable(error)) return { quotes: [], migrationPending: true };
  if (error) return { quotes: [], migrationPending: false };
  return { quotes: (data ?? []).map(toQuote), migrationPending: false };
}

export async function getQuoteByOwner(ownerId: string, id: string): Promise<CommercialQuote | null> {
  const { data } = await commercialDb().from(TABLE).select(COLS).eq("id", id).eq("owner_id", ownerId).maybeSingle();
  return data ? toQuote(data) : null;
}

async function getQuoteAny(id: string): Promise<CommercialQuote | null> {
  const { data } = await commercialDb().from(TABLE).select(COLS).eq("id", id).maybeSingle();
  return data ? toQuote(data) : null;
}

/** Vista de administración: todas las cotizaciones con su ejecutivo y comisión. */
export async function listAllQuotes(): Promise<{
  quotes: AdminCommercialQuote[];
  migrationPending: boolean;
}> {
  const db = commercialDb();
  const [{ data, error }, { data: users }, { data: leads }, { data: commissions }] = await Promise.all([
    db.from(TABLE).select(COLS).order("updated_at", { ascending: false }).limit(1000),
    db.from("commercial_users").select("id,name,role,commission_pct"),
    db.from("commercial_leads").select("id,name"),
    db.from("commercial_commissions").select("project_ref,gross_amount,status"),
  ]);
  if (isMissingQuotesTable(error)) return { quotes: [], migrationPending: true };
  if (error) return { quotes: [], migrationPending: false };

  const userMap = new Map(
    ((users as Array<{ id: string; name: string; role: string; commission_pct: number }>) ?? []).map((u) => [u.id, u]),
  );
  const leadMap = new Map(((leads as Array<{ id: string; name: string }>) ?? []).map((l) => [l.id, l.name]));
  const releasedByRef = new Map<string, number>();
  for (const commission of (commissions as Array<{ project_ref: string | null; gross_amount: number; status: string }>) ?? []) {
    if (!commission.project_ref || commission.status === "adjusted") continue;
    releasedByRef.set(
      commission.project_ref,
      (releasedByRef.get(commission.project_ref) ?? 0) + (Number(commission.gross_amount) || 0),
    );
  }

  const quotes = (data ?? []).map((row) => {
    const quote = toQuote(row);
    const owner = userMap.get(quote.owner_id);
    const pct = Number(owner?.commission_pct) || 0;
    const open =
      quote.status === "client_accepted"
        ? Math.max(0, quote.net_amount - quote.paid_net_amount)
        : quote.status === "approved" || quote.status === "pending_review"
          ? quote.net_amount
          : 0;
    return {
      ...quote,
      owner_name: owner?.name ?? "Usuario eliminado",
      owner_role: owner?.role ?? "executive",
      owner_commission_pct: pct,
      lead_name: quote.lead_id ? leadMap.get(quote.lead_id) ?? null : null,
      commission_expected: estimateCommission(open, pct),
      commission_released: releasedByRef.get(quote.folio ?? quote.id) ?? 0,
    } satisfies AdminCommercialQuote;
  });
  return { quotes, migrationPending: false };
}

/** ¿Este registro ya está en control de Zyteron (cliente decidió comprar o ya pagó)? */
export async function leadHasSale(leadId: string): Promise<boolean> {
  const { data, error } = await commercialDb()
    .from(TABLE)
    .select("id")
    .eq("lead_id", leadId)
    .in("status", ["client_accepted", "paid"])
    .limit(1);
  if (error) return false;
  return (data?.length ?? 0) > 0;
}

// -- Escritura del ejecutivo ---------------------------------------------------

export type SaveQuoteInput = {
  leadId?: string | null;
  clientName: string;
  clientCompany?: string | null;
  clientRut?: string | null;
  clientEmail: string;
  clientPhone?: string | null;
  selection: SelectionInput[];
  discountPct?: number;
  notes?: string | null;
  submit?: boolean;
};

async function nextFolio(): Promise<string> {
  const prefix = `EJ-${currentPeriod().replace("-", "")}-`;
  const { count } = await commercialDb()
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .like("folio", `${prefix}%`);
  return `${prefix}${String((count ?? 0) + 1).padStart(4, "0")}`;
}

function buildPayload(input: SaveQuoteInput, pricing: QuotePricing) {
  return {
    client_name: input.clientName.trim().slice(0, 200),
    client_company: input.clientCompany?.trim().slice(0, 200) || null,
    client_rut: input.clientRut?.trim().slice(0, 20) || null,
    client_email: input.clientEmail.trim().toLowerCase().slice(0, 160),
    client_phone: input.clientPhone?.trim().slice(0, 40) || null,
    items: {
      selection: input.selection.map((item) => ({ key: item.key, qty: item.qty })),
      lines: pricing.lines,
      requiresDiscovery: pricing.requiresDiscovery,
      monthlyTotal: pricing.monthlyTotal,
    } satisfies StoredQuoteItems,
    discount_pct: pricing.discountPct,
    subtotal_amount: pricing.subtotal,
    discount_amount: pricing.discountAmount,
    net_amount: pricing.net,
    iva_amount: pricing.iva,
    total_amount: pricing.total,
    monthly_net_amount: pricing.monthlyNet,
    notes: input.notes?.trim().slice(0, 3000) || null,
  };
}

async function notifyAdmins(quote: CommercialQuote, owner: CommercialUser, title: string, body: string) {
  await sendAdminPushNotification({
    title,
    body,
    href: "/administracion/comercial?tab=ventas",
    tag: `commercial-quote-${quote.id}`.slice(0, 64),
    kind: owner.role === "partner" ? "partner" : "executive",
    createdAt: new Date().toISOString(),
    eventId: `commercial-quote:${quote.id}:${quote.status}`,
  }).catch((error) => console.error("[commercial-quote] aviso admin fallido:", error));
}

/** Crea o actualiza una cotización del ejecutivo; con `submit` la envía a validación. */
export async function saveQuoteForOwner(
  owner: CommercialUser,
  input: SaveQuoteInput,
  quoteId?: string,
): Promise<Result<{ id: string; status: string; folio: string | null }>> {
  const name = input.clientName?.trim();
  const email = input.clientEmail?.trim();
  if (!name || name.length < 2) return { ok: false, error: "Ingresa el nombre del cliente." };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Ingresa un correo válido del cliente: es donde Zyteron enviará la cotización." };
  }

  const pricing = priceSelection(input.selection ?? [], input.discountPct ?? 0);
  if (pricing.errors.length > 0) return { ok: false, error: pricing.errors[0] };

  let leadId: string | null = null;
  if (input.leadId) {
    const lead = await getLeadByOwner(owner.id, input.leadId);
    if (!lead) return { ok: false, error: "El contacto seleccionado no pertenece a tu cartera." };
    leadId = lead.id;
  }

  const payload = buildPayload(input, pricing);
  const now = new Date().toISOString();

  if (quoteId) {
    const current = await getQuoteByOwner(owner.id, quoteId);
    if (!current) return { ok: false, error: "Cotización no encontrada." };
    if (!QUOTE_EDITABLE_STATUSES.includes(current.status)) {
      return { ok: false, error: "Esta cotización ya no se puede editar: está en manos de Zyteron o ya fue validada." };
    }
    const status = input.submit ? "pending_review" : current.status === "rejected" ? "draft" : current.status;
    const { error } = await commercialDb()
      .from(TABLE)
      .update({
        ...payload,
        lead_id: leadId,
        status,
        submitted_at: input.submit ? now : current.submitted_at,
        admin_notes: input.submit ? null : current.admin_notes,
      })
      .eq("id", quoteId)
      .eq("owner_id", owner.id);
    if (error) return { ok: false, error: friendly(error) };
    await afterSave(owner, { ...current, ...payload, status, id: quoteId } as unknown as CommercialQuote, Boolean(input.submit), false);
    return { ok: true, id: quoteId, status, folio: current.folio };
  }

  const status = input.submit ? "pending_review" : "draft";
  let folio = await nextFolio();
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const { data, error } = await commercialDb()
      .from(TABLE)
      .insert({
        ...payload,
        owner_id: owner.id,
        lead_id: leadId,
        folio,
        status,
        submitted_at: input.submit ? now : null,
      })
      .select("id")
      .single();
    if (!error && data) {
      await afterSave(owner, { ...payload, id: data.id as string, folio, status } as unknown as CommercialQuote, Boolean(input.submit), true);
      return { ok: true, id: data.id as string, status, folio };
    }
    if (error && /duplicate|unique|23505/i.test(`${error.code} ${error.message}`)) {
      folio = `${folio.slice(0, -4)}${String(Number(folio.slice(-4)) + 1).padStart(4, "0")}`;
      continue;
    }
    return { ok: false, error: friendly(error) };
  }
  return { ok: false, error: "No se pudo asignar un folio. Intenta nuevamente." };
}

async function afterSave(owner: CommercialUser, quote: CommercialQuote, submitted: boolean, created: boolean) {
  await recordAudit({
    actorType: "commercial",
    actorId: owner.id,
    actorName: owner.name,
    entity: "quote",
    entityId: quote.id,
    entityLabel: `${quote.folio ?? "Cotización"} · ${quote.client_name}`,
    action: submitted ? "submitted" : created ? "created" : "updated",
    summary: submitted
      ? `${owner.name} envió a validación la cotización ${quote.folio ?? ""} para ${quote.client_name} por ${formatCLP(quote.total_amount)}.`
      : `${owner.name} ${created ? "creó" : "actualizó"} el borrador ${quote.folio ?? ""} para ${quote.client_name}.`,
    meta: { total: quote.total_amount, net: quote.net_amount },
    ownerId: owner.id,
  });
  if (submitted) {
    await notifyAdmins(
      quote,
      owner,
      "Cotización por validar",
      `${owner.name} · ${quote.client_name} · ${formatCLP(quote.total_amount)} (IVA incl.)`,
    );
  }
}

/** Reenvía a validación un borrador u observada sin cambiar su contenido. */
export async function submitQuoteForReview(owner: CommercialUser, id: string): Promise<Result> {
  const current = await getQuoteByOwner(owner.id, id);
  if (!current) return { ok: false, error: "Cotización no encontrada." };
  if (!QUOTE_EDITABLE_STATUSES.includes(current.status)) {
    return { ok: false, error: "Esta cotización ya fue enviada." };
  }
  const { error } = await commercialDb()
    .from(TABLE)
    .update({ status: "pending_review", submitted_at: new Date().toISOString(), admin_notes: null })
    .eq("id", id)
    .eq("owner_id", owner.id);
  if (error) return { ok: false, error: friendly(error) };
  await afterSave(owner, { ...current, status: "pending_review" }, true, false);
  return { ok: true };
}

/** El ejecutivo anula su cotización mientras Zyteron no tenga el control. */
export async function cancelQuoteByOwner(owner: CommercialUser, id: string): Promise<Result> {
  const current = await getQuoteByOwner(owner.id, id);
  if (!current) return { ok: false, error: "Cotización no encontrada." };
  if (["client_accepted", "paid", "cancelled"].includes(current.status)) {
    return { ok: false, error: "Esta cotización ya está en control de Zyteron o cerrada." };
  }
  const { error } = await commercialDb().from(TABLE).update({ status: "cancelled" }).eq("id", id).eq("owner_id", owner.id);
  if (error) return { ok: false, error: friendly(error) };
  await recordAudit({
    actorType: "commercial",
    actorId: owner.id,
    actorName: owner.name,
    entity: "quote",
    entityId: id,
    entityLabel: `${current.folio ?? "Cotización"} · ${current.client_name}`,
    action: "cancelled",
    summary: `${owner.name} anuló la cotización ${current.folio ?? ""} de ${current.client_name}.`,
    ownerId: owner.id,
  });
  return { ok: true };
}

/**
 * El cliente decidió comprar. La cotización pasa a control de Zyteron y el
 * registro queda como "Ganado"; desde aquí el ejecutivo ya no lo modifica.
 */
export async function reportClientAccepted(owner: CommercialUser, id: string, note?: string | null): Promise<Result> {
  const current = await getQuoteByOwner(owner.id, id);
  if (!current) return { ok: false, error: "Cotización no encontrada." };
  if (current.status !== "approved") {
    return {
      ok: false,
      error:
        current.status === "client_accepted" || current.status === "paid"
          ? "Esta venta ya está en manos de Zyteron."
          : "Solo puedes informar la compra de una cotización ya validada por Zyteron.",
    };
  }

  const now = new Date().toISOString();
  const { error } = await commercialDb()
    .from(TABLE)
    .update({ status: "client_accepted", accepted_at: now })
    .eq("id", id)
    .eq("owner_id", owner.id)
    .eq("status", "approved");
  if (error) return { ok: false, error: friendly(error) };

  if (current.lead_id) {
    const lead = await getLeadByOwner(owner.id, current.lead_id);
    if (lead) {
      await commercialDb().from("commercial_leads").update({ commercial_status: "won", last_contact_at: now, next_follow_up_at: null }).eq("id", lead.id);
      await commercialDb().from("commercial_lead_activities").insert({
        lead_id: lead.id,
        owner_id: owner.id,
        actor_type: "commercial",
        actor_id: owner.id,
        activity_type: "status_change",
        outcome: "Cliente decidió comprar",
        notes: (note?.trim() || `El cliente aceptó la cotización ${current.folio ?? ""} por ${formatCLP(current.total_amount)}. Pasa a control de Zyteron.`).slice(0, 4000),
        from_status: lead.commercial_status,
        to_status: "won",
        occurred_at: now,
      });
    }
  }

  await recordAudit({
    actorType: "commercial",
    actorId: owner.id,
    actorName: owner.name,
    entity: "quote",
    entityId: id,
    entityLabel: `${current.folio ?? "Cotización"} · ${current.client_name}`,
    action: "client_accepted",
    summary: `${owner.name} informó que ${current.client_name} decidió comprar (${formatCLP(current.total_amount)} IVA incl.). Zyteron toma el control del cobro.`,
    meta: { total: current.total_amount, net: current.net_amount },
    ownerId: owner.id,
  });
  await notifyAdmins(
    current,
    owner,
    "Venta por cobrar",
    `${current.client_name} decidió comprar · ${formatCLP(current.total_amount)} (IVA incl.) · ${owner.name}`,
  );
  return { ok: true };
}

// -- Escritura de administración ------------------------------------------------

function toOfficialItems(quote: CommercialQuote): QuoteLineItem[] {
  return quote.items.lines
    .filter((line) => line.billing === "once")
    .map((line) => ({
      id: randomUUID(),
      description: line.name,
      detail: line.detail ?? "",
      qty: line.qty,
      unit: line.unit,
      unitPrice: line.unitPrice,
      discountPct: quote.discount_pct,
    }));
}

function recurringNote(quote: CommercialQuote): string {
  const lines = quote.items.lines.filter((line) => line.billing === "monthly");
  if (lines.length === 0) return "";
  const detail = lines
    .map((line) => `• ${line.name}: ${formatCLP(line.lineTotal)} + IVA / mes${line.qty > 1 ? ` (${line.qty} × ${formatCLP(line.unitPrice)})` : ""}`)
    .join("\n");
  return `Servicios recurrentes (no incluidos en el total de esta cotización, se facturan mensualmente):\n${detail}`;
}

/** Crea la cotización oficial (tabla `Quote`) a partir de la validada. */
async function createOfficialQuote(quote: CommercialQuote, owner: CommercialUser): Promise<{ id: string } | { error: string }> {
  const now = new Date();
  const validUntil = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
  const items = toOfficialItems(quote);
  const subtotal = quote.net_amount;
  const meta = normalizeQuoteMetaPayment({
    ...buildQuoteMeta({
      clientRut: quote.client_rut ?? undefined,
      clientContact: quote.client_name,
      quoteNumber: quote.folio ?? undefined,
      quoteDate: now.toISOString(),
      validUntil: validUntil.toISOString(),
      validityDays: "15",
      includeIva: true,
      ivaRate: IVA_RATE,
      items,
      subtotal,
      totalDescuento: quote.discount_amount,
      iva: quote.iva_amount,
      grandTotal: quote.total_amount,
      notes: [quote.notes?.trim(), recurringNote(quote)].filter(Boolean).join("\n\n") || undefined,
    }),
    source: "comercial-ejecutivo",
    commercialOwnerId: owner.id,
    commercialOwnerName: owner.name,
    commercialQuoteId: quote.id,
    commercialLeadId: quote.lead_id ?? undefined,
  });

  let clientId: string | null = null;
  try {
    clientId = await findOrCreateClientByEmail({
      name: quote.client_name,
      email: quote.client_email,
      company: quote.client_company,
      phone: quote.client_phone,
      rut: quote.client_rut,
      contactName: quote.client_name,
    });
  } catch (error) {
    console.error("[commercial-quote] no se pudo sincronizar el cliente:", error);
  }

  const { supabase } = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("Quote")
    .insert({
      id: randomUUID(),
      userId: clientId || null,
      name: quote.client_name,
      email: quote.client_email,
      phone: quote.client_phone,
      company: quote.client_company,
      message: serializeQuoteMessage(meta),
      subtotal: Math.round(quote.net_amount),
      discount: Math.round(quote.discount_amount),
      total: Math.round(quote.total_amount),
      status: "PENDING",
      createdAt: now.toISOString(),
    })
    .select("id")
    .single();
  if (error || !data) return { error: error?.message || "No se pudo crear la cotización oficial." };
  return { id: data.id as string };
}

export async function approveQuote(
  actor: Actor,
  id: string,
  adminNotes?: string | null,
): Promise<Result<{ officialQuoteId: string }>> {
  const quote = await getQuoteAny(id);
  if (!quote) return { ok: false, error: "Cotización no encontrada." };
  if (quote.status !== "pending_review") {
    return { ok: false, error: "Solo se pueden validar cotizaciones que están en validación." };
  }
  const owner = await getCommercialUserById(quote.owner_id);
  if (!owner) return { ok: false, error: "El ejecutivo de esta cotización ya no existe." };

  const official = await createOfficialQuote(quote, owner);
  if ("error" in official) return { ok: false, error: official.error };

  const now = new Date().toISOString();
  const { error } = await commercialDb()
    .from(TABLE)
    .update({
      status: "approved",
      quote_id: official.id,
      reviewed_at: now,
      reviewed_by: actor.id,
      admin_notes: adminNotes?.trim().slice(0, 3000) || null,
    })
    .eq("id", id)
    .eq("status", "pending_review");
  if (error) return { ok: false, error: friendly(error) };

  if (quote.lead_id) {
    // Una cotización validada implica un registro con potencial real.
    await commercialDb()
      .from("commercial_leads")
      .update({ validation_status: "potential", validated_at: now, validated_by: actor.id })
      .eq("id", quote.lead_id)
      .in("validation_status", ["pending", "in_review"]);
    await commercialDb()
      .from("commercial_leads")
      .update({ commercial_status: "proposal_sent" })
      .eq("id", quote.lead_id)
      .in("commercial_status", ["registered", "contacted", "follow_up", "meeting_scheduled"]);
  }

  await recordAudit({
    actorId: actor.id,
    actorName: actor.name ?? null,
    entity: "quote",
    entityId: id,
    entityLabel: `${quote.folio ?? "Cotización"} · ${quote.client_name}`,
    action: "approved",
    summary: `Se validó la cotización ${quote.folio ?? ""} de ${owner.name} para ${quote.client_name} (${formatCLP(quote.total_amount)} IVA incl.).`,
    meta: { officialQuoteId: official.id },
    ownerId: owner.id,
  });
  await notifyCommercialUser({
    ownerId: owner.id,
    kind: "success",
    title: `Cotización validada · ${quote.folio ?? ""}`.trim(),
    body: `${quote.client_name}: ya puedes presentarla. Si el cliente decide comprar, infórmalo desde Cotizaciones para que Zyteron coordine el pago.`,
    link: "/portal-comercial/cotizaciones",
  });
  return { ok: true, officialQuoteId: official.id };
}

export async function rejectQuote(actor: Actor, id: string, note: string): Promise<Result> {
  const reason = note?.trim();
  if (!reason || reason.length < 5) return { ok: false, error: "Indica qué debe corregir el ejecutivo." };
  const quote = await getQuoteAny(id);
  if (!quote) return { ok: false, error: "Cotización no encontrada." };
  if (quote.status !== "pending_review") {
    return { ok: false, error: "Solo se pueden devolver cotizaciones que están en validación." };
  }
  const { error } = await commercialDb()
    .from(TABLE)
    .update({ status: "rejected", reviewed_at: new Date().toISOString(), reviewed_by: actor.id, admin_notes: reason.slice(0, 3000) })
    .eq("id", id)
    .eq("status", "pending_review");
  if (error) return { ok: false, error: friendly(error) };
  await recordAudit({
    actorId: actor.id,
    actorName: actor.name ?? null,
    entity: "quote",
    entityId: id,
    entityLabel: `${quote.folio ?? "Cotización"} · ${quote.client_name}`,
    action: "rejected",
    summary: `Se devolvió con observaciones la cotización ${quote.folio ?? ""} de ${quote.client_name}: ${reason.slice(0, 200)}`,
    ownerId: quote.owner_id,
  });
  await notifyCommercialUser({
    ownerId: quote.owner_id,
    kind: "warning",
    title: `Cotización con observaciones · ${quote.folio ?? ""}`.trim(),
    body: reason.slice(0, 300),
    link: "/portal-comercial/cotizaciones",
  });
  return { ok: true };
}

/**
 * Valida un pago recibido del cliente. Libera la comisión del ejecutivo sobre
 * el neto efectivamente pagado (aprobada, lista para la próxima liquidación).
 */
export async function validateQuotePayment(
  actor: Actor,
  id: string,
  input: { netAmount: number; reference?: string | null; note?: string | null },
): Promise<Result<{ paidNet: number; closed: boolean; commission: number }>> {
  const quote = await getQuoteAny(id);
  if (!quote) return { ok: false, error: "Venta no encontrada." };
  if (quote.status !== "client_accepted") {
    return { ok: false, error: "Solo se validan pagos de ventas donde el cliente ya decidió comprar." };
  }
  const owner = await getCommercialUserById(quote.owner_id);
  if (!owner) return { ok: false, error: "El ejecutivo de esta venta ya no existe." };

  const pending = Math.max(0, quote.net_amount - quote.paid_net_amount);
  const amount = Math.round(Number(input.netAmount) || 0);
  if (amount <= 0) return { ok: false, error: "Ingresa el monto neto (sin IVA) validado." };
  if (amount > pending) {
    return { ok: false, error: `El monto supera el saldo neto pendiente (${formatCLP(pending)}).` };
  }

  const pct = Number(owner.commission_pct) || 0;
  const concept = `Pago validado · ${quote.folio ?? "venta"}${input.reference ? ` · ref. ${input.reference.trim().slice(0, 60)}` : ""}`;
  const commission = await createCommission(actor, {
    ownerId: owner.id,
    clientName: quote.client_name,
    projectRef: quote.folio ?? quote.id,
    concept,
    leadId: quote.lead_id,
    baseAmount: amount,
    percentage: pct,
    period: currentPeriod(),
    status: "approved",
    notes: input.note ?? null,
  });
  if (!commission.ok) return { ok: false, error: commission.error ?? "No se pudo registrar la comisión." };

  const paidNet = quote.paid_net_amount + amount;
  const closed = paidNet >= quote.net_amount;
  const now = new Date().toISOString();
  const { error } = await commercialDb()
    .from(TABLE)
    .update({
      paid_net_amount: paidNet,
      status: closed ? "paid" : "client_accepted",
      paid_at: closed ? now : null,
    })
    .eq("id", id);
  if (error) return { ok: false, error: friendly(error) };

  await recordAudit({
    actorId: actor.id,
    actorName: actor.name ?? null,
    entity: "quote",
    entityId: id,
    entityLabel: `${quote.folio ?? "Venta"} · ${quote.client_name}`,
    action: closed ? "paid" : "payment_validated",
    summary: `Pago validado de ${formatCLP(amount)} neto en ${quote.folio ?? "venta"} (${quote.client_name}). ${closed ? "Venta cerrada." : `Saldo neto pendiente: ${formatCLP(quote.net_amount - paidNet)}.`}`,
    meta: { amount, paidNet, closed, reference: input.reference ?? null },
    ownerId: owner.id,
  });
  return { ok: true, paidNet, closed, commission: Math.round((amount * pct) / 100) };
}

export async function cancelQuoteByAdmin(actor: Actor, id: string, note?: string | null): Promise<Result> {
  const quote = await getQuoteAny(id);
  if (!quote) return { ok: false, error: "Cotización no encontrada." };
  if (quote.status === "paid" || quote.status === "cancelled") {
    return { ok: false, error: "Esta cotización ya está cerrada." };
  }
  if (quote.paid_net_amount > 0) {
    return { ok: false, error: "Ya tiene pagos validados: ajusta las comisiones desde Finanzas antes de anularla." };
  }
  const { error } = await commercialDb()
    .from(TABLE)
    .update({ status: "cancelled", reviewed_at: new Date().toISOString(), reviewed_by: actor.id, admin_notes: note?.trim().slice(0, 3000) || quote.admin_notes })
    .eq("id", id);
  if (error) return { ok: false, error: friendly(error) };
  await recordAudit({
    actorId: actor.id,
    actorName: actor.name ?? null,
    entity: "quote",
    entityId: id,
    entityLabel: `${quote.folio ?? "Cotización"} · ${quote.client_name}`,
    action: "cancelled",
    summary: `Administración anuló la cotización ${quote.folio ?? ""} de ${quote.client_name}.${note ? ` Motivo: ${note.slice(0, 200)}` : ""}`,
    ownerId: quote.owner_id,
  });
  await notifyCommercialUser({
    ownerId: quote.owner_id,
    kind: "warning",
    title: `Cotización anulada · ${quote.folio ?? ""}`.trim(),
    body: note?.slice(0, 300) || "Administración anuló esta cotización.",
    link: "/portal-comercial/cotizaciones",
  });
  return { ok: true };
}
