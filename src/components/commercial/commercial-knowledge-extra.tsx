"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarClock,
  Calculator,
  CheckCircle2,
  CircleHelp,
  Copy,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Presentation,
  Search,
  Truck,
} from "lucide-react";
import { formatCLP } from "@/config/commercial";
import {
  FLEET_HARDWARE_AMOUNTS,
  FLEET_PLATFORM_MAINTENANCE,
  FLEET_TIERS,
  PLAN_CATALOG,
  PRICING_NOTE,
} from "@/config/pricing";
import {
  TEMPLATE_VARIABLES,
  emailTemplates,
  meetingAgenda,
  pitch30,
  presentationAssets,
  presentationChecklist,
  presentationFormats,
  pricingFaq,
  whatsappTemplates,
  type MessageTemplate,
} from "@/content/commercial-templates";
import { QUOTE_CATALOG, type CatalogGroup } from "@/lib/commercial/quote-catalog";
import { DataItem, InputField, Panel, Pill } from "@/components/commercial/ui";
import { cn } from "@/lib/utils";

/** Pestañas ampliadas del Centro de conocimiento: precios completos, plantillas y presentación. */

const GROUPS: Array<"Todos" | CatalogGroup> = [
  "Todos",
  "Páginas y tiendas",
  "Sistemas web",
  "Plataformas corporativas",
  "Adicionales",
  "Inteligencia artificial",
  "Mantención mensual",
  "Servicios mensuales",
  "Flotas y GPS",
];

// -- Lista de precios completa ---------------------------------------------------

export function PricesTab({ commissionPct }: { commissionPct: number }) {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("Todos");
  const [net, setNet] = useState("1000000");

  const items = useMemo(() => {
    const term = normalize(search);
    return QUOTE_CATALOG.filter(
      (item) =>
        (group === "Todos" || item.group === group) &&
        (!term || normalize(`${item.name} ${item.description} ${item.group}`).includes(term)),
    );
  }, [search, group]);

  const netValue = Math.max(0, Math.round(Number(net) || 0));
  const commission = Math.round((netValue * commissionPct) / 100);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[11.5px] leading-5 text-slate-500 shadow-sm">
        <strong className="text-slate-700">Cómo usar esta lista:</strong> {PRICING_NOTE} Para presentar un valor
        formal al cliente, crea la cotización en <Link href="/portal-comercial/cotizaciones" className="font-bold text-blue-700 underline">Cotizaciones</Link>:
        usa estos mismos precios y Zyteron la valida.
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Todo lo que Zyteron vende"
          description={`${QUOTE_CATALOG.length} ítems con su precio neto vigente.`}
          icon={<FileText className="h-4 w-4" />}
          padded={false}
        >
          <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar un servicio o precio…"
                aria-label="Buscar en la lista de precios"
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-base outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:text-[13px]"
              />
            </label>
            <select
              value={group}
              onChange={(event) => setGroup(event.target.value as (typeof GROUPS)[number])}
              aria-label="Filtrar por categoría"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-base outline-none focus:border-blue-400 sm:text-[13px]"
            >
              {GROUPS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <ul className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
            {items.length === 0 && <li className="px-5 py-10 text-center text-[12.5px] text-slate-400">Sin resultados.</li>}
            {items.map((item) => {
              const plan = item.key.startsWith("plan:") ? PLAN_CATALOG.find((p) => `plan:${p.id}` === item.key) : undefined;
              return (
                <li key={item.key} className="px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-extrabold text-slate-900">{item.name}</p>
                      <p className="mt-0.5 text-[11.5px] leading-5 text-slate-500">{item.description}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-slate-400">
                        <span>{item.group}</span>
                        {item.deadline && <span>· Plazo: {item.deadline}</span>}
                        {item.requiresDiscovery && <Pill label="Requiere levantamiento" cls="bg-orange-50 text-orange-700 ring-orange-200" />}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[13px] font-extrabold text-blue-700">
                        {item.fleet ? "Por vehículo" : `${item.isFrom ? "Desde " : ""}${formatCLP(item.amount)}`}
                      </p>
                      <p className="text-[10px] text-slate-400">{item.billing === "monthly" ? "+ IVA / mes" : "+ IVA"}</p>
                    </div>
                  </div>
                  {plan && (
                    <details className="mt-2 group">
                      <summary className="cursor-pointer text-[11px] font-bold text-slate-500 marker:hidden hover:text-blue-700">
                        Qué incluye ({plan.features.length})
                      </summary>
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        <strong>Para quién:</strong> {plan.audience}
                      </p>
                      <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex gap-1.5 text-[11.5px] leading-4 text-slate-600">
                            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" /> {feature}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>

        <div className="space-y-5">
          <Panel title="¿Cuánto gano?" description={`Tu comisión vigente es ${commissionPct}% sobre el neto cobrado.`} icon={<Calculator className="h-4 w-4" />}>
            <InputField
              label="Venta neta (sin IVA)"
              type="number"
              min={0}
              inputMode="numeric"
              value={net}
              onChange={(event) => setNet(event.target.value)}
              hint="La comisión se calcula sobre lo efectivamente pagado, sin IVA."
            />
            <dl className="mt-3 grid grid-cols-2 gap-3">
              <DataItem label="Tu comisión bruta" value={formatCLP(commission)} />
              <DataItem label="Porcentaje" value={`${commissionPct}%`} />
            </dl>
            <p className="mt-3 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-500">
              Sobre la comisión bruta se aplica la retención de honorarios al emitir tu liquidación mensual. Se
              descuentan de la base los servicios de terceros, dominios, hosting y consumo de IA.
            </p>
          </Panel>

          <Panel title="Flotas con GPS" description="Se cotiza por cantidad de vehículos." icon={<Truck className="h-4 w-4" />} padded={false}>
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-2">Tramo</th>
                  <th className="px-2 py-2">Vehículos</th>
                  <th className="px-4 py-2 text-right">Por vehículo/mes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {FLEET_TIERS.map((tier) => (
                  <tr key={tier.id}>
                    <td className="px-4 py-2 font-bold text-slate-800">{tier.label}</td>
                    <td className="px-2 py-2 text-slate-500">{tier.max ? `${tier.min}–${tier.max}` : `${tier.min}+`}</td>
                    <td className="px-4 py-2 text-right font-bold text-slate-800">{formatCLP(tier.perVehicle)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="space-y-1 border-t border-slate-100 px-4 py-3 text-[11.5px] text-slate-600">
              <li>GPS configurado: {formatCLP(FLEET_HARDWARE_AMOUNTS.gps)} + IVA por vehículo</li>
              <li>Instalación: {formatCLP(FLEET_HARDWARE_AMOUNTS.installation)} + IVA por vehículo</li>
              <li>Mantención de la plataforma: {formatCLP(FLEET_PLATFORM_MAINTENANCE)} + IVA / mes (fija por cliente)</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Panel title="Preguntas frecuentes sobre precios y condiciones" description="Respuestas oficiales: úsalas tal cual." icon={<CircleHelp className="h-4 w-4" />} padded={false}>
        <div className="divide-y divide-slate-100">
          {pricingFaq.map((item) => (
            <details key={item.question} className="group px-5 py-3.5">
              <summary className="cursor-pointer list-none text-[12.5px] font-bold text-slate-800 marker:hidden group-open:text-blue-700">
                {item.question}
              </summary>
              <p className="mt-2 text-[12.5px] leading-5 text-slate-600">{item.answer}</p>
            </details>
          ))}
        </div>
      </Panel>
    </div>
  );
}

// -- Correos y mensajes -------------------------------------------------------------

export function TemplatesTab({
  executiveName,
  executivePhone,
}: {
  executiveName: string;
  executivePhone: string;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [channel, setChannel] = useState<"correo" | "whatsapp">("correo");
  const [copied, setCopied] = useState<string | null>(null);

  const list = channel === "correo" ? emailTemplates : whatsappTemplates;

  function fill(text: string) {
    const merged: Record<string, string> = {
      ...Object.fromEntries(
        TEMPLATE_VARIABLES.map((variable) => [variable.key, values[variable.key]?.trim() || `[${variable.label}]`]),
      ),
      ejecutivo: executiveName,
      telefono: executivePhone || "[tu teléfono]",
    };
    return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => merged[key] ?? `{{${key}}}`);
  }

  async function copy(id: string, text: string) {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(id);
    window.setTimeout(() => setCopied(null), 2200);
  }

  return (
    <div className="space-y-5">
      <Panel title="Completa los datos del cliente" description="Los textos de abajo se rellenan solos." icon={<Mail className="h-4 w-4" />}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {TEMPLATE_VARIABLES.map((variable) => (
            <InputField
              key={variable.key}
              label={variable.label}
              placeholder={variable.placeholder}
              value={values[variable.key] ?? ""}
              onChange={(event) => setValues((current) => ({ ...current, [variable.key]: event.target.value }))}
            />
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-5 text-slate-500">
          Adapta el tono, pero no cambies las condiciones: no prometas descuentos, plazos ni posicionamiento en Google,
          y nunca pidas pagos a cuentas personales.
        </p>
      </Panel>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {(
          [
            ["correo", "Correos", Mail],
            ["whatsapp", "WhatsApp", MessageCircle],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setChannel(id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-[12px] font-bold transition-colors",
              channel === id ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
            )}
          >
            <Icon className="h-4 w-4" /> {label} ({id === "correo" ? emailTemplates.length : whatsappTemplates.length})
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {list.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            subject={template.subject ? fill(template.subject) : undefined}
            body={fill(template.body)}
            copied={copied}
            onCopy={copy}
          />
        ))}
      </div>
    </div>
  );
}

function TemplateCard({
  template,
  subject,
  body,
  copied,
  onCopy,
}: {
  template: MessageTemplate;
  subject?: string;
  body: string;
  copied: string | null;
  onCopy: (id: string, text: string) => void;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-4 py-3">
        <p className="text-[13.5px] font-extrabold text-slate-900">{template.title}</p>
        <p className="mt-0.5 flex items-start gap-1.5 text-[11.5px] leading-4 text-slate-500">
          <CalendarClock className="mt-0.5 h-3 w-3 shrink-0" /> {template.when}
        </p>
      </header>
      <div className="flex-1 space-y-2 p-4">
        {subject && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-slate-700">
            <span className="font-bold text-slate-500">Asunto: </span>
            {subject}
          </p>
        )}
        <pre className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 font-sans text-[12px] leading-5 text-slate-700">
          {body}
        </pre>
        {template.tip && (
          <p className="rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-[11.5px] leading-5 text-blue-900">
            <strong>Consejo:</strong> {template.tip}
          </p>
        )}
      </div>
      <footer className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
        <button
          onClick={() => onCopy(`${template.id}-body`, body)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[11.5px] font-bold text-white hover:bg-blue-700"
        >
          <Copy className="h-3.5 w-3.5" /> {copied === `${template.id}-body` ? "¡Copiado!" : "Copiar mensaje"}
        </button>
        {subject && (
          <button
            onClick={() => onCopy(`${template.id}-subject`, subject)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-bold text-slate-600 hover:bg-slate-50"
          >
            <Copy className="h-3.5 w-3.5" /> {copied === `${template.id}-subject` ? "¡Copiado!" : "Copiar asunto"}
          </button>
        )}
      </footer>
    </article>
  );
}

// -- Presentación -----------------------------------------------------------------

export function PresentationTab() {
  return (
    <div className="space-y-5">
      <Panel title={pitch30.title} description="Apréndelo con tus palabras, sin cambiar el fondo." icon={<Presentation className="h-4 w-4" />}>
        <blockquote className="rounded-xl border-l-4 border-blue-500 bg-blue-50/60 p-4 text-[13px] leading-6 text-slate-700">
          {pitch30.script}
        </blockquote>
        <ul className="mt-3 space-y-1.5">
          {pitch30.rules.map((rule) => (
            <li key={rule} className="flex gap-2 text-[12.5px] leading-5 text-slate-600">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> {rule}
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.2fr]">
        <Panel title="Agenda de una reunión de 20 minutos" description="Estructura base para cualquier primera reunión." icon={<CalendarClock className="h-4 w-4" />}>
          <ol className="space-y-3">
            {meetingAgenda.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-extrabold text-white">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[12.5px] font-extrabold text-slate-900">
                    {step.title} <span className="font-semibold text-slate-400">· {step.minutes} min</span>
                  </p>
                  <p className="text-[12px] leading-5 text-slate-600">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Formatos de presentación" description="Elige el formato según el cliente." icon={<Presentation className="h-4 w-4" />} padded={false}>
          <div className="divide-y divide-slate-100">
            {presentationFormats.map((format) => (
              <article key={format.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-extrabold text-slate-900">{format.title}</p>
                  <Pill label={format.duration} cls="bg-slate-100 text-slate-600 ring-slate-200" />
                </div>
                <p className="mt-0.5 text-[11.5px] text-slate-500">
                  <strong>Ideal para:</strong> {format.best}
                </p>
                <ul className="mt-2 space-y-1">
                  {format.outline.map((line) => (
                    <li key={line} className="flex gap-2 text-[12px] leading-5 text-slate-600">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-blue-500" /> {line}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Antes de presentar" description="Revisa esta lista cada vez." icon={<CheckCircle2 className="h-4 w-4" />}>
          <ul className="space-y-2">
            {presentationChecklist.map((item) => (
              <li key={item} className="flex gap-2.5 text-[12.5px] leading-5 text-slate-600">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {item}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Material para mostrar al cliente" description="Páginas públicas de Zyteron." icon={<ExternalLink className="h-4 w-4" />} padded={false}>
          <ul className="divide-y divide-slate-100">
            {presentationAssets.map((asset) => (
              <li key={asset.href}>
                <Link
                  href={asset.href}
                  target="_blank"
                  className="flex items-start justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                >
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-bold text-slate-800">{asset.label}</span>
                    <span className="block text-[11.5px] text-slate-500">{asset.use}</span>
                  </span>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("es");
}
