import { NextResponse } from "next/server";
import { requirePortalAdminApiSession } from "@/lib/auth/portal-admin-api";
import { getQuoteById, updateRowsWithFallback } from "@/lib/admin/repository";
import { isQuoteRequestMeta, serializeQuoteRequestMeta } from "@/lib/quote-requests";
import { recordCommercialEvent } from "@/lib/commercial/funnel";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePortalAdminApiSession();
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const redirect = new URL(`/admin/cotizaciones/${encodeURIComponent(id)}`, request.url);
  try {
    const form = await request.formData();
    const event = form.get("event");
    if (event !== "qualify_lead" && event !== "close_convert_lead")
      throw new Error("Evento inválido");
    const quote = await getQuoteById(id);
    if (!quote || !isQuoteRequestMeta(quote.meta)) throw new Error("Solicitud no encontrada");
    const commercialFunnel = recordCommercialEvent(quote.meta.commercialFunnel || {}, {
      event,
      serviceFit: form.get("serviceFit") === "on",
      needConfirmed: form.get("needConfirmed") === "on",
      viable: form.get("viable") === "on",
      nextStepAgreed: form.get("nextStepAgreed") === "on",
      saleConfirmed: form.get("saleConfirmed") === "on",
      agreedValue: Number(form.get("agreedValue")),
    });
    await updateRowsWithFallback(
      "Quote",
      {
        message: serializeQuoteRequestMeta({
          ...quote.meta,
          commercialFunnel,
          ...(event === "close_convert_lead" ? { requestStage: "CERRADA" as const } : {}),
        }),
        ...(event === "close_convert_lead" ? { status: "WON" } : {}),
      },
      { id },
    );
    redirect.searchParams.set("funnel_saved", "1");
  } catch {
    redirect.searchParams.set("funnel_error", "1");
  }
  return NextResponse.redirect(redirect, { status: 303 });
}
