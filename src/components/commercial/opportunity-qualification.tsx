import { type CommercialFunnel } from "@/lib/commercial/funnel";
import { displayChileDate } from "@/lib/becas/campaign-status";

export function OpportunityQualification({
  id,
  funnel,
  contact = false,
}: {
  id: string;
  funnel: CommercialFunnel;
  contact?: boolean;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-900">
      <h2 className="font-bold">Calificación y venta de la solicitud</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Registra la revisión comercial y la aceptación real. Los clics, el envío de formulario y una
        estimación no confirman una venta.
      </p>
      <form
        action={`/admin/${contact ? "contactos" : "cotizaciones"}/${id}/calificacion`}
        method="post"
        className="mt-4 space-y-3"
      >
        {!funnel.qualifiedAt ? (
          <>
            <input type="hidden" name="event" value="qualify_lead" />
            {[
              ["serviceFit", "La necesidad corresponde a un servicio de Zyteron"],
              ["needConfirmed", "La necesidad fue confirmada con el contacto"],
              ["viable", "Presupuesto, alcance y plazo son viables"],
              ["nextStepAgreed", "Existe un siguiente paso acordado"],
            ].map(([name, label]) => (
              <label key={name} className="flex items-start gap-3 text-sm">
                <input name={name} type="checkbox" required className="mt-1 h-4 w-4" />
                <span>{label}</span>
              </label>
            ))}
            <button
              className="min-h-11 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white"
              type="submit"
            >
              Registrar oportunidad calificada
            </button>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-emerald-800">
              Calificada el {displayChileDate(funnel.qualifiedAt)}
            </p>
            {funnel.convertedAt ? (
              <p className="text-sm">
                Aceptación registrada el {displayChileDate(funnel.convertedAt)} por $
                {funnel.agreedValue?.toLocaleString("es-CL")} CLP netos. El cobro se comprueba en el
                módulo financiero.
              </p>
            ) : (
              <>
                <input type="hidden" name="event" value="close_convert_lead" />
                <label className="block text-sm font-semibold">
                  Importe neto aceptado (CLP)
                  <input
                    className="mt-2 block min-h-11 w-full rounded-lg border border-slate-300 px-3"
                    name="agreedValue"
                    type="number"
                    required
                    min="1"
                    step="1"
                  />
                </label>
                <label className="flex items-start gap-3 text-sm">
                  <input name="saleConfirmed" type="checkbox" required className="mt-1 h-4 w-4" />
                  <span>El cliente aceptó la propuesta y el importe indicado.</span>
                </label>
                <button
                  className="min-h-11 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white"
                  type="submit"
                >
                  Registrar aceptación comercial
                </button>
              </>
            )}
          </>
        )}
      </form>
      <p className="mt-4 text-xs leading-5 text-slate-600">
        Registro interno vinculado a la solicitud. La exportación analítica usa un identificador
        opaco y excluye los datos del contacto.
      </p>
    </section>
  );
}
