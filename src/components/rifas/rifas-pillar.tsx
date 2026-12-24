import Link from "next/link";
import { ArrowRight, Check, MessageCircle } from "lucide-react";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";
import { containsPrice } from "@/lib/public-prices";
import {
  COMMISSION_NOTE,
  LEGAL_NOTE,
  MONTHLY_SCOPE,
  PRICE_NOTE,
  RAFFLE_TIERS,
  RIFAS_DEMO_PATH,
  RIFAS_LAST_UPDATED,
  RIFAS_LAST_UPDATED_LABEL,
  RIFAS_PATH,
  ROLE_NOTE,
  SEPARATE_COSTS,
  formatRaffleClp,
} from "@/config/rifas-sorteos";
import {
  RIFAS_BENEFITS,
  RIFAS_COMPLIANCE_ITEMS,
  RIFAS_DRAW_MODES,
  RIFAS_EMAIL_ITEMS,
  RIFAS_FAQS,
  RIFAS_HIGHLIGHTS,
  RIFAS_META,
  RIFAS_RELATED_SERVICES,
  RIFAS_SECURITY_ITEMS,
  RIFAS_STEPS,
  RIFAS_SUBPAGES,
  RIFAS_TRANSPARENCY,
  RIFAS_WHATSAPP_ITEMS,
} from "@/content/rifas-sorteos";
import { buildRifasPillarJsonLd } from "@/lib/rifas-seo";
import { RifasEvents } from "./rifas-events";
import { RifasQuoteForm } from "./rifas-quote-form";
import { AdminMockup, PlatformMockup, StaticWheel } from "./visuals";
import styles from "./rifas.module.css";

const WHATSAPP_HREF = `${siteConfig.social.whatsapp}?text=${encodeURIComponent(
  "Hola Zyteron, quiero información sobre una plataforma de rifas, sorteos y stickers digitales.",
)}`;

type Cell = string | boolean;
const COMPARISON: Array<{ label: string; values: [Cell, Cell, Cell] }> = [
  { label: "Campañas activas", values: ["1", "Múltiples simultáneas", "Múltiples simultáneas"] },
  { label: "Catálogo de stickers, carrito y pasarela compatible", values: [true, true, true] },
  { label: "Números únicos con prevención de duplicados", values: [true, true, true] },
  { label: "Confirmaciones automáticas por correo", values: [true, true, true] },
  { label: "Exportación de registros", values: ["Excel", "Avanzada", "Avanzada"] },
  {
    label: "Panel administrativo",
    values: ["Panel base", "Dashboard comercial avanzado", "Dashboard + roles y permisos"],
  },
  { label: "Portal de compradores", values: [false, true, true] },
  { label: "Cupones y descuentos", values: [false, true, true] },
  { label: "Google Analytics 4 y Meta Pixel", values: [false, true, true] },
  { label: "Códigos QR de verificación", values: [false, true, true] },
  { label: "Ruleta digital", values: [false, true, "Con personalización visual avanzada"] },
  { label: "Modalidad de sorteo «al agua»", values: [false, true, true] },
  { label: "Sorteos con múltiples premios", values: [false, false, true] },
  { label: "Pantalla para transmisiones en vivo", values: [false, false, true] },
  { label: "WhatsApp Business API (sujeta a aprobación)", values: [false, false, true] },
  { label: "Sistema de referidos", values: [false, false, true] },
  { label: "Auditoría avanzada e historial de operaciones", values: [false, false, true] },
  { label: "Integraciones mediante API", values: [false, false, true] },
  {
    label: "SEO",
    values: ["SEO técnico inicial", "SEO avanzado", "SEO técnico especializado"],
  },
  { label: "Soporte prioritario", values: [false, false, true] },
];

function renderCell(value: Cell) {
  if (value === true)
    return (
      <span className={styles.yes}>
        <span aria-hidden="true">✓</span>
        <span className="sr-only">Incluido</span>
      </span>
    );
  if (value === false)
    return (
      <span className={styles.no}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">No incluido</span>
      </span>
    );
  return value;
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className={styles.checkList}>
      {items.map((item) => (
        <li key={item}>
          <Check size={16} aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function RifasPillar() {
  return (
    <main className={styles.page}>
      <JsonLd id="rifas-pillar-schema" data={buildRifasPillarJsonLd()} />
      <RifasEvents view="view_raffle_service" pricingAnchorId="planes" />

      {/* ------------------------------------------------------------ Hero */}
      <section className={styles.hero} aria-labelledby="rifas-h1">
        <Container>
          <nav aria-label="Ruta de navegación">
            <ol className={styles.crumbs}>
              <li>
                <Link href="/">Inicio</Link>
              </li>
              <li>
                <Link href="/servicios">Servicios</Link>
              </li>
              <li aria-current="page">Desarrollo web para rifas y sorteos</li>
            </ol>
          </nav>
          <div className={styles.heroGrid}>
            <div>
              <p className="eyebrow">Plataformas para campañas promocionales autorizadas</p>
              <h1 id="rifas-h1" className={styles.heroTitle}>
                {RIFAS_META.h1}
              </h1>
              <p className={styles.heroSub}>{RIFAS_META.subtitle}</p>
              <div className={styles.actions}>
                <a href="#cotizar" className="design-button">
                  Cotizar mi plataforma <ArrowRight size={16} aria-hidden="true" />
                </a>
                <a href="#planes" className="design-button is-ghost">
                  Ver planes y precios
                </a>
                <Link href={RIFAS_DEMO_PATH} className="design-button is-ghost">
                  Explorar demostración
                </Link>
                <a
                  href={WHATSAPP_HREF}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="design-button is-ghost"
                  data-analytics-event="click_whatsapp"
                >
                  <MessageCircle size={16} aria-hidden="true" /> Hablar con un especialista
                </a>
              </div>
              <p className={styles.answer}>
                <strong>Respuesta directa</strong>
                {RIFAS_META.directAnswer}
              </p>
              <ul className={styles.highlights} aria-label="Condiciones comerciales destacadas">
                {RIFAS_HIGHLIGHTS.filter(
                  (item) => PUBLIC_PRICES_VISIBLE || !containsPrice(item.value),
                ).map((item) => (
                  <li key={item.label}>
                    <span>{item.label}</span>
                    <b>{item.value}</b>
                  </li>
                ))}
              </ul>
            </div>
            <PlatformMockup />
          </div>
        </Container>
      </section>

      {/* --------------------------------------------------- Cómo funciona */}
      <section id="como-funciona" className={styles.section} aria-labelledby="como-funciona-h2">
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Cómo funciona</p>
            <h2 id="como-funciona-h2">
              Cómo funciona una plataforma de stickers digitales en campañas autorizadas
            </h2>
            <p className={styles.lead}>
              Un recorrido de ocho pasos, desde la configuración de la campaña hasta la publicación
              transparente del resultado.
            </p>
          </div>
          <ol className={styles.steps}>
            {RIFAS_STEPS.map((step) => (
              <li key={step.title} className={styles.step}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <p className={styles.notice}>
            <strong>Rol de Zyteron.</strong> {ROLE_NOTE}
          </p>
        </Container>
      </section>

      {/* ------------------------------------------------------------ Planes */}
      <section
        id="planes"
        className={`${styles.section} ${styles.sectionAlt}`}
        aria-labelledby="planes-h2"
      >
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Planes de desarrollo</p>
            <h2 id="planes-h2">
              {PUBLIC_PRICES_VISIBLE
                ? "Planes y precios para tu plataforma de rifas y sorteos"
                : "Planes para tu plataforma de rifas y sorteos"}
            </h2>
            <p className={styles.lead}>
              {PUBLIC_PRICES_VISIBLE
                ? "Separamos el desarrollo inicial (pago único) de la mensualidad de infraestructura y soporte, para que sepas qué pagas por construir y qué pagas por operar."
                : "Elige el plan que se ajusta a tu campaña y solicita una cotización sin costo: te respondemos con una propuesta según tu alcance, volumen e integraciones."}{" "}
              {PUBLIC_PRICES_VISIBLE ? PRICE_NOTE : null}
            </p>
          </div>
          <div className={styles.plans}>
            {RAFFLE_TIERS.map((tier) => (
              <article
                key={tier.id}
                className={`${styles.plan} ${tier.recommended ? styles.planRecommended : ""}`}
                aria-labelledby={`plan-${tier.id}`}
              >
                {tier.recommended ? <span className={styles.badge}>Recomendado</span> : null}
                <h3 id={`plan-${tier.id}`}>{tier.name}</h3>
                <p className={styles.planAudience}>{tier.audience}</p>
                {PUBLIC_PRICES_VISIBLE ? (
                  <div className={styles.priceBlock}>
                    <span className={styles.priceLabel}>Desarrollo desde</span>
                    <span className={styles.priceValue}>
                      {formatRaffleClp(tier.developmentFrom)} <small>+ IVA</small>
                    </span>
                    <div className={styles.priceMonthly}>
                      <span className={styles.priceLabel}>Mensualidad desde</span>
                      <span className={styles.priceValue}>
                        {formatRaffleClp(tier.monthlyFrom)} <small>+ IVA al mes</small>
                      </span>
                      <p className={styles.priceSplit}>
                        Infraestructura desde {formatRaffleClp(tier.infrastructureFrom)} + soporte
                        desde {formatRaffleClp(tier.supportFrom)}.
                      </p>
                    </div>
                  </div>
                ) : null}
                <p className={styles.featureLead}>{tier.includesBase ?? "Incluye:"}</p>
                <ul className={styles.features}>
                  {tier.features.map((feature) => (
                    <li key={feature}>
                      <Check size={14} aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className={styles.planCta}>
                  <a
                    href="#cotizar"
                    className={`design-button ${tier.recommended ? "" : "is-ghost"}`}
                    data-plan-id={tier.id}
                  >
                    Cotizar {tier.name.replace("Plan ", "")}
                  </a>
                </div>
              </article>
            ))}
          </div>

          <div className={styles.twoCol} style={{ marginTop: 32 }}>
            <div className={styles.panel}>
              <h3>Qué cubre la mensualidad</h3>
              <p style={{ marginTop: 0 }}>Según el contrato, la mensualidad contempla:</p>
              <CheckList items={MONTHLY_SCOPE} />
            </div>
            <div className={styles.panel}>
              <h3>Qué se cotiza por separado</h3>
              <p style={{ marginTop: 0 }}>
                Cuando corresponde, estos conceptos no están dentro del desarrollo ni de la
                mensualidad:
              </p>
              <CheckList items={SEPARATE_COSTS} />
              <p className={styles.consent} style={{ marginTop: 14 }}>
                No ofrecemos infraestructura ilimitada, desarrollos ilimitados ni consumos externos
                gratuitos. Los límites de capacidad se fijan por contrato.
              </p>
            </div>
          </div>

          <div
            id="comparar"
            className={styles.tableWrap}
            role="region"
            aria-label="Tabla comparativa de planes (desplazable)"
            tabIndex={0}
          >
            <table className={styles.table}>
              <caption>
                {PUBLIC_PRICES_VISIBLE
                  ? "Comparación de los tres planes de desarrollo (valores en CLP, sin IVA)"
                  : "Comparación de los tres planes de desarrollo"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Característica</th>
                  {RAFFLE_TIERS.map((tier) => (
                    <th key={tier.id} scope="col">
                      {tier.shortName}
                      {tier.recommended ? " (recomendado)" : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PUBLIC_PRICES_VISIBLE ? (
                  <>
                    <tr>
                      <th scope="row">Desarrollo desde (+ IVA)</th>
                      {RAFFLE_TIERS.map((tier) => (
                        <td key={tier.id}>{formatRaffleClp(tier.developmentFrom)}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Mensualidad desde (+ IVA)</th>
                      {RAFFLE_TIERS.map((tier) => (
                        <td key={tier.id}>{formatRaffleClp(tier.monthlyFrom)}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Infraestructura administrada desde (+ IVA)</th>
                      {RAFFLE_TIERS.map((tier) => (
                        <td key={tier.id}>{formatRaffleClp(tier.infrastructureFrom)}</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Soporte y mantenimiento desde (+ IVA)</th>
                      {RAFFLE_TIERS.map((tier) => (
                        <td key={tier.id}>{formatRaffleClp(tier.supportFrom)}</td>
                      ))}
                    </tr>
                  </>
                ) : null}
                {COMPARISON.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {row.values.map((value, index) => (
                      <td key={index}>{renderCell(value)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {PUBLIC_PRICES_VISIBLE ? (
            <p className={styles.consent} style={{ marginTop: 12 }}>
              Más detalle sobre cómo se compone el costo en{" "}
              <Link href={`${RIFAS_PATH}/precios`} className="text-link">
                precios de una plataforma de rifas
              </Link>
              .
            </p>
          ) : null}
        </Container>
      </section>

      {/* -------------------------------------------------------- Beneficios */}
      <section id="beneficios" className={styles.section} aria-labelledby="beneficios-h2">
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Beneficios de Zyteron</p>
            <h2 id="beneficios-h2">
              Una plataforma propia, sin comisión de Zyteron sobre tus ventas
            </h2>
            <p className={styles.lead}>{COMMISSION_NOTE}</p>
          </div>
          <ul className={styles.benefits}>
            {RIFAS_BENEFITS.map((benefit) => (
              <li key={benefit}>
                <Check size={16} aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ------------------------------------------------- Panel y operación */}
      <section
        id="panel"
        className={`${styles.section} ${styles.sectionAlt}`}
        aria-labelledby="panel-h2"
      >
        <Container>
          <div className={styles.twoCol}>
            <div>
              <div className={styles.sectionHead}>
                <p className="eyebrow">Administración independiente</p>
                <h2 id="panel-h2">Panel administrativo propio, desde cualquier dispositivo</h2>
                <p className={styles.lead}>
                  Revisa ventas, compradores y avance de cada campaña, exporta tus registros y
                  publica resultados desde un panel que solo tú controlas, con base de datos
                  independiente.
                </p>
              </div>
              <CheckList
                items={[
                  "Administración de compradores y pedidos",
                  "Barra de progreso calculada con registros reales",
                  "Exportación a Excel de los registros",
                  "Publicación de resultados y de su historial",
                  "Accesible desde computador, tablet y teléfono",
                ]}
              />
            </div>
            <AdminMockup />
          </div>
        </Container>
      </section>

      {/* ----------------------------------------------------------- Sorteos */}
      <section id="sorteos" className={styles.section} aria-labelledby="sorteos-h2">
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Modalidades de sorteo</p>
            <h2 id="sorteos-h2">Ruleta digital y sorteo «al agua» con resultados verificables</h2>
            <p className={styles.lead}>
              Dos formas de presentar el sorteo de una campaña autorizada, ambas con registro y
              trazabilidad.
            </p>
          </div>
          <div className={styles.twoCol}>
            <div className={styles.panel}>
              <div className={styles.wheelWrap}>
                <StaticWheel />
              </div>
              <h3>{RIFAS_DRAW_MODES.roulette.title}</h3>
              <CheckList items={RIFAS_DRAW_MODES.roulette.items} />
              <p style={{ marginTop: 14 }}>
                <Link href={RIFAS_DRAW_MODES.roulette.path} className="text-link">
                  Conoce la ruleta digital <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </p>
            </div>
            <div className={styles.panel}>
              <h3>{RIFAS_DRAW_MODES.water.title}</h3>
              <CheckList items={RIFAS_DRAW_MODES.water.items} />
              <p style={{ marginTop: 14 }}>
                <Link href={RIFAS_DRAW_MODES.water.path} className="text-link">
                  Qué es un sorteo al agua <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </p>
              <p className={styles.consent} style={{ marginTop: 14 }}>
                Puedes probar ambas con datos ficticios en la{" "}
                <Link href={RIFAS_DEMO_PATH} className="text-link">
                  demostración interactiva
                </Link>
                .
              </p>
            </div>
          </div>
          <p className={`${styles.notice} ${styles.noticeWarn}`}>
            <strong>Transparencia y límites.</strong> {RIFAS_TRANSPARENCY}
          </p>
        </Container>
      </section>

      {/* ---------------------------------------------------- Comunicaciones */}
      <section
        id="comunicaciones"
        className={`${styles.section} ${styles.sectionAlt}`}
        aria-labelledby="comunicaciones-h2"
      >
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Correo y WhatsApp</p>
            <h2 id="comunicaciones-h2">
              Comunicaciones automáticas con correo transaccional y WhatsApp oficial
            </h2>
            <p className={styles.lead}>
              Cada compra genera mensajes automáticos para el comprador. Evaluamos proveedores
              transaccionales compatibles con la actividad; WhatsApp se integra solo mediante la API
              oficial.
            </p>
          </div>
          <div className={styles.twoCol}>
            <div className={styles.panel}>
              <h3>Correo electrónico</h3>
              <CheckList items={RIFAS_EMAIL_ITEMS} />
            </div>
            <div className={styles.panel}>
              <h3>WhatsApp Business API</h3>
              <CheckList items={RIFAS_WHATSAPP_ITEMS} />
              <p className={styles.consent} style={{ marginTop: 14 }}>
                Integración incluida en el Plan Empresarial o como adicional, sujeta a aprobación
                del proveedor. Los mensajes sobre los límites contratados se cobran por separado.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* ------------------------------------- Seguridad y cumplimiento */}
      <section id="seguridad" className={styles.section} aria-labelledby="seguridad-h2">
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Seguridad y cumplimiento</p>
            <h2 id="seguridad-h2">Seguridad, trazabilidad y responsabilidades claras</h2>
            <p className={styles.lead}>
              Zyteron actúa exclusivamente como proveedor tecnológico. Estas son las medidas
              técnicas que aplicamos y las condiciones que debe cumplir una campaña antes de operar.
            </p>
          </div>
          <div className={styles.twoCol}>
            <div className={styles.panel}>
              <h3>Medidas técnicas</h3>
              <CheckList items={RIFAS_SECURITY_ITEMS} />
            </div>
            <div className={styles.panel}>
              <h3>Condiciones previas a una campaña real</h3>
              <CheckList items={RIFAS_COMPLIANCE_ITEMS} />
            </div>
          </div>
          <p className={`${styles.notice} ${styles.noticeWarn}`}>
            <strong>Importante.</strong> {LEGAL_NOTE}
          </p>
        </Container>
      </section>

      {/* ---------------------------------------------------------- Cobertura */}
      <section
        id="cobertura"
        className={`${styles.section} ${styles.sectionAlt}`}
        aria-labelledby="cobertura-h2"
      >
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Cobertura en todo Chile</p>
            <h2 id="cobertura-h2">
              Servicio tecnológico a distancia para organizadores de todo Chile
            </h2>
            <p className={styles.lead}>
              Trabajamos de forma remota con organizadores de cualquier región. Zyteron SpA tiene su
              oficina en Providencia, Santiago; no operamos sucursales en otras ciudades.
            </p>
            <p className={styles.regions}>
              Atendemos, entre otras, a Santiago, Antofagasta, Iquique, La Serena, Coquimbo,
              Valparaíso, Viña del Mar, Rancagua, Talca, Chillán, Concepción, Temuco, Valdivia,
              Puerto Montt y Punta Arenas.
            </p>
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- FAQ */}
      <section id="preguntas-frecuentes" className={styles.section} aria-labelledby="faq-h2">
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Preguntas frecuentes</p>
            <h2 id="faq-h2">Preguntas frecuentes sobre páginas web para rifas y sorteos</h2>
          </div>
          <div className={styles.faq}>
            {RIFAS_FAQS.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* -------------------------------------------------- Enlaces internos */}
      <section
        id="mas-informacion"
        className={`${styles.section} ${styles.sectionAlt}`}
        aria-labelledby="mas-h2"
      >
        <Container>
          <div className={styles.sectionHead}>
            <p className="eyebrow">Profundiza</p>
            <h2 id="mas-h2">Guías y servicios relacionados</h2>
          </div>
          <div className={styles.linkGrid}>
            {RIFAS_SUBPAGES.map((page) => (
              <Link key={page.slug} href={page.path} className={styles.linkCard}>
                <b>{page.breadcrumbLabel}</b>
                <span>{page.metaDescription}</span>
              </Link>
            ))}
            <Link href={RIFAS_DEMO_PATH} className={styles.linkCard}>
              <b>Demostración interactiva</b>
              <span>Recorre una plataforma de ejemplo con datos ficticios.</span>
            </Link>
          </div>
          <div className={styles.linkGrid} style={{ marginTop: 14 }}>
            {RIFAS_RELATED_SERVICES.map((item) => (
              <Link key={item.href} href={item.href} className={styles.linkCard}>
                <b>{item.label}</b>
                <span>{item.description}</span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------- Cotizar */}
      <section id="cotizar" className={styles.section} aria-labelledby="cotizar-h2">
        <Container>
          <div className={styles.formWrap}>
            <div>
              <p className="eyebrow">Cotización</p>
              <h2 id="cotizar-h2">Cotiza tu plataforma de rifas, sorteos y stickers digitales</h2>
              <p className={styles.lead}>
                Cuéntanos qué necesitas y el equipo comercial de Zyteron te responderá con una
                propuesta por escrito. No cobramos comisión sobre tus ventas.
              </p>
              <div className={styles.notice}>
                <strong>{siteConfig.legalName}</strong>
                <br />
                RUT {siteConfig.taxId} · {siteConfig.address.display}
                <br />
                Atención {siteConfig.business.hoursDisplay}
                <br />
                Contenido elaborado por el equipo de Zyteron. Revisa nuestra{" "}
                <Link href="/politica-editorial" className="text-link">
                  política editorial
                </Link>
                . Última actualización:{" "}
                <time dateTime={RIFAS_LAST_UPDATED}>{RIFAS_LAST_UPDATED_LABEL}</time>.
              </div>
            </div>
            <RifasQuoteForm origin="pilar-rifas-sorteos" />
          </div>
        </Container>
      </section>
    </main>
  );
}
