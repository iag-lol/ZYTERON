import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { PUBLIC_PRICES_VISIBLE } from "@/config/price-visibility";
import {
  COMMISSION_NOTE,
  LEGAL_NOTE,
  RAFFLE_TIERS,
  RIFAS_DEMO_PATH,
  RIFAS_LAST_UPDATED,
  RIFAS_LAST_UPDATED_LABEL,
  RIFAS_PATH,
  formatRaffleClp,
} from "@/config/rifas-sorteos";
import { RIFAS_SUBPAGES, getRifasSubpage, type RifasSubpage } from "@/content/rifas-sorteos";
import { buildRifasSubpageJsonLd } from "@/lib/rifas-seo";
import { RifasEvents } from "./rifas-events";
import { RifasQuoteForm } from "./rifas-quote-form";
import styles from "./rifas.module.css";

export function RifasSubpageView({ page }: { page: RifasSubpage }) {
  const related = page.related
    .map((slug) => getRifasSubpage(slug))
    .filter((item): item is RifasSubpage => Boolean(item));
  const view = page.slug === "precios" ? "view_pricing" : "view_raffle_service";

  return (
    <main className={styles.page}>
      <JsonLd id={`rifas-${page.slug}-schema`} data={buildRifasSubpageJsonLd(page)} />
      <RifasEvents view={view} />

      <section className={styles.hero} aria-labelledby="rifas-sub-h1">
        <Container>
          <nav aria-label="Ruta de navegación">
            <ol className={styles.crumbs}>
              <li>
                <Link href="/">Inicio</Link>
              </li>
              <li>
                <Link href={RIFAS_PATH}>Desarrollo web para rifas y sorteos</Link>
              </li>
              <li aria-current="page">{page.breadcrumbLabel}</li>
            </ol>
          </nav>
          <p className="eyebrow">Plataformas para campañas promocionales autorizadas</p>
          <h1 id="rifas-sub-h1" className={styles.heroTitle} style={{ maxWidth: "28ch" }}>
            {page.h1}
          </h1>
          <p className={styles.heroSub}>{page.intro}</p>
          <div className={styles.actions}>
            <a href="#cotizar" className="design-button">
              {page.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
            </a>
            <Link href={RIFAS_DEMO_PATH} className="design-button is-ghost">
              Explorar demostración
            </Link>
          </div>
        </Container>
      </section>

      <section className={styles.section}>
        <Container>
          <div className={styles.subLayout}>
            <article className={styles.article}>
              {page.sections.map((section) => (
                <section key={section.heading}>
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.bullets ? (
                    <ul>
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}

              <section>
                <h2>Preguntas frecuentes</h2>
                <div className={styles.faq}>
                  {page.faqs.map((faq) => (
                    <details key={faq.question}>
                      <summary>{faq.question}</summary>
                      <p>{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </section>

              <p className={`${styles.notice} ${styles.noticeWarn}`}>
                <strong>Importante.</strong> {LEGAL_NOTE}
              </p>
              <p className={styles.consent} style={{ marginTop: 14 }}>
                Contenido elaborado por el equipo de {siteConfig.legalName}. Última actualización:{" "}
                <time dateTime={RIFAS_LAST_UPDATED}>{RIFAS_LAST_UPDATED_LABEL}</time>.
              </p>
            </article>

            <aside className={styles.aside} aria-label="Resumen comercial">
              <div className={styles.panel}>
                <h3>{PUBLIC_PRICES_VISIBLE ? "Planes desde" : "Planes"}</h3>
                <ul className={styles.checkList}>
                  {RAFFLE_TIERS.map((tier) => (
                    <li key={tier.id}>
                      <span aria-hidden="true">·</span>
                      <span>
                        <b>{tier.shortName}</b>
                        {PUBLIC_PRICES_VISIBLE ? (
                          <>
                            : {formatRaffleClp(tier.developmentFrom)} + IVA
                            <br />
                            <span className={styles.hint}>
                              Mensualidad desde {formatRaffleClp(tier.monthlyFrom)} + IVA
                            </span>
                          </>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className={styles.consent} style={{ marginTop: 12 }}>
                  {COMMISSION_NOTE}
                </p>
                <p style={{ marginTop: 12 }}>
                  <Link href={`${RIFAS_PATH}#planes`} className="text-link">
                    Comparar planes <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </p>
              </div>
              <div className={styles.panel}>
                <h3>Sigue leyendo</h3>
                <div className={styles.aside}>
                  {related.map((item) => (
                    <Link key={item.slug} href={item.path} className={styles.linkCard}>
                      <b>{item.breadcrumbLabel}</b>
                      <span>{item.metaDescription}</span>
                    </Link>
                  ))}
                  {RIFAS_SUBPAGES.length ? (
                    <Link href={RIFAS_PATH} className={styles.linkCard}>
                      <b>Visión general del servicio</b>
                      <span>Cómo funciona, planes, seguridad y preguntas frecuentes.</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            </aside>
          </div>
        </Container>
      </section>

      <section
        id="cotizar"
        className={`${styles.section} ${styles.sectionAlt}`}
        aria-labelledby="cotizar-sub-h2"
      >
        <Container>
          <div className={styles.formWrap}>
            <div>
              <p className="eyebrow">Cotización</p>
              <h2 id="cotizar-sub-h2">{page.ctaLabel}</h2>
              <p className={styles.lead}>
                Cuéntanos tu campaña y te enviaremos una propuesta por escrito. Zyteron no cobra
                comisión sobre tus ventas.
              </p>
            </div>
            <RifasQuoteForm origin={`rifas-${page.slug}`} />
          </div>
        </Container>
      </section>
    </main>
  );
}
