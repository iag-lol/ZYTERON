"use client";

import { FormEvent, useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  CircleDollarSign,
  FileDown,
  FileText,
  Handshake,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { QUOTE_EDITABLE_STATUSES, QUOTE_STATUS_INFO, formatCLP } from "@/config/commercial";
import { formatDate, readJson } from "@/lib/commercial/format";
import {
  MAX_EXECUTIVE_DISCOUNT_PCT,
  QUOTE_CATALOG,
  estimateCommission,
  findCatalogItem,
  priceSelection,
  type CatalogGroup,
} from "@/lib/commercial/quote-catalog";
import {
  EmptyState,
  ErrorNote,
  GhostButton,
  InputField,
  Panel,
  Pill,
  PrimaryButton,
  SelectField,
  StatCard,
  TextareaField,
  Toast,
} from "@/components/commercial/ui";
import { cn } from "@/lib/utils";
import type { CommercialQuote } from "@/lib/commercial/quotes";

/**
 * Cotizaciones del ejecutivo. Arma propuestas SOLO con el catálogo oficial de
 * Zyteron (no se escribe ningún precio a mano), las envía a validación y, cuando
 * el cliente decide comprar, traspasa la venta a administración.
 */

type LeadOption = {
  id: string;
  name: string;
  kind: string;
  contact_name: string | null;
  rut: string | null;
  email: string | null;
  phone: string | null;
  commercial_status: string;
};

type Props = {
  initialQuotes: CommercialQuote[];
  leads: LeadOption[];
  commissionPct: number;
  initialLeadId?: string;
  migrationPending: boolean;
};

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

export function CommercialQuotes({ initialQuotes, leads, commissionPct, initialLeadId, migrationPending }: Props) {
  const [quotes, setQuotes] = useState(initialQuotes);
  const [builder, setBuilder] = useState<{ quote: CommercialQuote | null } | null>(
    initialLeadId && leads.some((lead) => lead.id === initialLeadId) ? { quote: null } : null,
  );
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "sales">("all");

  const refresh = useCallback(async () => {
    const data = await readJson(await fetch("/api/comercial/quotes", { cache: "no-store" }));
    setQuotes((data.quotes as CommercialQuote[]) ?? []);
  }, []);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  }

  async function act(quote: CommercialQuote, action: "submit" | "cancel" | "client_accepted", confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(quote.id);
    setError("");
    try {
      await readJson(
        await fetch(`/api/comercial/quotes/${quote.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }),
      );
      await refresh();
      flash(
        action === "submit"
          ? "Enviada a validación. Te avisaremos cuando Zyteron la revise."
          : action === "cancel"
            ? "Cotización anulada."
            : "Venta informada: Zyteron toma el control del cobro.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la acción.");
    } finally {
      setBusy(null);
    }
  }

  const stats = useMemo(() => {
    const open = quotes.filter((q) => ["draft", "rejected", "pending_review", "approved"].includes(q.status));
    const sales = quotes.filter((q) => ["client_accepted", "paid"].includes(q.status));
    const expected = quotes
      .filter((q) => q.status === "client_accepted")
      .reduce((sum, q) => sum + estimateCommission(q.net_amount - q.paid_net_amount, commissionPct), 0);
    const released = quotes.reduce((sum, q) => sum + estimateCommission(q.paid_net_amount, commissionPct), 0);
    const potential = quotes
      .filter((q) => q.status === "approved")
      .reduce((sum, q) => sum + estimateCommission(q.net_amount, commissionPct), 0);
    return { open: open.length, sales: sales.length, expected, released, potential };
  }, [quotes, commissionPct]);

  const visible = quotes.filter((quote) =>
    filter === "all"
      ? true
      : filter === "open"
        ? ["draft", "rejected", "pending_review", "approved"].includes(quote.status)
        : ["client_accepted", "paid"].includes(quote.status),
  );

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast} />}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Cotizaciones y ventas</h1>
          <p className="max-w-2xl text-[12.5px] leading-5 text-slate-500">
            Arma propuestas con los precios oficiales de Zyteron. Zyteron las valida antes de que las presentes; cuando
            el cliente decide comprar, la venta pasa a control de administración y tu comisión de{" "}
            <strong className="text-slate-700">{commissionPct}%</strong> se libera a medida que se validan los pagos.
          </p>
        </div>
        <PrimaryButton onClick={() => setBuilder({ quote: null })} disabled={migrationPending} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" /> Nueva cotización
        </PrimaryButton>
      </div>

      {migrationPending && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-[12.5px] leading-5 text-amber-900">
            El módulo de cotizaciones todavía no está habilitado. Avisa a administración de Zyteron para activarlo.
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Cotizaciones abiertas" value={stats.open} icon={<FileText className="h-4 w-4" />} tone="blue" hint="Borradores, en validación y validadas" />
        <StatCard label="Ventas en control de Zyteron" value={stats.sales} icon={<Handshake className="h-4 w-4" />} tone="violet" hint="El cliente ya decidió comprar" />
        <StatCard label="Comisión por liberar" value={formatCLP(stats.expected)} icon={<CircleDollarSign className="h-4 w-4" />} tone="amber" hint={`${formatCLP(stats.potential)} más si cierran las validadas`} />
        <StatCard label="Comisión liberada" value={formatCLP(stats.released)} icon={<BadgeCheck className="h-4 w-4" />} tone="emerald" hint="Pagos ya validados por Zyteron" />
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {(
          [
            ["all", "Todas"],
            ["open", "En gestión"],
            ["sales", "Ventas"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={cn(
              "shrink-0 rounded-lg px-3.5 py-2 text-[12px] font-bold transition-colors",
              filter === id ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Panel title="Sin cotizaciones" icon={<FileText className="h-4 w-4" />}>
          <EmptyState
            icon={<FileText className="h-4 w-4" />}
            title="Todavía no hay cotizaciones aquí"
            text="Crea la primera desde el botón Nueva cotización o desde la ficha de un contacto de tu cartera."
          />
        </Panel>
      ) : (
        <ul className="space-y-3">
          {visible.map((quote) => (
            <QuoteCard
              key={quote.id}
              quote={quote}
              commissionPct={commissionPct}
              busy={busy === quote.id}
              onEdit={() => setBuilder({ quote })}
              onAct={act}
            />
          ))}
        </ul>
      )}

      {builder && (
        <QuoteBuilder
          quote={builder.quote}
          leads={leads}
          commissionPct={commissionPct}
          initialLeadId={builder.quote ? undefined : initialLeadId}
          onClose={() => setBuilder(null)}
          onSaved={async (message) => {
            setBuilder(null);
            await refresh();
            flash(message);
          }}
        />
      )}
    </div>
  );
}

function QuoteCard({
  quote,
  commissionPct,
  busy,
  onEdit,
  onAct,
}: {
  quote: CommercialQuote;
  commissionPct: number;
  busy: boolean;
  onEdit: () => void;
  onAct: (quote: CommercialQuote, action: "submit" | "cancel" | "client_accepted", confirmText?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const info = QUOTE_STATUS_INFO[quote.status] ?? QUOTE_STATUS_INFO.draft;
  const editable = QUOTE_EDITABLE_STATUSES.includes(quote.status);
  const hasPdf = Boolean(quote.quote_id) && ["approved", "client_accepted", "paid"].includes(quote.status);
  const pending = Math.max(0, quote.net_amount - quote.paid_net_amount);
  const commission = estimateCommission(quote.net_amount, commissionPct);

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold text-slate-400">{quote.folio ?? "—"}</span>
            <Pill label={info.label} cls={info.cls} />
            {quote.items.requiresDiscovery && (
              <Pill label="Requiere levantamiento" cls="bg-orange-50 text-orange-700 ring-orange-200" />
            )}
          </div>
          <p className="mt-1.5 truncate text-[14px] font-extrabold text-slate-900">{quote.client_name}</p>
          <p className="truncate text-[11.5px] text-slate-500">
            {[quote.client_company, quote.client_email].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{info.description}</p>
        </div>
        <div className="shrink-0 sm:text-right">
          <p className="text-[18px] font-extrabold text-slate-900">{formatCLP(quote.total_amount)}</p>
          <p className="text-[10.5px] text-slate-500">IVA incluido · neto {formatCLP(quote.net_amount)}</p>
          {quote.monthly_net_amount > 0 && (
            <p className="text-[10.5px] text-slate-500">+ {formatCLP(quote.monthly_net_amount)} + IVA / mes</p>
          )}
          <p className="mt-1 text-[11px] font-bold text-emerald-700">Tu comisión: {formatCLP(commission)}</p>
        </div>
      </div>

      {quote.status === "rejected" && quote.admin_notes && (
        <div className="mx-4 mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5">
          <p className="text-[11px] font-bold text-rose-800">Observaciones de Zyteron</p>
          <p className="mt-0.5 whitespace-pre-line text-[12px] leading-5 text-rose-900">{quote.admin_notes}</p>
        </div>
      )}
      {quote.status === "approved" && quote.admin_notes && (
        <div className="mx-4 mb-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5">
          <p className="text-[11px] font-bold text-blue-800">Nota de Zyteron</p>
          <p className="mt-0.5 whitespace-pre-line text-[12px] leading-5 text-blue-900">{quote.admin_notes}</p>
        </div>
      )}
      {quote.status === "client_accepted" && (
        <div className="mx-4 mb-3 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-[12px] leading-5 text-violet-900">
          Zyteron coordina el pago con el cliente. Neto validado: <strong>{formatCLP(quote.paid_net_amount)}</strong> de{" "}
          <strong>{formatCLP(quote.net_amount)}</strong> · saldo {formatCLP(pending)}.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
        <button
          onClick={() => setOpen((value) => !value)}
          className="text-[11.5px] font-bold text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
        >
          {open ? "Ocultar detalle" : "Ver detalle"}
        </button>
        <span className="hidden text-[10.5px] text-slate-400 sm:inline">Creada {formatDate(quote.created_at)}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {editable && (
            <>
              <GhostButton onClick={onEdit} disabled={busy}>
                <Pencil className="h-3.5 w-3.5" /> Editar
              </GhostButton>
              <PrimaryButton
                loading={busy}
                onClick={() =>
                  onAct(quote, "submit", "¿Enviar esta cotización a Zyteron para validar? Ya no podrás editarla mientras se revisa.")
                }
              >
                {!busy && <Send className="h-3.5 w-3.5" />} Enviar a validación
              </PrimaryButton>
            </>
          )}
          {hasPdf && (
            <a
              href={`/api/comercial/quotes/${quote.id}/pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-bold text-slate-700 hover:bg-slate-50"
            >
              <FileDown className="h-3.5 w-3.5" /> PDF oficial
            </a>
          )}
          {quote.status === "approved" && (
            <PrimaryButton
              loading={busy}
              onClick={() =>
                onAct(
                  quote,
                  "client_accepted",
                  "¿Confirmas que el cliente decidió comprar? La venta pasará a control de Zyteron y no podrás modificar esta cotización ni el contacto.",
                )
              }
            >
              {!busy && <Handshake className="h-3.5 w-3.5" />} El cliente decidió comprar
            </PrimaryButton>
          )}
          {["draft", "rejected", "pending_review", "approved"].includes(quote.status) && (
            <GhostButton
              onClick={() => onAct(quote, "cancel", "¿Anular esta cotización? Esta acción no se puede deshacer.")}
              disabled={busy}
            >
              <Ban className="h-3.5 w-3.5" /> Anular
            </GhostButton>
          )}
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-100 px-4 py-3">
          <ul className="divide-y divide-slate-100">
            {quote.items.lines.map((line) => (
              <li key={line.key} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-slate-800">{line.name}</p>
                  <p className="text-[10.5px] text-slate-400">
                    {line.qty} × {formatCLP(line.unitPrice)}
                    {line.billing === "monthly" ? " + IVA / mes" : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] font-bold text-slate-700">{formatCLP(line.lineTotal)}</span>
              </li>
            ))}
          </ul>
          {quote.discount_amount > 0 && (
            <p className="mt-2 text-[11.5px] text-slate-500">
              Descuento solicitado {quote.discount_pct}%: − {formatCLP(quote.discount_amount)}
            </p>
          )}
          {quote.notes && <p className="mt-2 whitespace-pre-line text-[11.5px] text-slate-500">Notas: {quote.notes}</p>}
        </div>
      )}
    </li>
  );
}

// -- Constructor de cotización ---------------------------------------------------

type Selected = { key: string; qty: number };

function QuoteBuilder({
  quote,
  leads,
  commissionPct,
  initialLeadId,
  onClose,
  onSaved,
}: {
  quote: CommercialQuote | null;
  leads: LeadOption[];
  commissionPct: number;
  initialLeadId?: string;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const startLead = leads.find((lead) => lead.id === (quote?.lead_id ?? initialLeadId));
  const [leadId, setLeadId] = useState(startLead?.id ?? "");
  const [client, setClient] = useState({
    name: quote?.client_name ?? (startLead ? (startLead.kind === "company" ? (startLead.contact_name ?? "") : startLead.name) : ""),
    company: quote?.client_company ?? (startLead?.kind === "company" ? startLead.name : ""),
    rut: quote?.client_rut ?? startLead?.rut ?? "",
    email: quote?.client_email ?? startLead?.email ?? "",
    phone: quote?.client_phone ?? startLead?.phone ?? "",
  });
  const [selected, setSelected] = useState<Selected[]>(quote?.items.selection ?? []);
  const [discount, setDiscount] = useState(quote?.discount_pct ?? 0);
  const [notes, setNotes] = useState(quote?.notes ?? "");
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("Todos");
  const [saving, setSaving] = useState<"draft" | "submit" | null>(null);
  const [error, setError] = useState("");

  const pricing = useMemo(() => priceSelection(selected, discount), [selected, discount]);
  const commission = estimateCommission(pricing.net, commissionPct);

  const catalog = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");
    return QUOTE_CATALOG.filter(
      (item) =>
        (group === "Todos" || item.group === group) &&
        (!term || `${item.name} ${item.description} ${item.group}`.toLocaleLowerCase("es").includes(term)),
    );
  }, [search, group]);

  function pickLead(id: string) {
    setLeadId(id);
    const lead = leads.find((item) => item.id === id);
    if (!lead) return;
    setClient({
      name: lead.kind === "company" ? (lead.contact_name ?? "") : lead.name,
      company: lead.kind === "company" ? lead.name : "",
      rut: lead.rut ?? "",
      email: lead.email ?? "",
      phone: lead.phone ?? "",
    });
  }

  function add(key: string) {
    setSelected((current) => (current.some((item) => item.key === key) ? current : [...current, { key, qty: 1 }]));
  }

  function setQty(key: string, qty: number) {
    setSelected((current) =>
      current.map((item) => (item.key === key ? { ...item, qty: Math.min(500, Math.max(1, Math.floor(qty) || 1)) } : item)),
    );
  }

  async function save(submit: boolean) {
    setError("");
    if (pricing.errors.length > 0) {
      setError(pricing.errors[0]);
      return;
    }
    setSaving(submit ? "submit" : "draft");
    try {
      const body = {
        leadId: leadId || null,
        clientName: client.name,
        clientCompany: client.company,
        clientRut: client.rut,
        clientEmail: client.email,
        clientPhone: client.phone,
        selection: selected,
        discountPct: discount,
        notes,
        submit,
      };
      await readJson(
        await fetch(quote ? `/api/comercial/quotes/${quote.id}` : "/api/comercial/quotes", {
          method: quote ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      await onSaved(submit ? "Cotización enviada a validación." : "Borrador guardado.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar la cotización.");
    } finally {
      setSaving(null);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void save(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={onSubmit}
        className="flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-[16px] font-extrabold text-slate-900">
              {quote ? `Editar cotización ${quote.folio ?? ""}` : "Nueva cotización"}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              Elige servicios del catálogo oficial. Los precios son netos (sin IVA) y los fija Zyteron.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid flex-1 gap-0 overflow-y-auto lg:grid-cols-[1.35fr_1fr] lg:overflow-hidden">
          {/* Izquierda: cliente y catálogo */}
          <div className="space-y-5 p-4 sm:p-5 lg:overflow-y-auto">
            <section className="space-y-3">
              <h3 className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">1 · Cliente</h3>
              <SelectField label="Contacto de tu cartera (opcional)" value={leadId} onChange={(event) => pickLead(event.target.value)}>
                <option value="">Sin contacto asociado</option>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name}
                  </option>
                ))}
              </SelectField>
              <div className="grid gap-3 sm:grid-cols-2">
                <InputField label="Nombre de quien recibe la cotización" required value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} maxLength={200} />
                <InputField label="Empresa" value={client.company} onChange={(e) => setClient({ ...client, company: e.target.value })} maxLength={200} />
                <InputField label="Correo del cliente" type="email" required value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} hint="Zyteron enviará aquí la cotización oficial." />
                <InputField label="Teléfono / WhatsApp" value={client.phone} onChange={(e) => setClient({ ...client, phone: e.target.value })} maxLength={40} />
                <InputField label="RUT (para facturar)" value={client.rut} onChange={(e) => setClient({ ...client, rut: e.target.value })} maxLength={20} placeholder="12.345.678-9" />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">2 · Catálogo de Zyteron</h3>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar plan, módulo o servicio…"
                    aria-label="Buscar en el catálogo"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-base outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:text-[13px]"
                  />
                </label>
                <select
                  value={group}
                  onChange={(event) => setGroup(event.target.value as (typeof GROUPS)[number])}
                  aria-label="Filtrar por categoría"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-700 outline-none focus:border-blue-400 sm:text-[13px]"
                >
                  {GROUPS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
              <ul className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200">
                {catalog.length === 0 && <li className="px-4 py-8 text-center text-[12.5px] text-slate-400">Sin resultados para esa búsqueda.</li>}
                {catalog.map((item) => {
                  const isSelected = selected.some((entry) => entry.key === item.key);
                  return (
                    <li key={item.key} className="flex items-start gap-3 px-3 py-2.5 sm:px-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-bold text-slate-800">{item.name}</p>
                        <p className="line-clamp-2 text-[11px] leading-4 text-slate-500">{item.description}</p>
                        <p className="mt-0.5 text-[10.5px] font-semibold text-slate-400">
                          {item.group}
                          {item.deadline ? ` · ${item.deadline}` : ""}
                          {item.requiresDiscovery ? " · requiere levantamiento" : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[12.5px] font-extrabold text-slate-800">
                          {item.fleet ? "Por vehículo" : `${item.isFrom ? "Desde " : ""}${formatCLP(item.amount)}`}
                        </p>
                        <p className="text-[10px] text-slate-400">{item.billing === "monthly" ? "+ IVA / mes" : "+ IVA"}</p>
                        <button
                          type="button"
                          onClick={() => add(item.key)}
                          disabled={isSelected}
                          className="mt-1 inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {isSelected ? "Agregado" : (<><Plus className="h-3 w-3" /> Agregar</>)}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* Derecha: resumen */}
          <aside className="space-y-4 border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <h3 className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">3 · Tu cotización</h3>
            {selected.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-[12.5px] text-slate-400">
                Agrega servicios desde el catálogo para ver el cálculo.
              </p>
            ) : (
              <ul className="space-y-2">
                {selected.map((entry) => {
                  const item = findCatalogItem(entry.key);
                  if (!item) return null;
                  return (
                    <li key={entry.key} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12.5px] font-bold text-slate-800">{item.name}</p>
                        <button
                          type="button"
                          onClick={() => setSelected((current) => current.filter((x) => x.key !== entry.key))}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Quitar ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-slate-200">
                          <button type="button" onClick={() => setQty(entry.key, entry.qty - 1)} className="px-2 py-1.5 text-slate-500 hover:bg-slate-50" aria-label="Menos">
                            <Minus className="h-3 w-3" />
                          </button>
                          <input
                            value={entry.qty}
                            onChange={(event) => setQty(entry.key, Number(event.target.value))}
                            inputMode="numeric"
                            aria-label={`Cantidad de ${item.name}`}
                            className="w-12 border-x border-slate-200 py-1 text-center text-base font-bold outline-none sm:text-[12px]"
                          />
                          <button type="button" onClick={() => setQty(entry.key, entry.qty + 1)} className="px-2 py-1.5 text-slate-500 hover:bg-slate-50" aria-label="Más">
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-[10.5px] text-slate-400">{item.fleet ? "vehículos" : "unidades"}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <SelectField
              label="Descuento solicitado"
              value={String(discount)}
              onChange={(event) => setDiscount(Number(event.target.value))}
              hint={`Máximo ${MAX_EXECUTIVE_DISCOUNT_PCT}%. Zyteron decide al validar; aplica solo a pagos únicos.`}
            >
              {[0, 2.5, 5, 7.5, 10].map((value) => (
                <option key={value} value={value}>
                  {value === 0 ? "Sin descuento" : `${value}%`}
                </option>
              ))}
            </SelectField>

            <TextareaField
              label="Notas para Zyteron / el cliente"
              rows={3}
              maxLength={3000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Alcance acordado, plazos, condiciones especiales…"
            />

            <dl className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4 text-[12.5px]">
              <Row label="Subtotal neto" value={formatCLP(pricing.subtotal)} />
              {pricing.discountAmount > 0 && <Row label={`Descuento ${pricing.discountPct}%`} value={`− ${formatCLP(pricing.discountAmount)}`} />}
              <Row label="IVA 19%" value={formatCLP(pricing.iva)} />
              <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[15px] font-extrabold text-slate-900">
                <dt>Total a pagar</dt>
                <dd>{formatCLP(pricing.total)}</dd>
              </div>
              {pricing.monthlyNet > 0 && (
                <Row label="Mensualidad (IVA incl.)" value={`${formatCLP(pricing.monthlyTotal)} / mes`} />
              )}
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">
                <dt className="font-bold">Tu comisión ({commissionPct}%)</dt>
                <dd className="font-extrabold">{formatCLP(commission)}</dd>
              </div>
            </dl>

            {pricing.requiresDiscovery && (
              <p className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-[11.5px] leading-5 text-orange-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Incluye un proyecto corporativo: Zyteron confirmará el valor final tras el levantamiento funcional.
              </p>
            )}
            {pricing.errors.length > 0 && selected.length > 0 && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-800">{pricing.errors[0]}</p>
            )}
            {error && <ErrorNote>{error}</ErrorNote>}
          </aside>
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:px-5">
          <GhostButton type="button" onClick={onClose} disabled={saving !== null}>
            Cancelar
          </GhostButton>
          <GhostButton type="button" onClick={() => void save(false)} disabled={saving !== null}>
            {saving === "draft" && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Guardar borrador
          </GhostButton>
          <PrimaryButton loading={saving === "submit"} disabled={saving !== null}>
            {saving !== "submit" && <Send className="h-4 w-4" />} Guardar y enviar a validación
          </PrimaryButton>
        </footer>
      </form>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-slate-600">
      <dt>{label}</dt>
      <dd className="font-semibold text-slate-800">{value}</dd>
    </div>
  );
}
