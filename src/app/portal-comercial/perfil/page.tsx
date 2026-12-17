import { requireCommercialUser } from "@/lib/commercial/session";
import { listAuditLog } from "@/lib/commercial/audit";
import { getUserChecks } from "@/lib/commercial/checks";
import { CommercialProfile } from "@/components/commercial/commercial-profile";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const user = await requireCommercialUser();
  const [audit, checks] = await Promise.all([
    listAuditLog({ ownerId: user.id, limit: 40 }),
    getUserChecks(user.id),
  ]);
  return (
    <CommercialProfile
      user={{ ...user, commission_pct: Number(user.commission_pct) || 0 }}
      verified={{ identity: Boolean(checks.identity_verified_at), bank: Boolean(checks.bank_verified_at) }}
      audit={audit.map((entry) => ({
        id: entry.id,
        actor_type: entry.actor_type,
        action: entry.action,
        summary: entry.summary,
        created_at: entry.created_at,
      }))}
    />
  );
}
