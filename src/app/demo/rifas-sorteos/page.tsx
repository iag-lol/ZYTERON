import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { RifasDemo } from "@/components/rifas/demo/rifas-demo";
import demoStyles from "@/components/rifas/demo/rifas-demo.module.css";
import { RifasEvents } from "@/components/rifas/rifas-events";
import { DEMO_NOTE, RIFAS_DEMO_PATH, RIFAS_PATH } from "@/config/rifas-sorteos";
import { createPageMetadata } from "@/lib/seo";

// La demostración se usa para convertir a potenciales clientes, no para
// posicionar: noindex evita contenido ficticio en Google. Sigue siendo
// rastreable (robots.txt lo permite) para que el buscador vea la directiva.
export const metadata: Metadata = createPageMetadata({
  title: "Demostración de plataforma de rifas y sorteos",
  description:
    "Demostración interactiva con datos ficticios de una plataforma de stickers digitales, panel administrativo, ruleta digital y sorteo al agua.",
  path: RIFAS_DEMO_PATH,
  noIndex: true,
});

export default function RifasDemoPage() {
  return (
    <main>
      <RifasEvents view="view_demo" />
      <div className={demoStyles.banner} role="note">
        <b>DEMOSTRACIÓN</b> · {DEMO_NOTE}
      </div>
      <Container>
        <div className={demoStyles.intro}>
          <nav aria-label="Ruta de navegación">
            <ol style={{ display: "flex", gap: 6, listStyle: "none", padding: 0, margin: "0 0 14px", fontSize: "0.8125rem" }}>
              <li>
                <Link href="/">Inicio</Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={RIFAS_PATH}>Desarrollo web para rifas y sorteos</Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Demostración</li>
            </ol>
          </nav>
          <p className="eyebrow">Demostración interactiva</p>
          <h1>Plataforma de rifas, sorteos y stickers digitales: recorre un ejemplo</h1>
          <p style={{ maxWidth: "62ch" }}>
            Explora cómo se ve y cómo funciona una plataforma de ejemplo: la tienda de stickers con carrito
            simulado, el panel administrativo, la ruleta digital, el sorteo al agua y la publicación de
            resultados. El premio, los números y los compradores son ficticios.
          </p>
        </div>
        <RifasDemo />
      </Container>
    </main>
  );
}
