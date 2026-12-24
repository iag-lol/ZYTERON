import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { QUOTE_REQUEST_PATH } from "@/config/price-visibility";
import { siteConfig } from "@/config/site";

/**
 * Bloque de la portada que reemplaza al selector de planes con precios
 * (`home-preview.tsx`) mientras los precios estén ocultos. Reutiliza los estilos
 * de esa sección para mantener el mismo aspecto.
 */
const WHATSAPP_URL = `${siteConfig.social.whatsapp}?text=${encodeURIComponent(
  "Hola Zyteron, quiero solicitar una cotización para mi proyecto.",
)}`;

const STEPS = [
  { title: "Cuéntanos tu proyecto", text: "Qué necesitas, para quién y en qué plazo." },
  { title: "Recibe tu propuesta", text: "Alcance, entregables, plazos y condiciones por escrito." },
  { title: "Decide con tranquilidad", text: "Sin compromiso. Ajustamos la propuesta hasta que calce." },
];

export function HomeQuoteRequest() {
  return (
    <section className="manual-home" id="cotizar">
      <div className="site-container mx-auto">
        <div className="manual-home-intro">
          <p className="eyebrow">Tu proyecto, con un alcance claro</p>
          <h2>
            Cuéntanos qué necesitas.
            <br />
            <span>Te enviamos una propuesta.</span>
          </h2>
          <p>
            Cada proyecto es distinto. Revisamos tu caso y te entregamos una cotización a tu medida,
            con entregables, plazos y condiciones claras antes de contratar.
          </p>
          <div className="manual-assurances">
            <span>
              <Check size={16} /> Cotización gratuita
            </span>
            <span>
              <Check size={16} /> Alcance por escrito
            </span>
            <span>
              <Check size={16} /> Sin suscripciones automáticas
            </span>
          </div>
        </div>
        <div className="manual-home-card">
          <p className="eyebrow">Solicitar cotización</p>
          <ol className="mt-5 space-y-5">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full border border-slate-300 text-[13px] font-medium text-slate-700"
                >
                  {index + 1}
                </span>
                <span>
                  <strong className="block text-[15px] font-semibold text-slate-900">
                    {step.title}
                  </strong>
                  <span className="text-sm text-slate-600">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-7 flex flex-col gap-3">
            <Link className="design-button" href={QUOTE_REQUEST_PATH}>
              Solicitar cotización <ArrowRight size={18} />
            </Link>
            <a className="text-link" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              O escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
