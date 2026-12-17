import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseContactLeadDetails } from "@/lib/admin/contact-lead";
import { parseQuoteRequestMeta } from "@/lib/quote-requests";
import { commercialEvents, type CommercialFunnel } from "./funnel";
import { serviceLineFor } from "./request-context";

type Row = { id: string; message: string; createdAt: string; source?: string };
export async function getWebFunnelReport(now = new Date()) {
  const { supabase } = createSupabaseServerClient();
  const since = new Date(now.getTime() - 90 * 86400000).toISOString();
  const [leads, quotes] = await Promise.all([
    supabase
      .from("Lead")
      .select("id,message,createdAt,source")
      .eq("source", "CONTACTO_WEB")
      .gte("createdAt", since)
      .order("createdAt", { ascending: false })
      .limit(1000),
    supabase
      .from("Quote")
      .select("id,message,createdAt")
      .gte("createdAt", since)
      .order("createdAt", { ascending: false })
      .limit(1000),
  ]);
  if (leads.error || quotes.error) throw new Error("No se pudo consultar el embudo comercial.");
  const receipts: {
    id: string;
    createdAt: string;
    projectType: string;
    funnel: CommercialFunnel;
    proposal: boolean;
    notificationFailed: boolean;
  }[] = [];
  for (const row of (leads.data || []) as Row[]) {
    const details = parseContactLeadDetails(row.message);
    receipts.push({
      id: row.id,
      createdAt: row.createdAt,
      projectType: details.projectType || details.service || "",
      funnel: details.commercialFunnel || {},
      proposal: false,
      notificationFailed: details.notificationStatus === "failed",
    });
  }
  for (const row of (quotes.data || []) as Row[]) {
    const meta = parseQuoteRequestMeta(row.message);
    if (!meta) continue;
    receipts.push({
      id: row.id,
      createdAt: row.createdAt,
      projectType: meta.projectType || "",
      funnel: meta.commercialFunnel || {},
      proposal: ["EN_PROPUESTA", "CERRADA"].includes(meta.requestStage || ""),
      notificationFailed: meta.emailStatus === "failed" || meta.whatsappStatus === "failed",
    });
  }
  const events = receipts.flatMap((r) => commercialEvents(r.id, r.projectType, r.funnel));
  const periods = [7, 28].flatMap((days) => {
    const end = new Date(`${now.toISOString().slice(0, 10)}T00:00:00Z`).getTime();
    const start = end - days * 86400000;
    return ["web_ecommerce", "sistemas_automatizacion", "soporte", "sin_definir"].map((line) => {
      const cohort = receipts.filter(
        (r) =>
          serviceLineFor(r.projectType) === line &&
          Date.parse(r.createdAt) >= start &&
          Date.parse(r.createdAt) < end,
      );
      return {
        days,
        service_line: line,
        received: cohort.length,
        qualified: cohort.filter((r) => r.funnel.qualifiedAt).length,
        proposals: cohort.filter((r) => r.proposal).length,
        sales: cohort.filter((r) => r.funnel.convertedAt).length,
        agreedValue: cohort.reduce(
          (sum, r) => sum + (r.funnel.convertedAt ? r.funnel.agreedValue || 0 : 0),
          0,
        ),
        notificationFailures: cohort.filter((r) => r.notificationFailed).length,
      };
    });
  });
  return {
    generatedAt: now.toISOString(),
    windowStart: since,
    timezone: "UTC",
    truncated: (leads.data?.length || 0) >= 1000 || (quotes.data?.length || 0) >= 1000,
    periods,
    events,
  };
}
