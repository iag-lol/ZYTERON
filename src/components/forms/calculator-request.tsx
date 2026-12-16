"use client";

import Link from "next/link";
import { useState, useRef, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Pencil } from "lucide-react";
import { Container } from "@/components/layout/container";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { clp } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { calculatorEstimate, initialSelection } from "@/lib/commercial/calculator";
import { finishSubmission, submissionIdFor } from "@/lib/commercial/submission-id";
import {
  trackAnalyticsEvent,
  trackQuoteComplete,
  trackQuoteStart,
  trackQuoteRequestConversion,
  trackQuoteRequestSubmit,
} from "@/lib/analytics/google-ads";

const field =
  "mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base font-normal text-slate-950 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const formId = "calculator_request";

export function CalculatorRequest({ config }: { config: string }) {
  const result = calculatorEstimate(initialSelection(config));
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [sending, setSending] = useState(false);
  const started = useRef(false);
  const inFlight = useRef(false);
  const events = { plan_id: result.project.id, form_id: formId, source: "calculator" };
  const whatsapp = receipt
    ? siteConfig.social.whatsapp +
      "?text=" +
      encodeURIComponent(
        "Hola Zyteron, quiero conversar sobre mi solicitud " +
          receipt +
          " de " +
          result.project.label +
          ".",
      )
    : result.whatsapp;
  const chat = (
    <a
      href={whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-white px-3 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
    >
      <WhatsAppIcon className="h-5 w-5" />
      {receipt ? "Conversar sobre mi solicitud" : "Enviar selección por WhatsApp"}
    </a>
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || receipt) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) || "").trim();
    const phone = value("whatsapp").replace(/[\s().-]/g, "");
    if (!/^(?:\+?56)?9\d{8}$/.test(phone)) {
      setError("Revisa tu WhatsApp. Usa un número chileno de 9 dígitos, por ejemplo 9 1234 5678.");
      return;
    }
    if (value("name").length < 2) {
      setError("Escribe tu nombre para poder contactarte.");
      return;
    }
    const payload = {
      calculator: result.config,
      contactName: value("name"),
      contactEmail: value("email"),
      contactWhatsapp: "+56" + phone.slice(-9),
      projectComment: value("comment"),
      honeypot: value("website"),
    };
    inFlight.current = true;
    setSending(true);
    setError("");
    let reason = "connection";
    try {
      const clientSubmissionId = await submissionIdFor(formId, payload);
      const response = await fetch("/api/cotizaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, clientSubmissionId }),
        signal: AbortSignal.timeout(30000),
      });
      reason = String(response.status);
      if (response.status === 409) finishSubmission(formId);
      const json = await response.json();
      if (
        !response.ok ||
        !json?.ok ||
        !json.leadId ||
        !json.quoteId ||
        !json.reference ||
        json.reference === "filtered"
      ) {
        setError(
          response.status === 429
            ? "Espera un minuto y vuelve a intentarlo."
            : response.status === 400
              ? "Verifica tu nombre, correo y WhatsApp antes de volver a enviar."
              : "No pudimos confirmar el envío. Reintenta o envía tu selección por WhatsApp.",
        );
        trackAnalyticsEvent("quote_request_error", { ...events, error_type: reason });
        return;
      }
      setReceipt(json.reference);
      finishSubmission(formId);
      const confirmed = { ...events, lead_id: json.leadId };
      trackQuoteComplete(confirmed);
      trackQuoteRequestSubmit(confirmed);
      trackQuoteRequestConversion(confirmed);
    } catch {
      setError(
        "No pudimos confirmar la recepción. Puedes reintentar con los mismos datos o usar WhatsApp.",
      );
      trackAnalyticsEvent("quote_request_error", { ...events, error_type: reason });
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }
  if (receipt)
    return (
      <main className="bg-slate-50 px-4 py-12 sm:py-20">
        <div role="status" className="card-premium mx-auto max-w-lg space-y-5 p-7 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h1 className="text-3xl font-bold">Solicitud recibida</h1>
          <p>
            Guardamos tu selección de {result.project.label}. Usaremos los datos que dejaste para
            coordinar tu propuesta.
          </p>
          <p className="rounded-xl bg-blue-50 p-4 font-bold text-blue-900">
            Tu código es {receipt}
          </p>
          {chat}
          <Link className="block text-blue-700 underline" href="/">
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  return (
    <main className="section-alt py-7 sm:py-12">
      <Container className="max-w-5xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Pide tu cotización
        </h1>
        <p className="mt-2 text-slate-600">
          Ya tenemos tu selección. Déjanos tus datos o envíala por WhatsApp.
        </p>
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[0.92fr_1.08fr]">
          <section className="space-y-4 rounded-2xl bg-slate-950 p-5 text-white sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-white">{result.project.label}</h2>
              <Link
                href={result.editHref}
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-200 underline"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </Link>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-blue-200 uppercase">
                Desarrollo estimado
              </p>
              <p className="mt-1 text-xl font-bold">{result.price}</p>
              {result.monthlyTotal > 0 && (
                <p className="mt-1 text-sm text-blue-100">
                  Servicios adicionales por {clp(result.monthlyTotal)} + IVA al mes
                </p>
              )}
            </div>
            {result.choices.length > 0 && (
              <details>
                <summary className="cursor-pointer text-sm font-semibold">
                  Ver adicionales ({result.choices.length})
                </summary>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-200">
                  {result.choices.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </details>
            )}
            <p className="text-sm leading-relaxed text-slate-300">
              El valor final depende del alcance. Dominio, hosting y licencias se cotizan por
              separado.
            </p>
            {chat}
          </section>
          <form
            onSubmit={submit}
            onFocus={() => {
              if (!started.current) {
                started.current = true;
                trackQuoteStart(events);
              }
            }}
            className="card-premium space-y-4 p-5 sm:p-7"
          >
            <h2 className="text-xl font-bold text-slate-950">Dónde te contactamos</h2>
            <input
              aria-hidden="true"
              tabIndex={-1}
              autoComplete="off"
              name="website"
              className="hidden"
            />
            <label className="block text-sm font-semibold">
              Nombre
              <input
                className={field}
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
              />
            </label>
            <label className="block text-sm font-semibold">
              Correo electrónico
              <input
                className={field}
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={160}
              />
            </label>
            <label className="block text-sm font-semibold">
              WhatsApp en Chile
              <input
                className={field}
                name="whatsapp"
                type="tel"
                placeholder="+56 9 1234 5678"
                autoComplete="tel"
                required
                maxLength={32}
              />
            </label>
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-blue-700">
                Agregar detalles del proyecto (opcional)
              </summary>
              <textarea
                aria-label="Detalles del proyecto"
                className={field}
                rows={3}
                name="comment"
                maxLength={1200}
              />
            </details>
            {error && (
              <div
                role="alert"
                className="space-y-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-900"
              >
                <p>{error}</p>
                {chat}
              </div>
            )}
            <button
              type="submit"
              disabled={sending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 p-3.5 font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {sending ? "Enviando…" : "Solicitar mi propuesta"}
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="text-xs leading-relaxed text-slate-500">
              Solicitar una propuesta es gratis y sin compromiso.{" "}
              <Link href="/privacidad" className="underline">
                Política de privacidad
              </Link>
            </p>
          </form>
        </div>
      </Container>
    </main>
  );
}
