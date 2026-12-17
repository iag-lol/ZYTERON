import Link from "next/link";
import { getWebFunnelReport } from "@/lib/commercial/funnel-report";
import { displayChileDate, displayChileTime } from "@/lib/becas/campaign-status";

export default async function WebMeasurementPage() {
  let report: Awaited<ReturnType<typeof getWebFunnelReport>>;
  try {
    report = await getWebFunnelReport();
  } catch {
    return (
      <div>
        <h1 className="text-2xl font-bold">Medición comercial de la web</h1>
        <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-5 text-amber-900">
          No fue posible leer los registros comerciales. Verifica la conexión de datos; la falta de
          acceso no equivale a cero solicitudes.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Medición comercial de la web</h1>
      <p className="text-sm leading-7 text-slate-600">
        Cohortes de solicitudes recibidas en los últimos 7 y 28 días completos (UTC), con su estado
        comercial actual. Contactos y solicitudes del cotizador se cuentan una vez, sin sumar sus
        copias administrativas. Actualización: {displayChileDate(report.generatedAt)}{" "}
        {displayChileTime(report.generatedAt)}.
      </p>
      {report.truncated && (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">
          Muestra limitada a 1.000 registros por origen en 90 días. Exporta el histórico completo
          antes de comparar tasas o totales.
        </p>
      )}
      <div
        tabIndex={0}
        role="region"
        aria-label="Embudo por recorrido"
        className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
      >
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {[
                "Cohorte",
                "Recorrido",
                "Solicitudes",
                "Calificadas",
                "Propuestas¹",
                "Ventas aceptadas",
                "Valor neto acordado",
                "Avisos fallidos",
              ].map((label) => (
                <th key={label} className="border-b p-4 whitespace-nowrap">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.periods.map((row) => (
              <tr key={`${row.days}-${row.service_line}`}>
                <th className="border-b p-4">{row.days} días</th>
                <td className="border-b p-4">{row.service_line}</td>
                {[
                  row.received,
                  row.qualified,
                  row.proposals,
                  row.sales,
                  `$${row.agreedValue.toLocaleString("es-CL")}`,
                  row.notificationFailures,
                ].map((cell, i) => (
                  <td key={i} className="border-b p-4">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm leading-7 text-slate-600">
        ¹ Propuestas corresponde al cotizador. Los avisos fallidos incluyen el correo de contactos y
        el correo o WhatsApp del cotizador. Las ventas requieren registro manual de aceptación e
        importe; no representan dinero cobrado. El margen, la atribución asistida, las sesiones
        elegibles, el abandono por paso y los clics orgánicos necesitan las fuentes financieras y de
        analítica correspondientes. No se calculan tasas con denominadores ausentes.
      </p>
      <p className="text-sm leading-7 text-slate-600">
        Calificación: ajuste al servicio, necesidad confirmada, viabilidad y siguiente paso
        acordado. El estado «Interesado» por sí solo no califica una oportunidad. Revisar
        semanalmente; comparar grupos y volúmenes absolutos. Anotaciones previas: 23-09-2026 y
        02-11-2026; rediseño local: 08-11-2026, pendiente de fecha de publicación.
      </p>
      <nav className="flex flex-wrap gap-5 text-sm font-bold text-blue-700">
        <Link href="/admin/contactos">Calificar contactos</Link>
        <Link href="/admin/cotizaciones">Revisar cotizaciones</Link>
        <a href="/admin/medicion-web/exportar">Exportar eventos sin datos personales</a>
      </nav>
    </div>
  );
}
