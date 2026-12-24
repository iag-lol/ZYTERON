"use client";

import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ArrowLeft, ArrowRight, Check, Loader2, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { clp } from "@/config/pricing";
import {
  DECEMBER_OFFER_AMOUNT,
  DECEMBER_OFFER_DELIVERY,
  DECEMBER_OFFER_EXCLUDES,
  DECEMBER_OFFER_INCLUDES,
  DECEMBER_OFFER_KEY,
  DECEMBER_OFFER_NAME,
  DECEMBER_OFFER_PRICE_LABEL,
  DECEMBER_OFFER_REGULAR_AMOUNT,
  DECEMBER_OFFER_SAVINGS,
  DECEMBER_OFFER_SERVICE_LABEL,
  DECEMBER_OFFER_SOURCE,
  DECEMBER_OFFER_TERMS,
  buildOfferLeadMessage,
  buildOfferWhatsappUrl,
  formatOfferPhone,
  getOfferCountdown,
  validateOfferForm,
  type OfferFormClean,
  type OfferFormErrors,
  type OfferFormValues,
} from "@/config/december-offer";
import { computeCheckoutTotals } from "@/lib/checkout/tax";
import { trackAnalyticsEvent, trackBeginCheckout } from "@/lib/analytics/google-ads";

/** Clave de localStorage: la compra ya se hizo, el anuncio no vuelve a aparecer. */
export const DECEMBER_OFFER_PAID_KEY = "zyteron:oferta-dic26:pagada";
const SEEN_KEY = "zyteron:oferta-dic26:vista";
const EXIT_KEY = "zyteron:oferta-dic26:salida";

/** Rutas donde el anuncio no debe aparecer de ninguna forma. */
const HIDDEN_ROUTES = ["/checkout", "/pagos"];
/** Rutas con formularios: el anuncio flota, pero no se abre solo para no interrumpir. */
const QUIET_ROUTES = ["/contacto", "/cotizador", "/becas-web-pyme"];

const matchesRoute = (pathname: string, routes: string[]) =>
  routes.some((route) => pathname === route || pathname.startsWith(route + "/"));

type Status = "idle" | "working" | "redirecting";
type Step = "offer" | "form";
type OpenTrigger = "auto" | "pill" | "exit";

const EMPTY_FORM: OfferFormValues = {
  name: "",
  email: "",
  phone: "",
  whatsappSame: true,
  whatsapp: "",
  business: "",
  domain: "",
  accept: false,
};

function readFlag(storage: "local" | "session", key: string) {
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key) === "1";
  } catch {
    return false;
  }
}
function writeFlag(storage: "local" | "session", key: string) {
  try {
    (storage === "local" ? window.localStorage : window.sessionStorage).setItem(key, "1");
  } catch {
    /* Sin almacenamiento disponible: el anuncio sigue funcionando. */
  }
}

const pad = (value: number) => String(value).padStart(2, "0");

async function readJson<T>(response: Response): Promise<T> {
  return (await response.json().catch(() => ({}))) as T;
}

export function DecemberOffer() {
  const pathname = usePathname() || "/";
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [paid, setPaid] = useState(false);
  const [open, setOpen] = useState(false);
  const [hasBeenOpened, setHasBeenOpened] = useState(false);
  /** Sólo se usa en pantallas angostas: oferta primero, datos después, sin scroll. */
  const [step, setStep] = useState<Step>("offer");

  const [form, setForm] = useState<OfferFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<OfferFormErrors>({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const contentRef = useRef<HTMLDivElement>(null);
  const leadRequest = useRef<{ body: string; id: string } | null>(null);
  const payRequest = useRef<{ body: string; key: string } | null>(null);
  const autoOpened = useRef(false);

  const uid = useId();
  const field = (name: string) => `${uid}-${name}`;

  const countdown = getOfferCountdown(nowMs);
  const active = !countdown.expired && !paid;
  const hidden = matchesRoute(pathname, HIDDEN_ROUTES);
  const quiet = matchesRoute(pathname, QUIET_ROUTES);

  // Reloj: un tic por segundo mientras la oferta esté vigente.
  useEffect(() => {
    if (countdown.expired) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [countdown.expired]);

  // Estado guardado en este navegador.
  useEffect(() => {
    // Lectura única de almacenamiento del navegador al montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPaid(readFlag("local", DECEMBER_OFFER_PAID_KEY));
  }, []);

  const openOffer = useCallback((trigger: OpenTrigger) => {
    setStep("offer");
    setOpen(true);
    setHasBeenOpened(true);
    writeFlag("session", SEEN_KEY);
    trackAnalyticsEvent("december_offer_open", { trigger, offer: DECEMBER_OFFER_KEY });
  }, []);

  // Aparece solo al entrar a la web (una vez por visita), salvo en páginas con formularios.
  useEffect(() => {
    if (!active || hidden || quiet || autoOpened.current || readFlag("session", SEEN_KEY)) return;
    const timer = window.setTimeout(() => {
      autoOpened.current = true;
      openOffer("auto");
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [active, hidden, quiet, openOffer]);

  // Intención de salida (sólo con puntero): una única vez por visita, si ya lo cerró.
  useEffect(() => {
    if (!active || hidden || quiet || open) return;
    const onLeave = (event: MouseEvent) => {
      if (event.clientY > 0 || event.relatedTarget) return;
      if (!readFlag("session", SEEN_KEY) || readFlag("session", EXIT_KEY)) return;
      writeFlag("session", EXIT_KEY);
      openOffer("exit");
    };
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => document.documentElement.removeEventListener("mouseleave", onLeave);
  }, [active, hidden, quiet, open, openOffer]);

  // Volver con «atrás» desde la pasarela de pago no debe dejar el botón bloqueado.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setStatus("idle");
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  if (!active || hidden) return null;

  const totals = computeCheckoutTotals({
    grossSubtotal: DECEMBER_OFFER_AMOUNT,
    netSubtotal: DECEMBER_OFFER_AMOUNT,
  });
  const busy = status !== "idle";

  const update = <K extends keyof OfferFormValues>(key: K, value: OfferFormValues[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
    if (formError) setFormError("");
  };

  /** Guarda el contacto como lead. Mismo cuerpo = misma referencia, así reintentar no duplica. */
  const buildLeadBody = (clean: OfferFormClean, action: "pagar" | "whatsapp", honeypot: string) => {
    const base = {
      name: clean.name,
      email: clean.email,
      phone: clean.phone,
      company: clean.business,
      projectType: "Landing Page (oferta diciembre)",
      budget: `${clp(DECEMBER_OFFER_AMOUNT)} + IVA`,
      service: DECEMBER_OFFER_SERVICE_LABEL,
      marketingSource: DECEMBER_OFFER_SOURCE,
      message: buildOfferLeadMessage({
        business: clean.business,
        domain: clean.domain,
        contactPhone: formatOfferPhone(clean.phone),
        whatsapp: formatOfferPhone(clean.whatsapp),
        whatsappSameAsPhone: clean.whatsappSame,
        action,
      }),
      website: honeypot,
    };
    const signature = JSON.stringify(base);
    if (leadRequest.current?.body !== signature)
      leadRequest.current = { body: signature, id: crypto.randomUUID() };
    return JSON.stringify({ ...base, clientSubmissionId: leadRequest.current.id });
  };

  const honeypotValue = () =>
    contentRef.current?.querySelector<HTMLInputElement>('input[name="website"]')?.value ?? "";

  async function handlePay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const result = validateOfferForm(form, { requireAccept: true });
    if (!result.ok) {
      setErrors(result.errors);
      setFormError("Revisa los campos marcados para continuar.");
      const firstKey = Object.keys(result.errors)[0];
      const firstField = firstKey
        ? contentRef.current?.querySelector<HTMLElement>(`[data-field="${firstKey}"]`)
        : null;
      firstField?.focus();
      return;
    }
    const { clean } = result;
    setErrors({});
    setFormError("");
    setStatus("working");

    try {
      // 1) Guardar el contacto: aunque el pago no se complete, no se pierde el cliente.
      const leadResponse = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: buildLeadBody(clean, "pagar", honeypotValue()),
      });
      if (!leadResponse.ok) {
        const payload = await readJson<{ error?: string }>(leadResponse);
        setFormError(payload.error || "No pudimos guardar tus datos. Intenta nuevamente.");
        setStatus("idle");
        return;
      }

      // 2) Crear el pago en Flow.
      trackBeginCheckout({
        page_path: window.location.pathname,
        service_key: DECEMBER_OFFER_KEY,
        checkout_type: "checkout",
      });
      const payBody = JSON.stringify({
        serviceKey: DECEMBER_OFFER_KEY,
        buyerName: clean.name,
        buyerEmail: clean.email,
        buyerPhone: clean.phone,
      });
      if (payRequest.current?.body !== payBody)
        payRequest.current = { body: payBody, key: crypto.randomUUID() };
      const payResponse = await fetch("/api/payments/service/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": payRequest.current.key,
        },
        body: payBody,
      });
      const payload = await readJson<{ ok?: boolean; error?: string; checkoutUrl?: string }>(
        payResponse,
      );
      if (!payResponse.ok || !payload.ok || !payload.checkoutUrl) {
        setFormError(
          payload.error ||
            "No pudimos iniciar el pago. Tus datos quedaron guardados: reintenta o escríbenos por WhatsApp.",
        );
        setStatus("idle");
        return;
      }
      setStatus("redirecting");
      window.location.assign(payload.checkoutUrl);
    } catch {
      setFormError(
        "Se interrumpió la conexión. Revisa tu internet y vuelve a intentarlo; no se hizo ningún cobro.",
      );
      setStatus("idle");
    }
  }

  /** El enlace de WhatsApp abre solo (sin bloqueos del navegador); si el formulario está completo, además queda el lead. */
  function handleWhatsappClick() {
    trackAnalyticsEvent("december_offer_whatsapp", { offer: DECEMBER_OFFER_KEY });
    const result = validateOfferForm(form, { requireAccept: false });
    if (!result.ok) return;
    void fetch("/api/contacto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: buildLeadBody(result.clean, "whatsapp", honeypotValue()),
      keepalive: true,
    }).catch(() => undefined);
  }

  const clock =
    countdown.days > 0
      ? `${countdown.days}d ${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`
      : `${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`;

  const describedBy = (key: keyof OfferFormValues) =>
    errors[key] ? `${field(key)}-error` : undefined;

  const goToForm = () => {
    setStep("form");
    trackAnalyticsEvent("december_offer_continue", { offer: DECEMBER_OFFER_KEY });
  };

  return (
    <>
      {/* Aviso flotante: queda por todo el sitio hasta que termine la oferta. */}
      {!open && (
        <button
          type="button"
          className={`dec-pill${hasBeenOpened ? "dec-pill-return" : ""}`}
          onClick={() => openOffer("pill")}
          aria-label={`Oferta de diciembre: ${DECEMBER_OFFER_NAME} por ${DECEMBER_OFFER_PRICE_LABEL}. Termina en ${clock}. Ver oferta.`}
        >
          <span className="dec-pill-dot" aria-hidden="true" />
          <span className="dec-pill-copy">
            <span className="dec-pill-kicker">Oferta de diciembre</span>
            <span className="dec-pill-title">
              Web + dominio + hosting <strong>{clp(DECEMBER_OFFER_AMOUNT)}</strong>
            </span>
          </span>
          <span className="dec-pill-clock" aria-hidden="true">
            {clock}
          </span>
          <ArrowRight size={16} className="dec-pill-arrow" aria-hidden="true" />
        </button>
      )}

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="dec-overlay" />
          <DialogPrimitive.Content
            ref={contentRef}
            className="dec-modal"
            data-step={step}
            tabIndex={-1}
            onOpenAutoFocus={(event) => {
              // En celulares enfocar un campo abriría el teclado de inmediato.
              event.preventDefault();
              contentRef.current?.focus();
            }}
          >
            <DialogPrimitive.Close className="dec-close" aria-label="Cerrar oferta">
              <X size={18} aria-hidden="true" />
            </DialogPrimitive.Close>

            {/* ───────────── La oferta ───────────── */}
            <section className="dec-offer" aria-label="Detalle de la oferta">
              <div className="dec-topline">
                <p className="dec-eyebrow">Solo en diciembre</p>
                <p
                  className="dec-timer"
                  role="timer"
                  aria-label={`La oferta termina el 31 de diciembre, en ${clock}`}
                >
                  Quedan <b aria-hidden="true">{clock}</b>
                </p>
              </div>

              <DialogPrimitive.Title className="dec-title">
                Tu landing page con dominio y hosting por 1 año
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="dec-lead">
                Pago único. Entrega en {DECEMBER_OFFER_DELIVERY}.
              </DialogPrimitive.Description>

              <div className="dec-price" aria-label={`Precio ${DECEMBER_OFFER_PRICE_LABEL}`}>
                <strong>{clp(DECEMBER_OFFER_AMOUNT)}</strong>
                <span className="dec-price-iva">+ IVA</span>
                {PUBLIC_PRICES_VISIBLE ? (
                  <span className="dec-price-compare">
                    <s>{clp(DECEMBER_OFFER_REGULAR_AMOUNT)}</s>
                    <b>Ahorras {clp(DECEMBER_OFFER_SAVINGS)}</b>
                  </span>
                ) : null}
              </div>

              <div className="dec-includes">
                <h4>Qué incluye</h4>
                <ul>
                  {DECEMBER_OFFER_INCLUDES.map((item, index) => (
                    <li key={item} style={{ ["--i" as string]: index } as React.CSSProperties}>
                      <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="dec-excludes">{DECEMBER_OFFER_EXCLUDES}</p>
              </div>

              {/* Sólo celulares: pasar a los datos. */}
              <div className="dec-steps">
                <button type="button" className="dec-next" onClick={goToForm}>
                  Quiero esta oferta <ArrowRight size={18} aria-hidden="true" />
                </button>
                <a
                  className="dec-wsp-link"
                  href={buildOfferWhatsappUrl(form.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsappClick}
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Consultar por WhatsApp
                </a>
              </div>
            </section>

            {/* ───────────── Datos y pago ───────────── */}
            <form className="dec-form" onSubmit={handlePay} noValidate>
              <button type="button" className="dec-back" onClick={() => setStep("offer")}>
                <ArrowLeft size={16} aria-hidden="true" /> Ver la oferta
              </button>
              <h3>Reserva tu web</h3>

              <div className="dec-grid">
                <div className="dec-field">
                  <label htmlFor={field("name")}>Nombre</label>
                  <input
                    id={field("name")}
                    data-field="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    aria-invalid={!!errors.name}
                    aria-describedby={describedBy("name")}
                    disabled={busy}
                    maxLength={120}
                    placeholder="Tu nombre"
                  />
                  {errors.name && (
                    <p className="dec-error" id={`${field("name")}-error`} role="alert">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="dec-field">
                  <label htmlFor={field("email")}>Correo</label>
                  <input
                    id={field("email")}
                    data-field="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                    aria-invalid={!!errors.email}
                    aria-describedby={describedBy("email")}
                    disabled={busy}
                    maxLength={160}
                    placeholder="tu@correo.cl"
                  />
                  {errors.email && (
                    <p className="dec-error" id={`${field("email")}-error`} role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="dec-field">
                  <label htmlFor={field("phone")}>Teléfono</label>
                  <input
                    id={field("phone")}
                    data-field="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    aria-invalid={!!errors.phone}
                    aria-describedby={describedBy("phone")}
                    disabled={busy}
                    maxLength={32}
                    placeholder="+56 9 1234 5678"
                  />
                  {errors.phone && (
                    <p className="dec-error" id={`${field("phone")}-error`} role="alert">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <fieldset className="dec-field dec-wsp" disabled={busy}>
                  <legend>¿Ese número es tu WhatsApp?</legend>
                  <div
                    className="dec-segment"
                    role="radiogroup"
                    aria-label="¿Ese número es tu WhatsApp?"
                  >
                    <label>
                      <input
                        type="radio"
                        name={field("wsp")}
                        data-field="whatsappSame"
                        checked={form.whatsappSame}
                        onChange={() => update("whatsappSame", true)}
                      />
                      <span>Sí</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name={field("wsp")}
                        checked={!form.whatsappSame}
                        onChange={() => update("whatsappSame", false)}
                      />
                      <span>No, otro número</span>
                    </label>
                  </div>
                  {errors.whatsappSame && (
                    <p className="dec-error" role="alert">
                      {errors.whatsappSame}
                    </p>
                  )}
                </fieldset>

                <div className="dec-reveal dec-span" data-open={!form.whatsappSame}>
                  <div className="dec-field">
                    <label htmlFor={field("whatsapp")}>Número de WhatsApp</label>
                    <input
                      id={field("whatsapp")}
                      data-field="whatsapp"
                      name="whatsapp"
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      tabIndex={form.whatsappSame ? -1 : 0}
                      value={form.whatsapp}
                      onChange={(event) => update("whatsapp", event.target.value)}
                      aria-invalid={!!errors.whatsapp}
                      aria-describedby={describedBy("whatsapp")}
                      maxLength={32}
                      placeholder="+56 9 1234 5678"
                    />
                    {errors.whatsapp && (
                      <p className="dec-error" id={`${field("whatsapp")}-error`} role="alert">
                        {errors.whatsapp}
                      </p>
                    )}
                  </div>
                </div>

                <div className="dec-field dec-optional">
                  <label htmlFor={field("business")}>
                    Tu negocio <i>(opcional)</i>
                  </label>
                  <input
                    id={field("business")}
                    data-field="business"
                    name="business"
                    type="text"
                    autoComplete="organization"
                    value={form.business}
                    onChange={(event) => update("business", event.target.value)}
                    aria-invalid={!!errors.business}
                    aria-describedby={describedBy("business")}
                    disabled={busy}
                    maxLength={100}
                    placeholder="Nombre o rubro"
                  />
                  {errors.business && (
                    <p className="dec-error" id={`${field("business")}-error`} role="alert">
                      {errors.business}
                    </p>
                  )}
                </div>

                <div className="dec-field">
                  <label htmlFor={field("domain")}>
                    Dominio que quieres <i>(opcional)</i>
                  </label>
                  <input
                    id={field("domain")}
                    data-field="domain"
                    name="domain"
                    type="text"
                    inputMode="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="off"
                    value={form.domain}
                    onChange={(event) => update("domain", event.target.value)}
                    aria-invalid={!!errors.domain}
                    aria-describedby={describedBy("domain")}
                    disabled={busy}
                    maxLength={80}
                    placeholder="minegocio.cl"
                  />
                  {errors.domain && (
                    <p className="dec-error" id={`${field("domain")}-error`} role="alert">
                      {errors.domain}
                    </p>
                  )}
                </div>
              </div>

              {/* Trampa para bots: las personas no la ven ni la llenan. */}
              <div className="dec-trap" aria-hidden="true">
                <label>
                  No completar
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    defaultValue=""
                  />
                </label>
              </div>

              <div className="dec-field">
                <label className="dec-accept">
                  <input
                    type="checkbox"
                    data-field="accept"
                    checked={form.accept}
                    onChange={(event) => update("accept", event.target.checked)}
                    aria-invalid={!!errors.accept}
                    aria-describedby={describedBy("accept")}
                    disabled={busy}
                  />
                  <span>
                    Entiendo lo que incluye y no incluye la oferta y acepto las{" "}
                    <a href="/terminos" target="_blank" rel="noopener noreferrer">
                      condiciones
                    </a>
                    .
                  </span>
                </label>
                {errors.accept && (
                  <p className="dec-error" id={`${field("accept")}-error`} role="alert">
                    {errors.accept}
                  </p>
                )}
              </div>

              {formError && (
                <p className="dec-alert" role="alert">
                  {formError}
                </p>
              )}

              <button type="submit" className="dec-pay" disabled={busy}>
                {status === "working" && (
                  <>
                    <Loader2 size={18} className="dec-spin" aria-hidden="true" /> Preparando tu
                    pago…
                  </>
                )}
                {status === "redirecting" && (
                  <>
                    <Loader2 size={18} className="dec-spin" aria-hidden="true" /> Llevándote al
                    pago…
                  </>
                )}
                {status === "idle" && (
                  <>
                    <span>¡Pagar ya!</span>
                    <span className="dec-pay-total">{clp(totals.totalWithTax)}</span>
                  </>
                )}
              </button>
              <p className="dec-secure" aria-live="polite">
                {clp(totals.netSubtotal)} + IVA {clp(totals.taxAmount)} · Pago seguro con Flow
              </p>

              <a
                className="dec-wsp-btn"
                href={buildOfferWhatsappUrl(form.name)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsappClick}
              >
                <WhatsAppIcon className="h-5 w-5" />
                Prefiero consultar por WhatsApp
              </a>

              <details className="dec-terms">
                <summary>Condiciones de la oferta</summary>
                <p>{DECEMBER_OFFER_TERMS}</p>
              </details>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
