import { CalculatorRequest } from "@/components/forms/calculator-request";
import { decodeSelection } from "@/lib/commercial/calculator";
import { siteConfig } from "@/config/site";
import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { buildWebPageJsonLd, createPageMetadata } from "@/lib/seo";
import { CommercialQuoteBuilder } from "@/components/forms/commercial-quote-builder";
import { ContactLeadForm } from "@/components/forms/contact-lead-form";
import { PLAN_PRICE_AMOUNTS, clp } from "@/config/pricing";
import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";

const BASIC_WEB_PRICE = clp(PLAN_PRICE_AMOUNTS["web-basica"]);

export const metadata: Metadata = createPageMetadata({
  title: "Cotizar desarrollo web y software a medida en Chile",
  description: PUBLIC_PRICES_VISIBLE
    ? `Solicita una propuesta para tu web, software o automatización en Chile. Si necesitas una web de presentación, compara planes desde ${BASIC_WEB_PRICE} + IVA o calcula una referencia.`
    : "Solicita una cotización sin costo para tu web, software o automatización en Chile. Cuéntanos tu proyecto y te enviamos una propuesta con alcance, plazos y condiciones.",
  path: "/cotizador",
});

export default async function CotizadorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { config } = await searchParams;
  if (PUBLIC_PRICES_VISIBLE && typeof config === "string" && decodeSelection(config))
    return <CalculatorRequest config={config} key={config} />;
  return (
    <main className="bg-white">
      <JsonLd
        id="cotizador-webpage-schema"
        data={buildWebPageJsonLd({
          path: "/cotizador",
          title: "Cotización de desarrollo web y software a medida",
          description: PUBLIC_PRICES_VISIBLE
            ? "Calculadora de referencia, paquetes web y solicitud de propuesta personalizada para empresas en Chile."
            : "Solicitud de cotización personalizada de desarrollo web y software a medida para empresas en Chile.",
          breadcrumbs: [
            { name: "Inicio", path: "/" },
            { name: "Cotizador", path: "/cotizador" },
          ],
        })}
      />

      <section className="bg-hero-pattern commercial-intro relative overflow-hidden border-b border-slate-200 py-8 sm:py-12">
        <Container className="space-y-5 text-center">
          {PUBLIC_PRICES_VISIBLE && config !== undefined && (
            <p role="alert" className="rounded-xl bg-amber-50 p-3 text-amber-900">
              No pudimos recuperar esa selección.{" "}
              <Link className="underline" href="/calculadora-precio-pagina-web#calculadora">
                Volver a calcular
              </Link>
            </p>
          )}
          <div className="badge-blue mx-auto w-fit">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            Cotización web y proyectos a medida
          </div>
          <h1 className="text-4xl leading-tight font-extrabold text-slate-900 sm:text-5xl">
            Cotiza tu web, software o automatización en Chile
          </h1>
          <p className="mx-auto max-w-3xl text-base text-slate-600 sm:text-lg">
            {PUBLIC_PRICES_VISIBLE
              ? `Una web de presentación de una página parte desde ${BASIC_WEB_PRICE} + IVA. Estima el presupuesto según lo que necesitas o solicita una propuesta con alcance y condiciones para tu proyecto.`
              : "Cuéntanos qué necesitas y te enviamos una propuesta a tu medida, con alcance, plazos y condiciones claras. La cotización es gratuita y sin compromiso."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {PUBLIC_PRICES_VISIBLE ? (
              <>
                <Button asChild className="bg-blue-700 font-bold text-white hover:bg-blue-800">
                  <Link href="/calculadora-precio-pagina-web">Calcular mi precio</Link>
                </Button>
                <Button asChild variant="outline" className="font-semibold">
                  <Link href="#solicitud">Cotización a medida</Link>
                </Button>
              </>
            ) : (
              <Button asChild className="bg-blue-700 font-bold text-white hover:bg-blue-800">
                <Link href="#solicitud">Solicitar cotización</Link>
              </Button>
            )}
            <a
              href={
                siteConfig.social.whatsapp +
                "?text=" +
                encodeURIComponent("Hola Zyteron, necesito orientación para cotizar mi proyecto.")
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white"
            >
              Hablar por WhatsApp
            </a>
          </div>
        </Container>
      </section>

      <section className="py-7">
        <Container className="space-y-8">
          <div id="solicitud" className="scroll-mt-28 space-y-5">
            <div className="max-w-3xl space-y-2">
              <h2 className="text-2xl font-extrabold text-slate-900">
                Solicita una propuesta para tu proyecto
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Para una web con requisitos propios, software, automatización o soporte, completa el
                formulario con tu necesidad. La propuesta se define según el alcance.
              </p>
            </div>
            {PUBLIC_PRICES_VISIBLE ? <CommercialQuoteBuilder /> : <ContactLeadForm />}
          </div>
          {PUBLIC_PRICES_VISIBLE ? (
            <div className="manual-custom">
              <h2>¿Prefieres configurar un paquete web?</h2>
              <p>
                Revisa un plan web, catálogo o ecommerce con adicionales, alcance y plazo. Este
                recorrido solicita tus datos de contacto para guardar la cotización antes de
                configurar el paquete.
              </p>
              <Link href="/cotizador/manual" className="design-button">
                Configurar y guardar mi cotización
              </Link>
            </div>
          ) : null}
          <div className="manual-custom">
            <h2>¿Tu proyecto es una plataforma de rifas o sorteos?</h2>
            <p>
              Cotiza una plataforma de stickers digitales con números únicos, panel propio y sorteos
              verificables para campañas autorizadas.
            </p>
            <Link href="/desarrollo-web-rifas-sorteos#cotizar" className="design-button">
              Cotizar rifas y sorteos
            </Link>
          </div>
        </Container>
      </section>
    </main>
  );
}
