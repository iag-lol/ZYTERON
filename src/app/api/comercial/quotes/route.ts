import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_EXECUTIVE_DISCOUNT_PCT, MAX_QTY } from "@/lib/commercial/quote-catalog";
import { listQuotesByOwner, saveQuoteForOwner } from "@/lib/commercial/quotes";
import { getCommercialUserForApi } from "@/lib/commercial/session";
import { zodMessageEs } from "@/lib/commercial/zod-es";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const quoteInputSchema = z.object({
  leadId: z.string().uuid().optional().or(z.literal("")).or(z.null()),
  clientName: z.string().trim().min(2, "Ingresa el nombre del cliente.").max(200),
  clientCompany: z.string().trim().max(200).optional().or(z.literal("")),
  clientRut: z.string().trim().max(20).optional().or(z.literal("")),
  clientEmail: z.string().trim().email("Ingresa un correo válido del cliente.").max(160),
  clientPhone: z.string().trim().max(40).optional().or(z.literal("")),
  selection: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(120),
        qty: z.number().int().min(1).max(MAX_QTY),
      }),
    )
    .min(1, "Agrega al menos un servicio del catálogo.")
    .max(40, "Una cotización admite hasta 40 ítems."),
  discountPct: z.number().min(0).max(MAX_EXECUTIVE_DISCOUNT_PCT).optional(),
  notes: z.string().trim().max(3000).optional().or(z.literal("")),
  submit: z.boolean().optional(),
});

export async function GET() {
  const user = await getCommercialUserForApi();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  return NextResponse.json({ quotes: await listQuotesByOwner(user.id) });
}

export async function POST(req: Request) {
  const user = await getCommercialUserForApi();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  const parsed = quoteInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: zodMessageEs(parsed.error, "Datos inválidos.") }, { status: 400 });
  }
  const result = await saveQuoteForOwner(user, { ...parsed.data, leadId: parsed.data.leadId || null });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, id: result.id, status: result.status, folio: result.folio });
}
