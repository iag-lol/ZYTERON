import { recordAudit } from "@/lib/commercial/audit";
import { commercialDb, getCommercialUserById } from "@/lib/commercial/store";

/**
 * Verificación administrativa del ejecutivo: identidad (cédula vs. datos de la
 * ficha) y cuenta bancaria (titular y RUT coinciden con la persona). Se exige
 * antes de transferir una liquidación. Si el ejecutivo cambia sus datos
 * bancarios, la verificación de la cuenta se invalida sola.
 *
 * Vive en su propia tabla (`commercial_user_checks`) para no tocar las
 * consultas existentes de `commercial_users`. Si la migración no se aplicó, las
 * lecturas devuelven "sin verificar" en lugar de romper la ficha.
 */

export type CommercialUserChecks = {
  owner_id: string;
  identity_verified_at: string | null;
  identity_verified_by: string | null;
  identity_note: string | null;
  bank_verified_at: string | null;
  bank_verified_by: string | null;
  bank_note: string | null;
};

const TABLE = "commercial_user_checks";
const COLS =
  "owner_id,identity_verified_at,identity_verified_by,identity_note,bank_verified_at,bank_verified_by,bank_note";

export const EMPTY_CHECKS = (ownerId: string): CommercialUserChecks => ({
  owner_id: ownerId,
  identity_verified_at: null,
  identity_verified_by: null,
  identity_note: null,
  bank_verified_at: null,
  bank_verified_by: null,
  bank_note: null,
});

export async function getUserChecks(ownerId: string): Promise<CommercialUserChecks> {
  const { data, error } = await commercialDb().from(TABLE).select(COLS).eq("owner_id", ownerId).maybeSingle();
  if (error || !data) return EMPTY_CHECKS(ownerId);
  return data as CommercialUserChecks;
}

export async function listUserChecks(): Promise<Map<string, CommercialUserChecks>> {
  const { data, error } = await commercialDb().from(TABLE).select(COLS);
  const map = new Map<string, CommercialUserChecks>();
  if (error) return map;
  for (const row of (data as CommercialUserChecks[]) ?? []) map.set(row.owner_id, row);
  return map;
}

export async function setUserCheck(
  actor: { id: string; name?: string | null },
  ownerId: string,
  type: "identity" | "bank",
  verified: boolean,
  note?: string | null,
): Promise<{ ok: boolean; error?: string }> {
  const owner = await getCommercialUserById(ownerId);
  if (!owner) return { ok: false, error: "Usuario no encontrado." };

  if (verified && type === "bank" && !(owner.bank_name && owner.bank_account_number && owner.bank_account_holder && owner.bank_account_rut)) {
    return {
      ok: false,
      error: "Faltan datos bancarios (banco, número, titular y RUT del titular) para poder verificarlos.",
    };
  }

  const now = new Date().toISOString();
  const patch =
    type === "identity"
      ? {
          identity_verified_at: verified ? now : null,
          identity_verified_by: verified ? actor.id : null,
          identity_note: note?.trim().slice(0, 500) || null,
        }
      : {
          bank_verified_at: verified ? now : null,
          bank_verified_by: verified ? actor.id : null,
          bank_note: note?.trim().slice(0, 500) || null,
        };

  const { error } = await commercialDb()
    .from(TABLE)
    .upsert({ owner_id: ownerId, ...patch }, { onConflict: "owner_id" });
  if (error) {
    const missing = /42P01|PGRST205|does not exist|schema cache/i.test(`${error.code} ${error.message}`);
    return {
      ok: false,
      error: missing
        ? "Falta aplicar supabase/commercial_sales_flow.sql en la base de datos."
        : error.message,
    };
  }

  const label = type === "identity" ? "identidad" : "cuenta bancaria";
  await recordAudit({
    actorId: actor.id,
    actorName: actor.name ?? null,
    entity: "user",
    entityId: ownerId,
    entityLabel: owner.name,
    action: verified ? "check_verified" : "check_cleared",
    summary: `${verified ? "Se verificó" : "Se quitó la verificación de"} la ${label} de ${owner.name}.`,
    ownerId,
  });
  return { ok: true };
}

/** Quita la verificación bancaria cuando cambian los datos de la cuenta. */
export async function invalidateBankCheck(ownerId: string, actorLabel: string): Promise<void> {
  const current = await getUserChecks(ownerId);
  if (!current.bank_verified_at) return;
  await commercialDb()
    .from(TABLE)
    .upsert(
      { owner_id: ownerId, bank_verified_at: null, bank_verified_by: null, bank_note: `Datos modificados por ${actorLabel}: requiere nueva verificación.` },
      { onConflict: "owner_id" },
    );
}

export const BANK_FIELDS = [
  "bank_name",
  "bank_account_type",
  "bank_account_number",
  "bank_account_holder",
  "bank_account_rut",
] as const;
