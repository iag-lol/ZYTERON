import { NextResponse } from "next/server";
import { requirePortalAdminApiSession } from "@/lib/auth/portal-admin-api";
import { getWebFunnelReport } from "@/lib/commercial/funnel-report";

export async function GET() {
  const auth = await requirePortalAdminApiSession();
  if (auth.error) return auth.error;
  try {
    return NextResponse.json(await getWebFunnelReport(), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": "attachment; filename=zyteron-embudo-web.json",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "No fue posible consultar los registros comerciales." },
      { status: 503 },
    );
  }
}
