import { requireCommercialUser } from "@/lib/commercial/session";
import { listLeadsByOwner } from "@/lib/commercial/store";
import { listQuotesByOwnerWithStatus } from "@/lib/commercial/quotes";
import { CommercialQuotes } from "@/components/commercial/commercial-quotes";

export const dynamic = "force-dynamic";

export default async function CotizacionesPage({
  searchParams,
}: {
  searchParams?: Promise<{ lead?: string }>;
}) {
  const user = await requireCommercialUser();
  const query = await searchParams;
  const [{ quotes, migrationPending }, leads] = await Promise.all([
    listQuotesByOwnerWithStatus(user.id),
    listLeadsByOwner(user.id),
  ]);

  return (
    <CommercialQuotes
      initialQuotes={quotes}
      migrationPending={migrationPending}
      commissionPct={Number(user.commission_pct) || 0}
      initialLeadId={query?.lead}
      leads={leads
        .filter((lead) => lead.commercial_status !== "lost")
        .map((lead) => ({
          id: lead.id,
          name: lead.name,
          kind: lead.kind,
          contact_name: lead.contact_name,
          rut: lead.rut,
          email: lead.email,
          phone: lead.phone,
          commercial_status: lead.commercial_status,
        }))}
    />
  );
}
