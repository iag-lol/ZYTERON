import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePortalAdminApiSession } from "@/lib/auth/portal-admin-api";
import {
  approveQuote,
  cancelQuoteByAdmin,
  rejectQuote,
  validateQuotePayment,
} from "@/lib/commercial/quotes";
import { zodMessageEs } from "@/lib/commercial/zod-es";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), note: z.string().trim().max(3000).optional().or(z.literal("")) }),
  z.object({ action: z.literal("reject"), note: z.string().trim().min(5, "Indica qué debe corregir el ejecutivo.").max(3000) }),
  z.object({
    action: z.literal("payment"),
    netAmount: z.number().int().min(1, "Ingresa el monto neto validado."),
    reference: z.string().trim().max(120).optional().or(z.literal("")),
    note: z.string().trim().max(2000).optional().or(z.literal("")),
  }),
  z.object({ action: z.literal("cancel"), note: z.string().trim().max(3000).optional().or(z.literal("")) }),
]);

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requirePortalAdminApiSession();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: zodMessageEs(parsed.error, "Datos inválidos.") }, { status: 400 });
  }
  const actor = { id: "session" in auth ? auth.session.user.id : "legacy-admin" };
  const data = parsed.data;

  if (data.action === "approve") {
    const result = await approveQuote(actor, id, data.note || null);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ ok: true, officialQuoteId: result.officialQuoteId });
  }
  if (data.action === "reject") {
    const result = await rejectQuote(actor, id, data.note);
    return result.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: result.error }, { status: 400 });
  }
  if (data.action === "payment") {
    const result = await validateQuotePayment(actor, id, {
      netAmount: data.netAmount,
      reference: data.reference || null,
      note: data.note || null,
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ ok: true, paidNet: result.paidNet, closed: result.closed, commission: result.commission });
  }
  const result = await cancelQuoteByAdmin(actor, id, data.note || null);
  return result.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: result.error }, { status: 400 });
}
