import { NextResponse } from "next/server";
import { requirePortalAdminApiSession } from "@/lib/auth/portal-admin-api";
import { getLeadForWorkflow } from "@/lib/admin/contact-workflow";
import { updateRowsWithFallback } from "@/lib/admin/repository";
import { serializeContactLeadDetails } from "@/lib/admin/contact-lead";
import { recordCommercialEvent } from "@/lib/commercial/funnel";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePortalAdminApiSession();
  if (auth.error) return auth.error;
  const { id } = await context.params;
  const redirect = new URL("/admin/contactos", request.url);
  try {
    const form = await request.formData();
    const event = form.get("event");
    if (event !== "qualify_lead" && event !== "close_convert_lead")
      throw new Error("Evento inválido");
    const lead = await getLeadForWorkflow(id);
    if (!lead || lead.source !== "CONTACTO_WEB") throw new Error("Contacto no encontrado");
    const commercialFunnel = recordCommercialEvent(lead.details.commercialFunnel || {}, {
      event,
      serviceFit: form.get("serviceFit") === "on",
      needConfirmed: form.get("needConfirmed") === "on",
      viable: form.get("viable") === "on",
      nextStepAgreed: form.get("nextStepAgreed") === "on",
      saleConfirmed: form.get("saleConfirmed") === "on",
      agreedValue: Number(form.get("agreedValue")),
    });
    await updateRowsWithFallback(
      "Lead",
      { message: serializeContactLeadDetails({ ...lead.details, commercialFunnel }) },
      { id },
    );
    redirect.searchParams.set("funnel_saved", "1");
  } catch {
    redirect.searchParams.set("funnel_error", "1");
  }
  return NextResponse.redirect(redirect, { status: 303 });
}
