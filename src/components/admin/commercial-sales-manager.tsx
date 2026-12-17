"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  CheckCircle2,
  CircleDollarSign,
  ExternalLink,
  FileText,
  Handshake,
  Loader2,
  MessageSquareWarning,
  X,
} from "lucide-react";
import { QUOTE_STATUS_INFO, ROLE_INFO, formatCLP } from "@/config/commercial";
import { formatDate, readJson } from "@/lib/commercial/format";
import {
  EmptyState,
  ErrorNote,
  GhostButton,
  InputField,
  Panel,
  Pill,
  PrimaryButton,
  StatCard,
  TextareaField,
  Toast,
} from "@/components/commercial/ui";
import { cn } from "@/lib/utils";
import type { AdminCommercialQuote } from "@/lib/commercial/quotes";

/**
 * Cotizaciones y ventas del equipo comercial, desde la mirada de administración
 * (jefatura de ventas y gerencia): validar lo que los ejecutivos cotizan, tomar
 * el control cuando el cliente decide comprar y validar los pagos, que es lo
 * único que libera la comisión.
 */

type Tab = "review" | "presented" | "sales" | "paid" | "all";

const TABS: Array<{ id: Tab; label: string; statuses: string[] | null }> = [
  { id: "review", label: "Por validar", statuses: ["pending_review"] },
  { id: "presented", label: "Presentadas", statuses: ["approved", "rejected"] },
  { id: "sales", label: "Ventas por cobrar", statuses: ["client_accepted"] },
  { id: "paid", label: "Pagadas", statuses: ["paid"] },
  { id: "all", label: "Todas", statuses: null },
];

type Dialog =
  | { kind: "approve" | "reject" | "cancel"; quote: AdminCommercialQuote }
  | { kind: "payment"; quote: AdminCommercialQuote }
  | null;

export function CommercialSalesManager() {
  const [quotes, setQuotes] = useState<AdminCommercialQuote[]>([]);
  const [migrationPending, setMigrationPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("review");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState("");
  const [initialTabSet, setInitialTabSet] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await readJson(await fetch("/api/admin/comercial/quotes", { cache: "no-store" }));
      setQuotes((data.quotes as AdminCommercialQuote[]) ?? []);
      setMigrationPending(Boolean(data.migrationPending));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar las cotizaciones.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Abre directamente la bandeja que tiene trabajo pendiente.
  useEffect(() => {
    if (initialTabSet || loading) return;
    setInitialTabSet(true);
    if (quotes.some((q) => q.status === "pending_review")) setTab("review");
    else if (quotes.some((q) => q.status === "client_accepted")) setTab("sales");
    else setTab("all");
  }, [loading, quotes, initialTabSet]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 4000);
  }

  const counts = useMemo(() => {
    const result: Record<Tab, number> = { review: 0, presented: 0, sales: 0, paid: 0, all: quotes.length };
    for (const item of TABS) {
      if (item.statuses) result[item.id] = quotes.filter((q) => item.statuses!.includes(q.status)).length;
    }
    return result;
  }, [quotes]);

  const totals = useMemo(() => {
    const toCollectNet = quotes
      .filter((q) => q.status === "client_accepted")
      .reduce((sum, q) => sum + Math.max(0, q.net_amount - q.paid_net_amount), 0);
    const futureCommission = quotes
      .filter((q) => q.status === "client_accepted")
      .reduce((sum, q) => sum + q.commission_expected, 0);
    const released = quotes.reduce((sum, q) => sum + q.commission_released, 0);
    return { toCollectNet, futureCommission, released };
  }, [quotes]);

  const active = TABS.find((item) => item.id === tab)!;
  const visible = active.statuses ? quotes.filter((q) => active.statuses!.includes(q.status)) : quotes;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-[13px] text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin" /> Cargando cotizaciones…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {toast && <Toast message={toast} />}

      {migrationPending && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div className="text-[12.5px] leading-5 text-rose-900">
            <p className="font-extrabold">Falta activar el módulo de cotizaciones y ventas</p>
            <p>
              Ejecuta el archivo <code className="rounded bg-white/70 px-1 font-mono">supabase/commercial_sales_flow.sql</code>{" "}
              en Supabase → SQL Editor. Mientras tanto los ejecutivos no pueden crear cotizaciones.
            </p>
          </div>
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Por validar" value={counts.review} icon={<FileText className="h-4 w-4" />} tone={counts.review > 0 ? "amber" : "slate"} hint="Cotizaciones esperando tu revisión" />
        <StatCard label="Ventas por cobrar" value={counts.sales} icon={<Handshake className="h-4 w-4" />} tone="violet" hint={`${formatCLP(totals.toCollectNet)} neto pendiente`} />
        <StatCard label="Comisión futura" value={formatCLP(totals.futureCommission)} icon={<CircleDollarSign className="h-4 w-4" />} tone="blue" hint="Sobre los pagos que aún no validas" />
        <StatCard label="Comisión liberada" value={formatCLP(totals.released)} icon={<BadgeCheck className="h-4 w-4" />} tone="emerald" hint="Aprobada tras validar pagos" />
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {TABS.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-[12px] font-bold transition-colors",
              tab === item.id ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
            )}
          >
            {item.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px]",
                tab === item.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
              )}
            >
              {counts[item.id]}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Panel title="Sin registros" icon={<FileText className="h-4 w-4" />}>
          <EmptyState
            icon={<FileText className="h-4 w-4" />}
            title="No hay cotizaciones en esta bandeja"
            text="Cuando los ejecutivos envíen cotizaciones o informen compras, aparecerán aquí."
          />
        </Panel>
      ) : (
        <ul className="space-y-3">
          {visible.map((quote) => (
            <SaleCard key={quote.id} quote={quote} onDialog={setDialog} />
          ))}
        </ul>
      )}

      {dialog && (
        <ActionDialog
          dialog={dialog}
          onClose={() => setDialog(null)}
          onDone={async (message) => {
            setDialog(null);
            await load();
            flash(message);
          }}
        />
      )}
    </div>
  );
}

function SaleCard({ quote, onDialog }: { quote: AdminCommercialQuote; onDialog: (dialog: Dialog) => void }) {
  const [open, setOpen] = useState(false);
  const info = QUOTE_STATUS_INFO[quote.status] ?? QUOTE_STATUS_INFO.draft;
  const role = ROLE_INFO[quote.owner_role];
  const pending = Math.max(0, quote.net_amount - quote.paid_net_amount);
  const progress = quote.net_amount > 0 ? Math.min(100, Math.round((quote.paid_net_amount / quote.net_amount) * 100)) : 0;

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
            {quote.discount_pct > 0 && (
              <Pill label={`Descuento ${quote.discount_pct}%`} cls="bg-rose-50 text-rose-700 ring-rose-200" />
            )}
          </div>
          <p className="mt-1.5 truncate text-[14px] font-extrabold text-slate-900">{quote.client_name}</p>
          <p className="truncate text-[11.5px] text-slate-500">
            {[quote.client_company, quote.client_email, quote.client_phone].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-600">
            Vendedor: <strong>{quote.owner_name}</strong> ({role?.short ?? quote.owner_role}, {quote.owner_commission_pct}%)
            {quote.lead_name ? ` · Contacto: ${quote.lead_name}` : ""}
          </p>
        </div>
        <div className="shrink-0 sm:text-right">
          <p className="text-[18px] font-extrabold text-slate-900">{formatCLP(quote.total_amount)}</p>
          <p className="text-[10.5px] text-slate-500">IVA incl. · neto {formatCLP(quote.net_amount)}</p>
          {quote.monthly_net_amount > 0 && (
            <p className="text-[10.5px] text-slate-500">+ {formatCLP(quote.monthly_net_amount)} + IVA / mes</p>
          )}
          <p className="mt-1 text-[11px] font-bold text-emerald-700">
            Comisión {quote.owner_commission_pct}%: {formatCLP(Math.round((quote.net_amount * quote.owner_commission_pct) / 100))}
          </p>
        </div>
      </div>

      {quote.status === "client_accepted" && (
        <div className="mx-4 mb-3 rounded-xl border border-violet-200 bg-violet-50 px-3 py-3">
          <div className="flex items-center justify-between text-[11.5px] font-bold text-violet-900">
            <span>Pagos validados (neto)</span>
            <span>
              {formatCLP(quote.paid_net_amount)} / {formatCLP(quote.net_amount)}
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-violet-100">
            <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-violet-800">
            Saldo neto por validar {formatCLP(pending)} · comisión pendiente de liberar {formatCLP(quote.commission_expected)}
          </p>
        </div>
      )}
      {(quote.admin_notes && quote.status !== "pending_review") && (
        <p className="mx-4 mb-3 whitespace-pre-line rounded-xl bg-slate-50 px-3 py-2 text-[11.5px] leading-5 text-slate-600">
          Nota de administración: {quote.admin_notes}
        </p>
      )}
      {quote.notes && (
        <p className="mx-4 mb-3 whitespace-pre-line rounded-xl bg-blue-50 px-3 py-2 text-[11.5px] leading-5 text-blue-900">
          Nota del vendedor: {quote.notes}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
        <button onClick={() => setOpen((value) => !value)} className="text-[11.5px] font-bold text-slate-500 hover:text-slate-800 hover:underline">
          {open ? "Ocultar detalle" : "Ver detalle"}
        </button>
        <span className="hidden text-[10.5px] text-slate-400 sm:inline">
          {quote.submitted_at ? `Enviada ${formatDate(quote.submitted_at)}` : `Creada ${formatDate(quote.created_at)}`}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          {quote.quote_id && (
            <Link
              href={`/administracion/cotizaciones/${quote.quote_id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-bold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Cotización oficial
            </Link>
          )}
          {quote.status === "pending_review" && (
            <>
              <GhostButton onClick={() => onDialog({ kind: "reject", quote })}>
                <MessageSquareWarning className="h-3.5 w-3.5" /> Devolver con observaciones
              </GhostButton>
              <PrimaryButton onClick={() => onDialog({ kind: "approve", quote })}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Validar y crear cotización oficial
              </PrimaryButton>
            </>
          )}
          {quote.status === "client_accepted" && (
            <PrimaryButton onClick={() => onDialog({ kind: "payment", quote })}>
              <CircleDollarSign className="h-3.5 w-3.5" /> Validar pago
            </PrimaryButton>
          )}
          {!["paid", "cancelled"].includes(quote.status) && quote.paid_net_amount === 0 && (
            <GhostButton onClick={() => onDialog({ kind: "cancel", quote })}>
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
                    {line.isFrom ? " · valor “desde”" : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] font-bold text-slate-700">{formatCLP(line.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 grid gap-1 text-[11.5px] text-slate-600 sm:max-w-xs">
            <div className="flex justify-between"><dt>Subtotal neto</dt><dd>{formatCLP(quote.subtotal_amount)}</dd></div>
            {quote.discount_amount > 0 && <div className="flex justify-between"><dt>Descuento</dt><dd>− {formatCLP(quote.discount_amount)}</dd></div>}
            <div className="flex justify-between"><dt>IVA</dt><dd>{formatCLP(quote.iva_amount)}</dd></div>
            <div className="flex justify-between font-extrabold text-slate-900"><dt>Total</dt><dd>{formatCLP(quote.total_amount)}</dd></div>
          </dl>
        </div>
      )}
    </li>
  );
}

function ActionDialog({
  dialog,
  onClose,
  onDone,
}: {
  dialog: NonNullable<Dialog>;
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}) {
  const { quote } = dialog;
  const pending = Math.max(0, quote.net_amount - quote.paid_net_amount);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState(String(pending));
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const netAmount = Math.round(Number(amount) || 0);
  const commissionPreview = Math.round((netAmount * quote.owner_commission_pct) / 100);

  const copy = {
    approve: {
      title: "Validar cotización",
      text: "Se creará la cotización oficial (PDF, envío y control de pagos) y el ejecutivo podrá presentarla al cliente.",
      cta: "Validar y crear cotización oficial",
    },
    reject: {
      title: "Devolver con observaciones",
      text: "El ejecutivo recibirá tu mensaje, corregirá la cotización y la volverá a enviar.",
      cta: "Devolver al ejecutivo",
    },
    cancel: {
      title: "Anular cotización",
      text: "La cotización quedará cerrada y el ejecutivo recibirá un aviso con el motivo.",
      cta: "Anular cotización",
    },
    payment: {
      title: "Validar pago del cliente",
      text: "Confirma que el dinero ya está en la cuenta de Zyteron (revisa el comprobante en la cotización oficial). Se aprobará la comisión del ejecutivo sobre este monto.",
      cta: "Validar pago y liberar comisión",
    },
  }[dialog.kind];

  async function submit() {
    setError("");
    setSaving(true);
    try {
      const body =
        dialog.kind === "payment"
          ? { action: "payment", netAmount, reference, note }
          : { action: dialog.kind, note };
      const data = await readJson(
        await fetch(`/api/admin/comercial/quotes/${quote.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      await onDone(
        dialog.kind === "approve"
          ? "Cotización validada y creada en el sistema oficial."
          : dialog.kind === "reject"
            ? "Cotización devuelta al ejecutivo."
            : dialog.kind === "cancel"
              ? "Cotización anulada."
              : data.closed
                ? "Pago validado: la venta quedó cerrada y la comisión aprobada."
                : "Pago validado: comisión aprobada, queda saldo pendiente.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la acción.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-[16px] font-extrabold text-slate-900">{copy.title}</h3>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              {quote.folio} · {quote.client_name} · {quote.owner_name}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 p-5">
          <p className="text-[12.5px] leading-5 text-slate-600">{copy.text}</p>

          {dialog.kind === "payment" && (
            <>
              <InputField
                label="Monto neto (sin IVA) validado"
                type="number"
                min={1}
                max={pending}
                step={1}
                inputMode="numeric"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                hint={`Saldo neto pendiente: ${formatCLP(pending)}. Si el cliente pagó en etapas, valida cada pago por separado.`}
              />
              <InputField
                label="Referencia del pago"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="N° de transferencia u operación"
                maxLength={120}
              />
              <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-[12px] font-bold text-emerald-800">
                Comisión que se aprobará ({quote.owner_commission_pct}%): {formatCLP(commissionPreview)}
              </div>
            </>
          )}

          <TextareaField
            label={dialog.kind === "reject" ? "¿Qué debe corregir? (obligatorio)" : "Nota (opcional)"}
            rows={3}
            maxLength={3000}
            required={dialog.kind === "reject"}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={
              dialog.kind === "reject"
                ? "Ej.: El plan elegido no incluye la integración que pidió el cliente…"
                : "Visible para el ejecutivo."
            }
          />
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-3 sm:flex-row sm:justify-end">
          <GhostButton onClick={onClose} disabled={saving}>
            Cancelar
          </GhostButton>
          <PrimaryButton loading={saving} onClick={() => void submit()}>
            {copy.cta}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
