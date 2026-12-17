import { NextResponse } from "next/server";
import { generateQuotePdf } from "@/lib/admin/quote-pdf";
import { getQuoteById } from "@/lib/admin/repository";
import { getQuoteByOwner } from "@/lib/commercial/quotes";
import { getCommercialUserForApi } from "@/lib/commercial/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PDF oficial de una cotización YA validada, solo para el ejecutivo que la creó. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCommercialUserForApi();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  const { id } = await ctx.params;

  const mine = await getQuoteByOwner(user.id, id);
  if (!mine) return NextResponse.json({ error: "Cotización no encontrada." }, { status: 404 });
  if (!mine.quote_id || !["approved", "client_accepted", "paid"].includes(mine.status)) {
    return NextResponse.json(
      { error: "El PDF estará disponible cuando Zyteron valide la cotización." },
      { status: 409 },
    );
  }

  const quote = await getQuoteById(mine.quote_id);
  if (!quote) return NextResponse.json({ error: "Cotización oficial no encontrada." }, { status: 404 });

  const bytes = await generateQuotePdf({
    quoteId: quote.id,
    clientName: quote.name || "Cliente",
    clientEmail: quote.email || null,
    clientPhone: quote.phone || null,
    clientCompany: quote.company || null,
    status: quote.status || "PENDING",
    createdAt: quote.createdAt || null,
    meta: quote.meta,
  });
  const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${quote.displayNumber}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
