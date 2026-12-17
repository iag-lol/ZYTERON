import { requireCommercialUser } from "@/lib/commercial/session";
import { CommercialKnowledge } from "@/components/commercial/commercial-knowledge";

export const dynamic = "force-dynamic";

export default async function CentroConocimientoPage() {
  const user = await requireCommercialUser();
  return (
    <CommercialKnowledge
      executiveName={user.name}
      executivePhone={user.phone ?? ""}
      commissionPct={Number(user.commission_pct) || 0}
    />
  );
}
