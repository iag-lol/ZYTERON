"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  ArrowRight,
  Check,
  Clock3,
  Globe,
  Loader2,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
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
  const [wide, setWide] = useState(false);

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

  // Estado guardado y ancho de pantalla (sólo en el navegador).
  useEffect(() => {
    // Lectura única de almacenamiento y media query del navegador al montar.
    /* eslint-disable react-hooks/set-state-in-effect */
    setPaid(readFlag("local", DECEMBER_OFFER_PAID_KEY));
    const media = window.matchMedia("(min-width: 900px)");
    setWide(media.matches);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onChange = (event: MediaQueryListEvent) => setWide(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const openOffer = useCallback((trigger: OpenTrigger) => {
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
    const body = JSON.stringify({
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
    });
    if (leadRequest.current?.body !== body) leadRequest.current = { body, id: crypto.randomUUID() };
    return JSON.stringify({ ...JSON.parse(body), clientSubmissionId: leadRequest.current.id });
  };

  const honeypotValue = () =>
    (contentRef.current?.querySelector<HTMLInputElement>('input[name="website"]')?.value ?? "");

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

  const clock = countdown.days > 0
    ? `${countdown.days}d ${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`
    : `${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`;

  const describedBy = (key: keyof OfferFormValues) => (errors[key] ? `${field(key)}-error` : undefined);

  return (
    <>
      {/* Pastilla flotante: queda por todo el sitio hasta que termine la oferta. */}
      {!open && (
        <button
          type="button"
          className={`dec-pill${hasBeenOpened ? " dec-pill-return" : ""}`}
          onClick={() => openOffer("pill")}
          aria-label={`Oferta de diciembre: ${DECEMBER_OFFER_NAME} por ${DECEMBER_OFFER_PRICE_LABEL}. Termina en ${clock}. Abrir oferta.`}
        >
          <span className="dec-pill-dot" aria-hidden="true" />
          <span className="dec-pill-copy">
            <span className="dec-pill-kicker">Solo diciembre</span>
            <span className="dec-pill-title">
              Landing + dominio <strong>{clp(DECEMBER_OFFER_AMOUNT)}</strong>
            </span>
          </span>
          <span className="dec-pill-clock" aria-hidden="true">
            <Clock3 size={13} />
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

            {/* ───────────── Panel de la oferta ───────────── */}
            <section className="dec-offer" aria-label="Detalle de la oferta">
              <span className="dec-glow dec-glow-a" aria-hidden="true" />
              <span className="dec-glow dec-glow-b" aria-hidden="true" />

              <p className="dec-badge">
                <Sparkles size={14} aria-hidden="true" />
                Oferta solo por diciembre
              </p>

              <DialogPrimitive.Title className="dec-title">
                Tu web profesional <span>+ dominio por 1 año</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="dec-lead">
                Una landing page lista para vender, publicada con tu propio dominio. Pago único, sin
                suscripciones y con garantía de 30 días.
              </DialogPrimitive.Description>

              <div className="dec-price" aria-label={`Precio ${DECEMBER_OFFER_PRICE_LABEL}`}>
                <div className="dec-price-main">
                  <strong>{clp(DECEMBER_OFFER_AMOUNT)}</strong>
                  <span>+ IVA</span>
                </div>
                <div className="dec-price-compare">
                  <s>{clp(DECEMBER_OFFER_REGULAR_AMOUNT)}</s>
                  <em>Ahorras {clp(DECEMBER_OFFER_SAVINGS)}</em>
                </div>
              </div>

              <div className="dec-clock" role="timer" aria-label={`La oferta termina en ${clock}`}>
                <p>
                  <Clock3 size={14} aria-hidden="true" /> La oferta termina en
                </p>
                <div className="dec-clock-cells" aria-hidden="true">
                  {[
                    [countdown.days, "días"],
                    [countdown.hours, "horas"],
                    [countdown.minutes, "min"],
                    [countdown.seconds, "seg"],
                  ].map(([value, label]) => (
                    <div key={label}>
                      <b key={`${label}-${value}`} className="dec-tick">
                        {pad(Number(value))}
                      </b>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <details className="dec-includes" open={wide}>
                <summary>
                  <span>Qué incluye tu web</span>
                  <small>{DECEMBER_OFFER_INCLUDES.length} cosas</small>
                </summary>
                <ul>
                  {DECEMBER_OFFER_INCLUDES.map((item, index) => (
                    <li key={item.title} style={{ ["--i" as string]: index }}>
                      <span className="dec-check" aria-hidden="true">
                        {index === 0 ? <Globe size={13} /> : <Check size={13} strokeWidth={3} />}
                      </span>
                      <span>
                        <b>{item.title}</b>
                        <small>{item.detail}</small>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="dec-excludes">{DECEMBER_OFFER_EXCLUDES}</p>
              </details>

              <p className="dec-delivery">
                <Clock3 size={14} aria-hidden="true" />
                Entrega en {DECEMBER_OFFER_DELIVERY} desde el pago y tus contenidos.
              </p>
            </section>

            {/* ───────────── Formulario ───────────── */}
            <form className="dec-form" onSubmit={handlePay} noValidate>
              <p className="dec-form-kicker">Asegura tu cupo</p>
              <h3>Déjanos tus datos y paga en línea</h3>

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
                  placeholder="Tu nombre completo"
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
                <legend>¿Ese número también sirve para WhatsApp?</legend>
                <div className="dec-segment" role="radiogroup" aria-label="¿Ese número sirve para WhatsApp?">
                  <label>
                    <input
                      type="radio"
                      name={field("wsp")}
                      data-field="whatsappSame"
                      checked={form.whatsappSame}
                      onChange={() => update("whatsappSame", true)}
                    />
                    <span>Sí, es el mismo</span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name={field("wsp")}
                      checked={!form.whatsappSame}
                      onChange={() => update("whatsappSame", false)}
                    />
                    <span>No, usar otro</span>
                  </label>
                </div>
                {errors.whatsappSame && (
                  <p className="dec-error" role="alert">
                    {errors.whatsappSame}
                  </p>
                )}
                <div className="dec-reveal" data-open={!form.whatsappSame}>
                  <div>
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
              </fieldset>

              <div className="dec-row">
                <div className="dec-field">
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
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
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
                    Entiendo lo que incluye y lo que no incluye esta oferta, y acepto las{" "}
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

              <div className="dec-total" aria-live="polite">
                <span>
                  {clp(totals.netSubtotal)} + IVA {clp(totals.taxAmount)}
                </span>
                <strong>Total a pagar: {clp(totals.totalWithTax)}</strong>
              </div>

              {formError && (
                <p className="dec-alert" role="alert">
                  {formError}
                </p>
              )}

              <button type="submit" className="dec-pay" disabled={busy}>
                {status === "working" && (
                  <>
                    <Loader2 size={18} className="dec-spin" aria-hidden="true" /> Preparando tu pago…
                  </>
                )}
                {status === "redirecting" && (
                  <>
                    <Loader2 size={18} className="dec-spin" aria-hidden="true" /> Llevándote al pago
                    seguro…
                  </>
                )}
                {status === "idle" && (
                  <>
                    <Lock size={17} aria-hidden="true" /> ¡Pagar ya! <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>
              <p className="dec-secure">
                Pago seguro con Flow · Pago único, sin suscripciones.
              </p>

              <div className="dec-or" aria-hidden="true">
                <span>o</span>
              </div>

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
