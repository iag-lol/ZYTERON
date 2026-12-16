"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Info, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ADDON_PRICE_AMOUNTS,
  CORPORATE_SCOPE_NOTE,
  PLAN_CATALOG,
  PRICING_NOTE,
  clp,
  type AddonId,
} from "@/config/pricing";
import { trackAnalyticsEvent } from "@/lib/analytics/google-ads";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import {
  PROJECT_TYPES,
  FEATURE_GROUPS,
  MAINTENANCE_OPTIONS,
  CORPORATE_ESTIMATE_MESSAGE,
  addonName,
  addonMonthly,
  calculatorEstimate,
  initialSelection,
  type ProjectType,
} from "@/lib/commercial/calculator";

export function PriceCalculator({ config, planId }: { config?: string; planId?: string }) {
  const [initial] = useState(() => initialSelection(config, planId));
  const [projectType, setProjectType] = useState<ProjectType>(initial.projectType);
  const [extraPages, setExtraPages] = useState(initial.extraPages);
  const [extraSections, setExtraSections] = useState(initial.extraSections);
  const [selected, setSelected] = useState<AddonId[]>(initial.selected);
  const [maintenance, setMaintenance] = useState(initial.maintenance);
  const [tracked, setTracked] = useState(false);

  const {
    project,
    oneTimeTotal,
    monthlyTotal,
    activeFeatures,
    needsDiscovery,
    quoteHref,
    whatsapp,
    yearOne,
  } = useMemo(
    () => calculatorEstimate({ projectType, extraPages, extraSections, selected, maintenance }),
    [projectType, extraPages, extraSections, selected, maintenance],
  );
  const plan = PLAN_CATALOG.find((item) => item.id === project.planId);

  function markInteraction() {
    if (tracked) return;
    setTracked(true);
    trackAnalyticsEvent("calculator_start", { page_path: "/calculadora-precio-pagina-web" });
  }

  function toggleFeature(id: AddonId) {
    markInteraction();
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function finish() {
    markInteraction();
    trackAnalyticsEvent("calculator_complete", {
      service_line: ["sistema", "avanzado"].includes(projectType)
        ? "sistemas_automatizacion"
        : "web_ecommerce",
      page_path: "/calculadora-precio-pagina-web",
      plan_id: projectType,
      project_type: projectType,
      ...(needsDiscovery ? {} : { estimate: oneTimeTotal, currency: "CLP" }),
    });
  }
  function reset() {
    setProjectType("web-basica");
    setExtraPages(0);
    setExtraSections(0);
    setSelected([]);
    setMaintenance("none");
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)] lg:items-start">
      <div className="sticky top-[4.4rem] z-20 flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white p-3 shadow-md lg:hidden">
        <div aria-live="polite" className="text-xs text-slate-600">
          <p className="font-bold text-slate-900">
            {needsDiscovery ? "A medida" : "Desde " + clp(oneTimeTotal) + " + IVA"}
          </p>
          {monthlyTotal > 0 ? (
            <span>+ {clp(monthlyTotal)} + IVA / mes</span>
          ) : (
            <span>{plan?.name}</span>
          )}
        </div>
        <a
          href="#mi-resumen"
          className="rounded-lg bg-blue-700 px-3 py-3 text-sm font-semibold text-white"
        >
          Ver resumen
        </a>
      </div>
      <div className="min-w-0 space-y-5">
        <fieldset className="card-premium min-w-0 p-4 sm:p-6">
          <legend className="px-1 text-sm font-extrabold text-slate-900">
            1. ¿Qué tipo de proyecto necesitas?
          </legend>
          <div className="mt-4 grid grid-cols-1 gap-2 min-[365px]:grid-cols-2 sm:gap-3">
            {PROJECT_TYPES.map((item) => {
              const active = item.id === projectType;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    markInteraction();
                    setProjectType(item.id);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border p-3 text-left transition-colors sm:p-4",
                    active
                      ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                      : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{item.label}</span>
                    {active ? <Check className="h-4 w-4 shrink-0 text-blue-600" /> : null}
                  </span>
                  <span className="mt-1 hidden text-xs leading-relaxed text-slate-600 sm:block">
                    {item.description}
                  </span>
                  <span className="mt-2 block text-xs font-semibold text-blue-700 sm:text-sm">
                    Desde {clp(item.base)} + IVA
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="card-premium min-w-0 p-4 sm:p-6">
          <legend className="px-1 text-sm font-extrabold text-slate-900">
            2. ¿Cuántas páginas o secciones adicionales?
          </legend>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {project.label} incluye aproximadamente {project.pages}{" "}
            {project.pages === 1 ? "página" : "páginas"}. Suma aquí lo que necesites por sobre esa
            base.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="extra-pages" className="text-xs font-semibold text-slate-700">
                Páginas adicionales · {clp(ADDON_PRICE_AMOUNTS.extraPage)} + IVA cada una
              </label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="extra-pages"
                  type="range"
                  min={0}
                  max={15}
                  value={extraPages}
                  onChange={(event) => {
                    markInteraction();
                    setExtraPages(Number(event.target.value));
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-700"
                />
                <output
                  htmlFor="extra-pages"
                  className="w-16 shrink-0 rounded-lg border border-slate-200 bg-slate-50 py-1 text-center text-sm font-bold text-slate-900"
                >
                  +{extraPages}
                </output>
              </div>
            </div>

            <div>
              <label htmlFor="extra-sections" className="text-xs font-semibold text-slate-700">
                Secciones adicionales · {clp(ADDON_PRICE_AMOUNTS.extraSection)} + IVA cada una
              </label>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="extra-sections"
                  type="range"
                  min={0}
                  max={15}
                  value={extraSections}
                  onChange={(event) => {
                    markInteraction();
                    setExtraSections(Number(event.target.value));
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-700"
                />
                <output
                  htmlFor="extra-sections"
                  className="w-16 shrink-0 rounded-lg border border-slate-200 bg-slate-50 py-1 text-center text-sm font-bold text-slate-900"
                >
                  +{extraSections}
                </output>
              </div>
            </div>
          </div>
        </fieldset>

        <fieldset className="card-premium min-w-0 p-4 sm:p-6">
          <legend className="px-1 text-sm font-extrabold text-slate-900">
            3. ¿Qué funcionalidades necesitas?
          </legend>
          <div className="mt-4 space-y-2">
            {FEATURE_GROUPS.map((group) => (
              <details
                key={group.category}
                className="rounded-lg border border-slate-200 p-3"
                open={
                  group.features.some((item) => initial.selected.includes(item.id)) || undefined
                }
              >
                <summary className="cursor-pointer text-sm font-semibold text-slate-800">
                  {group.category}{" "}
                  <span className="ml-1 text-xs text-blue-700">
                    {group.features.filter((item) => activeFeatures.includes(item)).length || ""}
                  </span>
                </summary>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {group.features.map((feature) => {
                    const included = feature.includedIn?.includes(projectType);
                    const active = selected.includes(feature.id);
                    const monthly = addonMonthly(feature.id);
                    return (
                      <button
                        key={feature.id}
                        type="button"
                        onClick={() => toggleFeature(feature.id)}
                        disabled={included}
                        aria-pressed={active && !included}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                          included
                            ? "cursor-not-allowed border-emerald-200 bg-emerald-50/60"
                            : active
                              ? "border-blue-500 bg-blue-50"
                              : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                            included
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : active
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-300 bg-white",
                          )}
                        >
                          {included || active ? <Check className="h-3 w-3" /> : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-900">
                            {addonName(feature.id)}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                            {included
                              ? "Ya incluido en este tipo de proyecto."
                              : feature.description}
                          </span>
                          {!included ? (
                            <span className="mt-1 block text-xs font-semibold text-slate-500">
                              + {clp(ADDON_PRICE_AMOUNTS[feature.id])} + IVA
                              {monthly > 0 ? ` · ${clp(monthly)} + IVA / mes` : ""}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </details>
            ))}
          </div>
        </fieldset>

        <fieldset className="card-premium min-w-0 p-4 sm:p-6">
          <legend className="px-1 text-sm font-extrabold text-slate-900">
            4. ¿Necesitas mantención mensual?
          </legend>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {MAINTENANCE_OPTIONS.map((option) => {
              const active = option.id === maintenance;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    markInteraction();
                    setMaintenance(option.id);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border p-3 text-left text-sm transition-colors",
                    active
                      ? "border-blue-500 bg-blue-50 font-bold text-slate-900"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50",
                  )}
                >
                  {option.label}
                  {option.amount > 0 ? (
                    <span className="mt-0.5 block text-xs font-semibold text-slate-500">
                      Desde {clp(option.amount)} + IVA / mes
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <aside id="mi-resumen" className="min-w-0 scroll-mt-40 lg:sticky lg:top-24">
        <div className="card-premium overflow-hidden">
          <div className="bg-gradient-to-br from-blue-900 to-blue-700 p-6 text-white">
            {needsDiscovery ? (
              <>
                <p className="text-xs font-bold tracking-widest text-blue-200 uppercase">
                  Proyecto corporativo
                </p>
                <p className="mt-2 text-xl leading-snug font-extrabold">
                  {CORPORATE_ESTIMATE_MESSAGE}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-blue-100">
                  Con este alcance el valor se define después de analizar procesos, módulos,
                  perfiles de usuario, integraciones y volumen de operación.
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-bold tracking-widest text-blue-200 uppercase">
                  Desarrollo desde
                </p>
                <p className="mt-2 text-3xl leading-tight font-extrabold">{clp(oneTimeTotal)}</p>
                <p className="text-sm text-blue-100">+ IVA · valor referencial</p>
                <p className="mt-3 text-xs leading-relaxed text-blue-100">
                  Pago único por el desarrollo de {project.label.toLowerCase()}.
                </p>
              </>
            )}
            {monthlyTotal > 0 ? (
              <p className="mt-3 rounded-lg bg-white/10 p-2.5 text-xs font-semibold text-white">
                + {clp(monthlyTotal)} + IVA mensual por servicios recurrentes
              </p>
            ) : null}
          </div>

          <div className="space-y-3 p-5">
            <div className="space-y-2 pt-2">
              <Button
                asChild
                className="btn-primary-glow w-full gap-2 bg-blue-700 font-bold text-white hover:bg-blue-800"
              >
                <Link href={quoteHref} onClick={finish} prefetch={false}>
                  {needsDiscovery ? "Solicitar levantamiento" : "Pedir propuesta"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <a
                href={whatsapp}
                onClick={finish}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-center text-sm font-semibold text-emerald-900"
              >
                <WhatsAppIcon className="size-4" /> Enviar por WhatsApp
              </a>
              <Button
                asChild
                variant="outline"
                className="w-full border-slate-300 font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Link href={project.planHref}>Ver qué incluye este servicio</Link>
              </Button>
              <button
                type="button"
                onClick={reset}
                className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800"
              >
                <RotateCcw className="h-3 w-3" /> Reiniciar
              </button>
            </div>

            {!needsDiscovery && (
              <div className="rounded-lg bg-blue-50 p-3 text-xs leading-relaxed text-slate-700">
                <strong>Primer año desde {clp(yearOne)} + IVA</strong>
                <p>
                  Desarrollo
                  {monthlyTotal
                    ? " y 12 meses de los servicios elegidos"
                    : " sin servicios mensuales seleccionados"}
                  . Dominio, hosting y terceros se cotizan aparte.
                </p>
              </div>
            )}
            <p className="text-xs font-bold tracking-widest text-slate-500 uppercase">
              Incluye en tu estimación
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                {project.label} ({project.pages} {project.pages === 1 ? "página" : "páginas"} base)
              </li>
              {extraPages > 0 ? (
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                  {extraPages} {extraPages === 1 ? "página adicional" : "páginas adicionales"}
                </li>
              ) : null}
              {extraSections > 0 ? (
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                  {extraSections}{" "}
                  {extraSections === 1 ? "sección adicional" : "secciones adicionales"}
                </li>
              ) : null}
              {maintenance !== "none" && <li>{maintenance}</li>}
              {activeFeatures.map((feature) => (
                <li key={feature.id} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                  {addonName(feature.id)}
                </li>
              ))}
            </ul>

            {plan ? (
              <p className="rounded-lg bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600">
                Base: {plan.name} · {plan.price} · {plan.deadline}
              </p>
            ) : null}

            <p className="flex items-start gap-2 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {needsDiscovery ? CORPORATE_SCOPE_NOTE : PRICING_NOTE}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
