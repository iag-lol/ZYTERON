"use client";

import { useEffect, useRef, useState } from "react";
import { RAFFLE_TIERS, formatRaffleClp } from "@/config/rifas-sorteos";
import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";
import { siteConfig } from "@/config/site";
import {
  trackAnalyticsEvent,
  trackQuoteRequestConversion,
  trackQuoteRequestSubmit,
} from "@/lib/analytics/google-ads";
import { finishSubmission, submissionIdFor } from "@/lib/commercial/submission-id";
import {
  BUDGETS,
  CAMPAIGNS,
  DEADLINES,
  INTEGRATIONS,
  PLATFORM_TYPES,
  VOLUMES,
  buildRifasQuotePayload,
  readUtm,
} from "@/lib/rifas-quote";
import { RIFAS_SELECT_PLAN_EVENT } from "./rifas-events";
import styles from "./rifas.module.css";

/**
 * Formulario de cotización de la línea de rifas y sorteos.
 *
 * No crea un CRM paralelo: envía a /api/cotizaciones, el mismo endpoint del
 * cotizador, que guarda la cotización y el lead en el administrador comercial,
 * deduplica por clientSubmissionId, aplica límite de solicitudes, honeypot y
 * avisa al área comercial por correo. Los datos específicos de la plataforma
 * viajan como "respuestas del proyecto" legibles en el panel.
 */

function readReferrerHost() {
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname) return host;
    }
  } catch {
    /* Sin referrer legible. */
  }
  return "";
}

type State =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "ok"; reference: string }
  | { status: "error"; message: string };

type Props = {
  /** Identificador del lugar donde está el formulario (pilar o subpágina). */
  origin: string;
  defaultPlan?: string;
};

export function RifasQuoteForm({ origin, defaultPlan = "rifa-profesional" }: Props) {
  const [plan, setPlan] = useState(defaultPlan);
  const [state, setState] = useState<State>({ status: "idle" });
  const [integrations, setIntegrations] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const started = useRef(false);
  const sending = useRef(false);

  // Preselecciona el plan cuando el visitante pulsa «Cotizar» en una tarjeta.
  useEffect(() => {
    function onSelect(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      if (RAFFLE_TIERS.some((tier) => tier.id === id)) setPlan(id);
    }
    window.addEventListener(RIFAS_SELECT_PLAN_EVENT, onSelect);
    // El plan de la URL (?plan=) se aplica después del primer pintado para no
    // desalinear la hidratación con el HTML del servidor.
    const fromQuery = new URLSearchParams(window.location.search).get("plan");
    const timer = window.setTimeout(() => {
      if (fromQuery && RAFFLE_TIERS.some((tier) => tier.id === fromQuery)) setPlan(fromQuery);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(RIFAS_SELECT_PLAN_EVENT, onSelect);
    };
  }, []);

  function markStarted() {
    if (started.current) return;
    started.current = true;
    trackAnalyticsEvent("begin_quote", {
      page_path: window.location.pathname,
      plan_id: plan,
      form_type: "rifas_quote",
    });
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();

    const nextErrors: Record<string, string> = {};
    if (text("contactName").length < 2) nextErrors.contactName = "Indica tu nombre.";
    if (text("brand").length < 2) nextErrors.brand = "Indica tu empresa o marca.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text("contactEmail")))
      nextErrors.contactEmail = "Revisa el correo electrónico.";
    if (!/^(?:\+?56)?(?:\s?9)?(?:[\s-]?\d){8}$/.test(text("contactWhatsapp")))
      nextErrors.contactWhatsapp = "Ingresa un teléfono chileno válido (ej. +56 9 1234 5678).";
    if (form.get("consent") !== "on")
      nextErrors.consent = "Necesitamos tu autorización para contactarte.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      trackAnalyticsEvent("form_error", {
        form_type: "rifas_quote",
        error_type: "validation",
      });
      return;
    }

    sending.current = true;
    setState({ status: "sending" });

    const { tier, payload } = buildRifasQuotePayload({
      contactName: text("contactName"),
      brand: text("brand"),
      contactEmail: text("contactEmail"),
      contactWhatsapp: text("contactWhatsapp"),
      planId: plan,
      platformType: text("platformType"),
      campaigns: text("campaigns"),
      volume: text("volume"),
      integrations,
      roulette: text("roulette"),
      water: text("water"),
      whatsapp: text("whatsapp"),
      hasDomain: text("hasDomain"),
      hasLogo: text("hasLogo"),
      budgetLabel: text("budget"),
      deadlineLabel: text("deadline"),
      notes: text("notes"),
      honeypot: text("website"),
      utm: readUtm(window.location.search),
      referrerHost: readReferrerHost(),
      origin,
    });

    try {
      const response = await fetch("/api/cotizaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          clientSubmissionId: await submissionIdFor("rifas-quote", payload),
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
        quoteId?: string;
        leadId?: string;
        error?: string;
      };
      if (response.status === 409) finishSubmission("rifas-quote");
      if (!response.ok || !result.ok || !result.reference || result.quoteId === "filtered") {
        trackAnalyticsEvent("form_error", {
          form_type: "rifas_quote",
          error_type: response.status === 429 ? "rate_limit" : "delivery",
        });
        setState({
          status: "error",
          message:
            result.error ||
            "No pudimos registrar tu solicitud. Tus datos siguen aquí: reintenta o escríbenos por WhatsApp.",
        });
        return;
      }
      const eventParams = {
        page_path: window.location.pathname,
        project_type: "plataforma-sorteos",
        plan_id: tier.id,
        lead_id: result.leadId,
      };
      trackAnalyticsEvent("submit_quote", eventParams);
      // Emite quote_request_submit + generate_lead (una vez por lead_id) y la
      // conversión de Ads, igual que el cotizador existente.
      trackQuoteRequestSubmit(eventParams);
      trackQuoteRequestConversion(eventParams);
      finishSubmission("rifas-quote");
      setState({ status: "ok", reference: result.reference });
    } catch {
      trackAnalyticsEvent("form_error", { form_type: "rifas_quote", error_type: "delivery" });
      setState({
        status: "error",
        message:
          "No pudimos confirmar la recepción. Tus datos siguen aquí; revisa tu conexión y vuelve a intentar.",
      });
    } finally {
      sending.current = false;
    }
  }

  if (state.status === "ok") {
    return (
      <div role="status" className={`${styles.formStatus} ${styles.formOk}`}>
        <strong>Solicitud recibida.</strong> Tu referencia es <b>{state.reference}</b>. El equipo
        comercial revisará tu solicitud y te responderá por correo o WhatsApp en horario de atención
        ({siteConfig.business.hoursDisplay}). Si es urgente, escríbenos a{" "}
        <a
          href={`${siteConfig.social.whatsapp}?text=${encodeURIComponent(`Hola Zyteron, envié la solicitud ${state.reference} para mi plataforma de rifas y sorteos.`)}`}
          target="_blank"
          rel="noopener noreferrer"
          data-analytics-event="click_whatsapp"
        >
          WhatsApp
        </a>
        .
      </div>
    );
  }

  const disabled = state.status === "sending";

  return (
    <form
      className={styles.form}
      onSubmit={onSubmit}
      onFocusCapture={markStarted}
      noValidate
      aria-describedby="rifas-form-note"
    >
      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="rf-name">Nombre</label>
          <input
            id="rf-name"
            name="contactName"
            autoComplete="name"
            required
            aria-invalid={Boolean(errors.contactName)}
          />
          {errors.contactName ? <span className={styles.error}>{errors.contactName}</span> : null}
        </div>
        <div className={styles.field}>
          <label htmlFor="rf-brand">Empresa o marca</label>
          <input
            id="rf-brand"
            name="brand"
            autoComplete="organization"
            required
            aria-invalid={Boolean(errors.brand)}
          />
          {errors.brand ? <span className={styles.error}>{errors.brand}</span> : null}
        </div>
      </div>
      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="rf-email">Correo electrónico</label>
          <input
            id="rf-email"
            name="contactEmail"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(errors.contactEmail)}
          />
          {errors.contactEmail ? <span className={styles.error}>{errors.contactEmail}</span> : null}
        </div>
        <div className={styles.field}>
          <label htmlFor="rf-phone">Teléfono o WhatsApp</label>
          <input
            id="rf-phone"
            name="contactWhatsapp"
            type="tel"
            autoComplete="tel"
            placeholder="+56 9 1234 5678"
            required
            aria-invalid={Boolean(errors.contactWhatsapp)}
          />
          {errors.contactWhatsapp ? (
            <span className={styles.error}>{errors.contactWhatsapp}</span>
          ) : null}
        </div>
      </div>

      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="rf-plan">Plan de interés</label>
          <select
            id="rf-plan"
            name="plan"
            value={plan}
            onChange={(event) => setPlan(event.target.value)}
          >
            {RAFFLE_TIERS.map((tier) => (
              <option key={tier.id} value={tier.id}>
                {PUBLIC_PRICES_VISIBLE
                  ? `${tier.name} · desde ${formatRaffleClp(tier.developmentFrom)} + IVA`
                  : tier.name}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="rf-type">Tipo de plataforma</label>
          <select id="rf-type" name="platformType" defaultValue={PLATFORM_TYPES[0]}>
            {PLATFORM_TYPES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="rf-campaigns">Cantidad estimada de campañas</label>
          <select id="rf-campaigns" name="campaigns" defaultValue={CAMPAIGNS[0]}>
            {CAMPAIGNS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="rf-volume">Volumen de operaciones esperado</label>
          <select id="rf-volume" name="volume" defaultValue={VOLUMES[3]}>
            {VOLUMES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className={`${styles.field} ${styles.fieldset}`}>
        <legend>Integraciones requeridas</legend>
        <div className={styles.checks}>
          {INTEGRATIONS.map((item) => (
            <label key={item}>
              <input
                type="checkbox"
                checked={integrations.includes(item)}
                onChange={(event) =>
                  setIntegrations((current) =>
                    event.target.checked
                      ? [...current, item]
                      : current.filter((value) => value !== item),
                  )
                }
              />
              {item}
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.fieldRow}>
        {[
          { id: "rf-roulette", name: "roulette", label: "¿Necesitas ruleta digital?" },
          { id: "rf-water", name: "water", label: "¿Necesitas modalidad al agua?" },
          { id: "rf-wa", name: "whatsapp", label: "¿Necesitas WhatsApp?" },
        ].map((field) => (
          <div className={styles.field} key={field.id}>
            <label htmlFor={field.id}>{field.label}</label>
            <select id={field.id} name={field.name} defaultValue="No sé">
              <option>Sí</option>
              <option>No</option>
              <option>No sé</option>
            </select>
          </div>
        ))}
        <div className={styles.field}>
          <label htmlFor="rf-domain">¿Ya tienes dominio?</label>
          <select id="rf-domain" name="hasDomain" defaultValue="No sé">
            <option>Sí</option>
            <option>No</option>
            <option>No sé</option>
          </select>
        </div>
      </div>

      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="rf-logo">¿Tienes logo y marca definidos?</label>
          <select id="rf-logo" name="hasLogo" defaultValue="No sé">
            <option>Sí</option>
            <option>No</option>
            <option>No sé</option>
          </select>
        </div>
        {PUBLIC_PRICES_VISIBLE ? (
          <div className={styles.field}>
            <label htmlFor="rf-budget">Presupuesto de desarrollo</label>
            <select id="rf-budget" name="budget" defaultValue={BUDGETS[3].label}>
              {BUDGETS.map((item) => (
                <option key={item.value}>{item.label}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="rf-deadline">¿Cuándo te gustaría lanzar?</label>
        <select id="rf-deadline" name="deadline" defaultValue={DEADLINES[3].label}>
          {DEADLINES.map((item) => (
            <option key={item.value}>{item.label}</option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor="rf-notes">Observaciones</label>
        <textarea
          id="rf-notes"
          name="notes"
          maxLength={1200}
          placeholder="Cuéntanos tu campaña, plazos o integraciones que necesitas."
        />
        <span className={styles.hint}>No incluyas RUT, datos bancarios ni claves.</span>
      </div>

      {/* Campo señuelo antiespam: las personas no lo ven ni lo completan. */}
      <div className={styles.hp} aria-hidden="true">
        <label htmlFor="rf-website">Sitio web</label>
        <input id="rf-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className={styles.field}>
        <div className={styles.checks}>
          <label>
            <input type="checkbox" name="consent" aria-invalid={Boolean(errors.consent)} />
            Autorizo a Zyteron a usar estos datos para responder mi solicitud.
          </label>
        </div>
        {errors.consent ? <span className={styles.error}>{errors.consent}</span> : null}
      </div>

      {state.status === "error" ? (
        <div role="alert" className={`${styles.formStatus} ${styles.formFail}`}>
          {state.message}
        </div>
      ) : null}

      <div className={styles.submitRow}>
        <button type="submit" className="design-button" disabled={disabled}>
          {disabled ? "Enviando…" : "Cotizar mi plataforma"}
        </button>
        <p id="rifas-form-note" className={styles.consent}>
          Valores en CLP + IVA. Tus datos se usan solo para responder esta solicitud, según nuestra{" "}
          <a href="/privacidad">política de privacidad</a>.
        </p>
      </div>
    </form>
  );
}
