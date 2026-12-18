import { NextResponse } from "next/server";
import { z } from "zod";
import {
  cancelQuoteByOwner,
  getQuoteByOwner,
  reportClientAccepted,
  saveQuoteForOwner,
  submitQuoteForReview,
} from "@/lib/commercial/quotes";
import { getCommercialUserForApi } from "@/lib/commercial/session";
import { quoteInputSchema } from "../route";
import { zodMessageEs } from "@/lib/commercial/zod-es";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const user = await getCommercialUserForApi();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  const { id } = await ctx.params;
  const quote = await getQuoteByOwner(user.id, id);
  if (!quote) return NextResponse.json({ error: "Cotización no encontrada." }, { status: 404 });
  return NextResponse.json({ quote });
}

/** Edita el contenido de una cotización editable (borrador u observada). */
export async function PUT(req: Request, ctx: Ctx) {
  const user = await getCommercialUserForApi();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  const { id } = await ctx.params;
  const parsed = quoteInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: zodMessageEs(parsed.error, "Datos inválidos.") }, { status: 400 });
  }
  const result = await saveQuoteForOwner(user, { ...parsed.data, leadId: parsed.data.leadId || null }, id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, id: result.id, status: result.status, folio: result.folio });
}

const actionSchema = z.object({
  action: z.enum(["submit", "cancel", "client_accepted"]),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

/** Acciones de estado del ejecutivo: enviar a validación, anular o informar la compra. */
export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getCommercialUserForApi();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  const { id } = await ctx.params;
  const parsed = actionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Acción inválida." }, { status: 400 });

  const result =
    parsed.data.action === "submit"
      ? await submitQuoteForReview(user, id)
      : parsed.data.action === "cancel"
        ? await cancelQuoteByOwner(user, id)
        : await reportClientAccepted(user, id, parsed.data.note || null);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
