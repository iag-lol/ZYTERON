import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { ContactLeadForm } from "@/components/forms/contact-lead-form";
import { Mail, MapPin, Clock, FileText, PhoneCall } from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { siteConfig } from "@/config/site";
import { buildWebPageJsonLd, createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Conversemos sobre tu proyecto digital en Chile",
  description:
    "Solicita orientación para software, gestión de personas y flotas, ecommerce, catálogos, sitios web o integraciones. Define tu proyecto con Zyteron en Chile.",
  path: "/contacto",
});

const WHATSAPP_URL = `${siteConfig.social.whatsapp}?text=Hola%20ZYTERON%2C%20quiero%20solicitar%20una%20cotizaci%C3%B3n%20formal.`;

const contactInfo = [
  {
    icon: <WhatsAppIcon className="h-5 w-5" />,
    label: "WhatsApp comercial",
    value: siteConfig.contact.phoneDisplay,
    sub: "Canal rápido para orientación y solicitudes comerciales",
    href: WHATSAPP_URL,
    classes: "border-[#25d366]/30 bg-[#25d366]/5 hover:bg-[#25d366]/10",
    iconClasses: "bg-[#25d366]/10 text-[#18a34d]",
    external: true,
  },
  {
    icon: <PhoneCall className="h-5 w-5" />,
    label: "Llamadas comerciales",
    value: siteConfig.contact.phoneDisplay,
    sub: "Atención telefónica directa en horario laboral",
    href: `tel:${siteConfig.contact.phone}`,
    classes: "border-sky-200 bg-sky-50 hover:bg-sky-100/70",
    iconClasses: "bg-sky-100 text-sky-700",
    external: false,
  },
  {
    icon: <Mail className="h-5 w-5" />,
    label: "Correo",
    value: siteConfig.contact.email,
    sub: "Atención comercial y coordinación",
    href: `mailto:${siteConfig.contact.email}`,
    classes: "border-blue-200 bg-blue-50 hover:bg-blue-100/70",
    iconClasses: "bg-blue-100 text-blue-700",
    external: false,
  },
  {
    icon: <MapPin className="h-5 w-5" />,
    label: "Oficina",
    value: siteConfig.address.display,
    sub: "Reuniones presenciales con coordinación previa · Atención a todo Chile",
    href: "https://www.google.com/maps/search/?api=1&query=Antonio+Bellet+193%2C+Providencia%2C+Santiago%2C+Chile",
    classes: "border-violet-200 bg-violet-50 hover:bg-violet-100/70",
    iconClasses: "bg-violet-100 text-violet-700",
    external: true,
  },
  {
    icon: <Clock className="h-5 w-5" />,
    label: "Horario comercial",
    value: siteConfig.business.hoursDisplay,
    sub: "Respuesta dentro de horario laboral",
    href: null,
    classes: "border-amber-200 bg-amber-50",
    iconClasses: "bg-amber-100 text-amber-700",
    external: false,
  },
];

export default function ContactoPage() {
  return (
    <main className="bg-white">
      <JsonLd
        id="contacto-page-schema"
        data={buildWebPageJsonLd({
          path: "/contacto",
          title: "Conversemos sobre tu proyecto digital en Chile",
          description:
            "Página de contacto para solicitudes de cotización de empresas, pymes y emprendedores en Chile.",
          pageType: "ContactPage",
          breadcrumbs: [
            { name: "Inicio", path: "/" },
            { name: "Contacto", path: "/contacto" },
          ],
        })}
      />
      <section className="bg-hero-pattern commercial-intro relative overflow-hidden border-b border-slate-200 py-6 sm:py-10">
        <Container className="space-y-5 text-center">
          <div className="badge-blue mx-auto w-fit">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            Contacto comercial
          </div>
          <h1 className="text-4xl leading-tight font-extrabold text-slate-900 sm:text-5xl">
            Cuéntanos qué necesita tu empresa
          </h1>
          <p className="mx-auto max-w-3xl text-base text-slate-600 sm:text-lg">
            Solicita una propuesta sin compromiso. Puedes escribirnos directamente o dejar tu
            consulta aquí.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <a
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon className="h-5 w-5" />
              WhatsApp
            </a>
            <a
              href="#formulario"
              className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white"
            >
              Pedir propuesta
            </a>
          </div>
        </Container>
      </section>

      <section className="section-alt py-6 sm:py-10">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-7">
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-slate-900">Canales de contacto</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Elige el canal que prefieras. Si tu solicitud es urgente, recomendamos WhatsApp.
              </p>
              <p className="text-sm leading-relaxed text-slate-600">
                Atendemos empresas, pymes y emprendedores de Santiago y la Región Metropolitana
                desde nuestra oficina en Providencia, y al resto de Chile mediante atención remota.
              </p>
              <p className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm leading-relaxed text-slate-700">
                Responderemos con una orientación clara según el tipo de proyecto y necesidad de tu
                negocio.
              </p>
            </div>

            <div className="space-y-3">
              {contactInfo.map((c) => (
                <div key={c.label}>
                  {c.href ? (
                    <a
                      href={c.href}
                      target={c.external ? "_blank" : undefined}
                      rel={c.external ? "noopener noreferrer" : undefined}
                      className={`contact-channel flex items-center gap-4 rounded-xl border p-4 transition-all`}
                    >
                      <div className={`contact-channel-icon shrink-0 rounded-lg p-2`}>{c.icon}</div>
                      <div>
                        <p className="mb-0.5 text-xs text-slate-600">{c.label}</p>
                        <p className="text-sm font-bold text-slate-900">{c.value}</p>
                        <p className="text-xs text-slate-600">{c.sub}</p>
                      </div>
                    </a>
                  ) : (
                    <div
                      className={`contact-channel flex items-center gap-4 rounded-xl border p-4`}
                    >
                      <div className={`contact-channel-icon shrink-0 rounded-lg p-2`}>{c.icon}</div>
                      <div>
                        <p className="mb-0.5 text-xs text-slate-600">{c.label}</p>
                        <p className="text-sm font-bold text-slate-900">{c.value}</p>
                        <p className="text-xs text-slate-600">{c.sub}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileText className="h-4 w-4 text-blue-700" />
                Antes de iniciar
              </p>
              <div className="mt-2 space-y-1 text-sm text-slate-600">
                <p>Cotización formal según requerimiento.</p>
                <p>Definición de alcance y condiciones por escrito.</p>
                <p>Atención a empresas, pymes y emprendedores.</p>
              </div>
            </div>
          </div>

          <div id="formulario" className="order-first min-w-0 scroll-mt-24 lg:order-last">
            <ContactLeadForm />
          </div>
        </Container>
      </section>
    </main>
  );
}
