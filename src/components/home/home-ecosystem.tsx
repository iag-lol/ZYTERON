import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  LockKeyhole,
  Network,
  Workflow,
} from "lucide-react";
import { Container } from "@/components/layout/container";
import {
  homeIndustries,
  integrationGroups,
  integrationPlatformCount,
} from "@/content/home-ecosystem";
import { IndustryFlipCard } from "./industry-flip-card";
import styles from "./home-ecosystem.module.css";

export function HomeIndustriesSection() {
  return (
    <section id="rubros" className={styles.industries} aria-labelledby="rubros-title">
      <Container>
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>Cada rubro tiene su forma de trabajar</p>
          <h2 id="rubros-title">
            Tu organización es única.
            <br />
            <span>Tu solución también.</span>
          </h2>
          <p className={styles.intro}>
            Una tienda necesita vender. Una institución, atender a su comunidad. Una empresa,
            ordenar su operación. Diseñamos la web y los sistemas alrededor de lo que necesitas
            resolver.
          </p>
          <div className={styles.sectionLinks}>
            <span>Explora tu rubro y voltea la tarjeta</span>
            <a href="#integraciones">
              Ver integraciones <ArrowDown size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className={styles.industryGrid}>
          {homeIndustries.map((industry, index) => (
            <IndustryFlipCard key={industry.id} industry={industry} index={index} />
          ))}
        </div>
        <noscript>
          <p className={styles.noScript}>
            Desarrollamos páginas web, tiendas y sistemas para comercio, industria, transporte,
            salud, educación, municipalidades, fundaciones, clubes, turismo y servicios
            profesionales. <Link href="/contacto">Consulta por las soluciones para tu rubro.</Link>
          </p>
        </noscript>
        <div className={styles.industryFooter}>
          <p>
            <strong>¿Tu rubro no está aquí?</strong> El punto de partida es tu proceso, tu equipo y
            el objetivo que quieres lograr.
          </p>
          <Link href="/contacto?tipo=sistema&origen=inicio-rubros">
            Conversemos sobre tu proyecto <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </section>
  );
}

export function HomeIntegrationsSection() {
  const featured = integrationGroups.flatMap((group) =>
    group.platforms
      .filter((platform) => platform.featured)
      .map((platform) => ({ ...platform, category: group.name })),
  );
  return (
    <section
      id="integraciones"
      className={styles.integrations}
      aria-labelledby="integraciones-title"
    >
      <Container>
        <div className={styles.integrationHeading}>
          <div>
            <p className={styles.eyebrow}>Una operación conectada</p>
            <h2 id="integraciones-title">
              Tus herramientas.
              <br />
              <span>Trabajando juntas.</span>
            </h2>
          </div>
          <div className={styles.integrationIntro}>
            <p>
              Tu web puede ser el comienzo de un proceso completo: recibir una consulta, cobrar,
              registrar una venta y coordinar un despacho. Desarrollamos integraciones a medida con
              plataformas utilizadas por empresas en Chile.
            </p>
            <a href="#directorio-integraciones">
              Explorar las {integrationPlatformCount} plataformas{" "}
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <p className={styles.integrationScope}>
          Integraciones por proyecto, sujetas a evaluación técnica y acceso autorizado a cada
          plataforma.
        </p>
        <div className={styles.logoGrid}>
          {featured.map((platform) => (
            <a key={platform.id} href={`#plataforma-${platform.id}`} className={styles.logoCard}>
              <span className={styles.logoFrame}>
                <Image
                  src={`/home/integraciones/${platform.logo}`}
                  alt={`Logo de ${platform.name}`}
                  width={160}
                  height={64}
                  className={styles.brandLogo}
                  unoptimized
                />
              </span>
              <span className={styles.brandName}>{platform.name}</span>
              <span className={styles.brandCategory}>{platform.category}</span>
              <ArrowUpRight size={14} className={styles.brandArrow} aria-hidden="true" />
            </a>
          ))}
        </div>
        <p className={styles.brandNote}>
          Las marcas identifican plataformas que pueden evaluarse para una integración. No
          representan clientes, alianzas, certificaciones ni conectores ya implementados por
          Zyteron.
        </p>
        <div className={styles.workflowPanel}>
          <div className={styles.workflowTitle}>
            <Workflow size={21} aria-hidden="true" />
            <h3>Así se puede conectar tu operación</h3>
          </div>
          <div className={styles.workflowGrid}>
            <div>
              <span>01 / Venta online</span>
              <p>
                Tienda <ArrowRight aria-label="hacia" size={13} /> Pago{" "}
                <ArrowRight aria-label="hacia" size={13} /> ERP{" "}
                <ArrowRight aria-label="hacia" size={13} /> Despacho
              </p>
              <small>
                Un pedido puede activar el cobro, el registro comercial y la preparación del envío.
              </small>
            </div>
            <div>
              <span>02 / Atención comercial</span>
              <p>
                Formulario <ArrowRight aria-label="hacia" size={13} /> CRM{" "}
                <ArrowRight aria-label="hacia" size={13} /> Seguimiento
              </p>
              <small>
                La consulta puede llegar al equipo responsable con sus datos y próxima tarea.
              </small>
            </div>
            <div>
              <span>03 / Gestión interna</span>
              <p>
                Solicitud <ArrowRight aria-label="hacia" size={13} /> Aprobación{" "}
                <ArrowRight aria-label="hacia" size={13} /> Reporte
              </p>
              <small>
                Un flujo puede ordenar responsables, avisos y registros para revisar cada etapa.
              </small>
            </div>
          </div>
          <p className={styles.workflowNote}>
            Flujos ilustrativos. La propuesta confirma plataformas, datos, automatizaciones y
            pruebas incluidas.
          </p>
        </div>
      </Container>
    </section>
  );
}

export function HomeIntegrationDirectory() {
  return (
    <section
      id="directorio-integraciones"
      className={styles.directory}
      aria-labelledby="directorio-title"
    >
      <Container>
        <div className={styles.directoryHeader}>
          <div>
            <p className={styles.eyebrow}>El ecosistema, en un solo lugar</p>
            <h2 id="directorio-title">
              Encuentra las plataformas
              <br />
              con las que ya trabajas.
            </h2>
            <p className={styles.directoryIntro}>
              Un resumen de {integrationPlatformCount} plataformas y servicios para evaluar
              conexiones con tu web o sistema. Revisa qué aporta cada uno y abre su documentación
              oficial.
            </p>
          </div>
          <div className={styles.directoryCount}>
            <span>{integrationPlatformCount}</span>
            <p>
              plataformas y servicios
              <br />
              en {integrationGroups.length} áreas de trabajo
            </p>
          </div>
        </div>
        <nav className={styles.directoryNav} aria-label="Categorías de integraciones">
          {integrationGroups.map((group) => (
            <a href={`#categoria-${group.id}`} key={group.id}>
              {group.name}
            </a>
          ))}
        </nav>
        <div className={styles.directoryGrid}>
          {integrationGroups.map((group, index) => (
            <article key={group.id} id={`categoria-${group.id}`} className={styles.directoryGroup}>
              <div className={styles.groupHeading}>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{group.name}</h3>
              </div>
              <p className={styles.groupDescription}>{group.description}</p>
              <ul>
                {group.platforms.map((platform) => (
                  <li key={platform.id} id={`plataforma-${platform.id}`}>
                    <a
                      href={platform.docs}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${platform.name}: documentación oficial (abre en otra pestaña)`}
                    >
                      {platform.name}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                    <p>{platform.use}</p>
                  </li>
                ))}
              </ul>
              <details className={styles.requirements}>
                <summary>
                  Qué se necesita para integrar <ChevronDown size={15} aria-hidden="true" />
                </summary>
                <p>{group.requirement}</p>
              </details>
            </article>
          ))}
        </div>
        <div className={styles.integrationCta}>
          <div>
            <p className={styles.ctaEyebrow}>
              <Network size={17} aria-hidden="true" /> El siguiente paso es conectar lo importante
            </p>
            <h3>
              Cuéntanos qué usas.
              <br />
              Definamos qué necesita conectarse.
            </h3>
            <p>
              Revisamos el proceso, los accesos y la documentación. La propuesta detalla el alcance,
              los costos externos y cómo se comprobará el resultado.
            </p>
          </div>
          <div className={styles.ctaActions}>
            <Link href="/contacto?tipo=sistema&origen=inicio-integraciones">
              Evaluar mi integración <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <span>
              <LockKeyhole size={15} aria-hidden="true" /> Accesos y permisos definidos por proyecto
            </span>
          </div>
        </div>
        <div className={styles.integrationPrinciples}>
          {[
            "Permisos limitados a lo necesario",
            "Credenciales protegidas en el servidor",
            "Pruebas antes de activar el flujo",
          ].map((item) => (
            <p key={item}>
              <Check size={16} aria-hidden="true" />
              {item}
            </p>
          ))}
        </div>
      </Container>
    </section>
  );
}
