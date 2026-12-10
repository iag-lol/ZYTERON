"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { RIFAS_PATH } from "@/config/rifas-sorteos";
import {
  DEMO_PACKAGES,
  DEMO_TOTAL_NUMBERS,
  buildDemoSoldNumbers,
  cartTotal,
  formatTicket,
  pickFreeNumbers,
} from "@/lib/rifas-demo";
import { CarIllustration } from "../visuals";
import baseStyles from "../rifas.module.css";
import type { DrawOutcome } from "./draw-panel";
import styles from "./rifas-demo.module.css";

// La ruleta y el sorteo al agua se descargan solo al abrir esa pestaña.
const DrawPanel = dynamic(() => import("./draw-panel"), {
  ssr: false,
  loading: () => <p className={styles.small}>Cargando demostración del sorteo…</p>,
});

type Tab = "tienda" | "panel" | "sorteo" | "resultados";
const TABS: Array<{ id: Tab; label: string }> = [
  { id: "tienda", label: "1. Plataforma del comprador" },
  { id: "panel", label: "2. Panel administrativo" },
  { id: "sorteo", label: "3. Ruleta y sorteo al agua" },
  { id: "resultados", label: "4. Publicación de resultados" },
];

const clp = (n: number) => `$${new Intl.NumberFormat("es-CL").format(n)}`;
const nowLabel = () =>
  new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

const GALLERY = [
  { label: "Vista lateral, azul océano", color: "#1d3a78" },
  { label: "Vista lateral, gris grafito", color: "#3f4a5c" },
  { label: "Vista lateral, rojo ejemplo", color: "#9b2335" },
];

const SPECS: Array<[string, string]> = [
  ["Modelo", "SUV Demo 2026 (ficticio)"],
  ["Año", "2026"],
  ["Motor", "2.0 L (dato de ejemplo)"],
  ["Transmisión", "Automática"],
  ["Combustible", "Bencina"],
  ["Kilometraje", "0 km"],
  ["Puertas", "5"],
  ["Estado", "Premio de demostración"],
];

type Order = { id: string; numbers: number[]; total: number; status: string };
const SEED_ORDERS: Order[] = [
  { id: "#0003", numbers: [14, 15, 16], total: 6_000, status: "Confirmado" },
  { id: "#0002", numbers: [41], total: 2_000, status: "Confirmado" },
  { id: "#0001", numbers: [7, 8, 9, 10, 11], total: 9_000, status: "Confirmado" },
];

export function RifasDemo() {
  const baseSold = useMemo(() => buildDemoSoldNumbers(), []);
  const [tab, setTab] = useState<Tab>("tienda");
  const [photo, setPhoto] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [purchased, setPurchased] = useState<number[]>([]);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [step, setStep] = useState<"cart" | "gateway" | "done">("cart");
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [outcome, setOutcome] = useState<DrawOutcome | null>(null);
  const [audit, setAudit] = useState<Array<{ at: string; text: string }>>([
    { at: "09:00:00", text: "Campaña de ejemplo configurada (100 números, 3 paquetes)." },
  ]);
  const [exportMsg, setExportMsg] = useState("");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const sold = useMemo(() => new Set([...baseSold, ...purchased]), [baseSold, purchased]);
  const participants = useMemo(() => [...sold].sort((a, b) => a - b), [sold]);
  const progress = Math.round((sold.size / DEMO_TOTAL_NUMBERS) * 100);
  const total = cartTotal(selected.length);

  function logAudit(text: string) {
    setAudit((current) => [{ at: nowLabel(), text }, ...current].slice(0, 8));
  }

  function toggle(n: number) {
    if (sold.has(n) || step !== "cart") return;
    setSelected((current) =>
      current.includes(n) ? current.filter((x) => x !== n) : [...current, n].sort((a, b) => a - b),
    );
  }

  function addPackage(quantity: number) {
    if (step !== "cart") return;
    const taken = new Set([...sold, ...selected]);
    const extra = pickFreeNumbers(quantity, taken);
    setSelected((current) => [...current, ...extra].sort((a, b) => a - b));
  }

  function confirmPurchase() {
    const id = `#${String(orders.length + 1).padStart(4, "0")}`;
    const order: Order = { id, numbers: selected, total, status: "Confirmado (simulado)" };
    setOrders((current) => [order, ...current]);
    setPurchased((current) => [...current, ...selected]);
    setLastOrder(order);
    setSelected([]);
    setStep("done");
    logAudit(`Pedido ${id} registrado con ${order.numbers.length} sticker(es). Sin pago real.`);
  }

  function onTabKey(event: React.KeyboardEvent, index: number) {
    const move = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!move) return;
    event.preventDefault();
    const next = (index + move + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  }

  function onOutcome(result: DrawOutcome) {
    setOutcome(result);
    logAudit(
      `Sorteo ${result.record.mode === "ruleta" ? "con ruleta" : "al agua"} ejecutado. Registro ${result.record.id}.`,
    );
  }

  return (
    <div>
      <div role="tablist" aria-label="Secciones de la demostración" className={styles.tabs}>
        {TABS.map((item, index) => (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            className={styles.tab}
            onClick={() => setTab(item.id)}
            onKeyDown={(event) => onTabKey(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className={styles.panelWrap}>
        {/* ------------------------------------------------------ Tienda */}
        <div role="tabpanel" id="panel-tienda" aria-labelledby="tab-tienda" hidden={tab !== "tienda"}>
          <div className={styles.storeGrid}>
            <div style={{ display: "grid", gap: 24 }}>
              <div className={styles.card}>
                <h2>Campaña de ejemplo: SUV Demo 2026</h2>
                <div className={styles.gallery}>
                  <div className={styles.galleryMain}>
                    <CarIllustration color={GALLERY[photo].color} />
                  </div>
                  <div className={styles.thumbs} role="group" aria-label="Galería del vehículo">
                    {GALLERY.map((item, index) => (
                      <button
                        key={item.label}
                        type="button"
                        className={styles.thumb}
                        aria-pressed={photo === index}
                        aria-label={item.label}
                        onClick={() => setPhoto(index)}
                      >
                        <CarIllustration color={item.color} />
                      </button>
                    ))}
                  </div>
                  <p className={styles.small} style={{ margin: 0 }}>
                    Ilustraciones de ejemplo. En tu plataforma se publican las fotografías reales del premio.
                  </p>
                </div>
              </div>

              <div className={styles.card}>
                <h3>Ficha técnica (datos ficticios)</h3>
                <dl className={styles.specs}>
                  {SPECS.map(([term, value]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className={styles.card}>
                <h3>Elige tus stickers</h3>
                <ul className={styles.countdown} aria-label="Contador regresivo de ejemplo">
                  {[
                    ["12", "días"],
                    ["07", "horas"],
                    ["41", "min"],
                  ].map(([value, label]) => (
                    <li key={label}>
                      <b>{value}</b>
                      {label}
                    </li>
                  ))}
                </ul>
                <div className={styles.progressRow}>
                  <span>
                    {sold.size} de {DEMO_TOTAL_NUMBERS} stickers vendidos
                  </span>
                  <b>{progress}%</b>
                </div>
                <div className={baseStyles.progress} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Avance de ventas de la campaña de ejemplo">
                  <i style={{ width: `${progress}%` }} />
                </div>
                <div className={styles.packages} style={{ marginTop: 16 }}>
                  {DEMO_PACKAGES.filter((pack) => pack.quantity > 1).map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      className="design-button is-ghost"
                      onClick={() => addPackage(pack.quantity)}
                      disabled={step !== "cart"}
                    >
                      {pack.label} · {clp(pack.price)}
                    </button>
                  ))}
                </div>
                <div className={styles.numberGrid}>
                  {Array.from({ length: DEMO_TOTAL_NUMBERS }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={styles.number}
                      aria-pressed={selected.includes(n)}
                      aria-label={`Sticker ${formatTicket(n)}${sold.has(n) ? ", vendido" : selected.includes(n) ? ", en tu carrito" : ", disponible"}`}
                      disabled={sold.has(n)}
                      onClick={() => toggle(n)}
                    >
                      {formatTicket(n)}
                    </button>
                  ))}
                </div>
                <p className={styles.legend}>
                  <span>Disponible</span>
                  <span>En tu carrito (azul)</span>
                  <span>Vendido (tachado)</span>
                </p>
              </div>
            </div>

            <aside className={`${styles.card} ${styles.cart}`} aria-label="Carrito de compras simulado">
              <h3>Carrito simulado</h3>
              {step === "cart" ? (
                <>
                  {selected.length ? (
                    <ul className={styles.cartList}>
                      {selected.map((n) => (
                        <li key={n} className={styles.chip}>
                          {formatTicket(n)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={styles.small}>Elige uno o más stickers, o agrega un paquete.</p>
                  )}
                  <div className={styles.totalRow}>
                    <span>{selected.length} sticker(es)</span>
                    <b>{clp(total)}</b>
                  </div>
                  <p className={styles.small}>Precios ficticios en CLP. Paquetes aplicados automáticamente.</p>
                  <div className={styles.btnRow}>
                    <button type="button" className="design-button" disabled={!selected.length} onClick={() => setStep("gateway")}>
                      Ir a pagar (simulado)
                    </button>
                    {selected.length ? (
                      <button type="button" className="design-button is-ghost" onClick={() => setSelected([])}>
                        Vaciar
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}

              {step === "gateway" ? (
                <>
                  <div className={styles.gateway}>
                    <b>Pasarela de pago simulada</b>
                    <br />
                    No se procesa ningún pago ni se solicitan datos personales ni de tarjeta. En una plataforma real
                    aquí se redirige a la pasarela autorizada.
                  </div>
                  <div className={styles.totalRow}>
                    <span>Total a pagar (ficticio)</span>
                    <b>{clp(total)}</b>
                  </div>
                  <div className={styles.btnRow}>
                    <button type="button" className="design-button" onClick={confirmPurchase}>
                      Confirmar compra simulada
                    </button>
                    <button type="button" className="design-button is-ghost" onClick={() => setStep("cart")}>
                      Volver
                    </button>
                  </div>
                </>
              ) : null}

              {step === "done" && lastOrder ? (
                <div role="status">
                  <p>
                    <b>Compra simulada confirmada</b> · pedido {lastOrder.id}
                  </p>
                  <div className={styles.email}>
                    <p className={styles.small}>Correo de ejemplo enviado al comprador</p>
                    <p>
                      <b>Asunto:</b> Confirmación de compra — Campaña de ejemplo
                    </p>
                    <p>Tus stickers digitales:</p>
                    <ul className={styles.cartList} style={{ marginBottom: 0 }}>
                      {lastOrder.numbers.map((n) => (
                        <li key={n} className={styles.chip}>
                          {formatTicket(n)}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={styles.btnRow} style={{ marginTop: 14 }}>
                    <button type="button" className="design-button is-ghost" onClick={() => setStep("cart")}>
                      Nueva compra
                    </button>
                    <button type="button" className="design-button is-ghost" onClick={() => setTab("panel")}>
                      Ver en el panel
                    </button>
                  </div>
                </div>
              ) : null}
            </aside>
          </div>
        </div>

        {/* ------------------------------------------------------- Panel */}
        <div role="tabpanel" id="panel-panel" aria-labelledby="tab-panel" hidden={tab !== "panel"}>
          <div className={styles.statGrid}>
            <div className={styles.statCard}>
              <span>Stickers vendidos</span>
              <b>
                {sold.size} / {DEMO_TOTAL_NUMBERS}
              </b>
            </div>
            <div className={styles.statCard}>
              <span>Pedidos</span>
              <b>{orders.length}</b>
            </div>
            <div className={styles.statCard}>
              <span>Ventas de ejemplo</span>
              <b>{clp(orders.reduce((sum, order) => sum + order.total, 0))}</b>
            </div>
            <div className={styles.statCard}>
              <span>Campañas activas</span>
              <b>1</b>
            </div>
          </div>
          <div className={styles.storeGrid}>
            <div className={styles.card}>
              <h2>Pedidos y compradores</h2>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Pedido</th>
                      <th scope="col">Comprador</th>
                      <th scope="col">Stickers</th>
                      <th scope="col">Total</th>
                      <th scope="col">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td>{order.id}</td>
                        <td>Comprador de ejemplo {order.id.slice(1)}</td>
                        <td>{order.numbers.map(formatTicket).join(", ")}</td>
                        <td>{clp(order.total)}</td>
                        <td>{order.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className={styles.btnRow} style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="design-button is-ghost"
                  onClick={() =>
                    setExportMsg(
                      "En una plataforma real, aquí se descarga un archivo Excel con los registros. En la demostración no se genera ningún archivo.",
                    )
                  }
                >
                  Exportar a Excel (simulado)
                </button>
              </div>
              <p className={styles.small} role="status">
                {exportMsg}
              </p>
            </div>
            <div className={styles.card}>
              <h3>Registro de auditoría de ejemplo</h3>
              <ul className={styles.audit}>
                {audit.map((entry, index) => (
                  <li key={`${entry.at}-${index}`}>
                    <time>{entry.at}</time>
                    <span>{entry.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------ Sorteo */}
        <div role="tabpanel" id="panel-sorteo" aria-labelledby="tab-sorteo" hidden={tab !== "sorteo"}>
          {tab === "sorteo" ? (
            <div className={styles.drawGrid}>
              <DrawPanel participants={participants} onOutcome={onOutcome} />
              <div className={styles.card}>
                <h3>Registro verificable del último sorteo</h3>
                {outcome ? (
                  <dl className={styles.specs}>
                    <div>
                      <dt>Registro</dt>
                      <dd>{outcome.record.id}</dd>
                    </div>
                    <div>
                      <dt>Modalidad</dt>
                      <dd>{outcome.record.mode === "ruleta" ? "Ruleta digital" : "Sorteo al agua"}</dd>
                    </div>
                    <div>
                      <dt>Participantes</dt>
                      <dd>{outcome.record.participantCount}</dd>
                    </div>
                    <div>
                      <dt>Resultado</dt>
                      <dd>{formatTicket(outcome.record.winner)}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className={styles.small}>Ejecuta un sorteo para generar su registro.</p>
                )}
                {outcome ? (
                  <p className={styles.hash} style={{ marginTop: 12 }}>
                    SHA-256: {outcome.record.hash}
                  </p>
                ) : null}
                <p className={styles.small}>
                  El hash resume modalidad, instante, lista completa de participantes, secuencia de descartes y
                  resultado: cualquier cambio posterior altera el hash. En una plataforma real el registro se guarda
                  en el servidor para su auditoría.
                </p>
                <p className={styles.small}>
                  Su uso real depende de las bases, de las autorizaciones de la campaña y de la validación jurídica
                  del organizador.
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {/* ---------------------------------------------------- Resultados */}
        <div role="tabpanel" id="panel-resultados" aria-labelledby="tab-resultados" hidden={tab !== "resultados"}>
          {outcome ? (
            <div className={styles.resultCard}>
              <span className={styles.demoStamp}>Resultado de demostración</span>
              <h2 style={{ marginTop: 14 }}>Sorteo de la campaña de ejemplo</h2>
              <span className={styles.big}>{formatTicket(outcome.record.winner)}</span>
              <p>
                Modalidad: <b>{outcome.record.mode === "ruleta" ? "ruleta digital" : "sorteo al agua"}</b> ·
                Participantes: <b>{outcome.record.participantCount}</b>
              </p>
              <p className={styles.hash}>Registro {outcome.record.id} · SHA-256 {outcome.record.hash}</p>
              {outcome.discarded.length ? (
                <>
                  <h3 style={{ marginTop: 18 }}>Historial de números descartados</h3>
                  <p className={styles.history} style={{ textAlign: "left" }}>
                    {outcome.discarded.map(formatTicket).join(" · ")}
                  </p>
                </>
              ) : null}
              <p className={styles.small} style={{ marginTop: 14 }}>
                Premio ficticio: no se entrega ningún premio ni existe un ganador real.
              </p>
            </div>
          ) : (
            <div className={styles.resultCard}>
              <h2>Aún no hay resultados</h2>
              <p>Ejecuta un sorteo en la pestaña «Ruleta y sorteo al agua» para ver cómo se publica el resultado.</p>
              <button type="button" className="design-button" onClick={() => setTab("sorteo")}>
                Ir al sorteo
              </button>
            </div>
          )}
        </div>
      </div>

      <div className={styles.ctaBar}>
        <p>
          ¿Te sirve esta plataforma para tu campaña? La desarrollamos con tu marca, tu dominio y tu panel
          independiente. Zyteron no cobra comisión sobre tus ventas.
        </p>
        <div className={styles.btnRow}>
          <Link href={`${RIFAS_PATH}#cotizar`} className="design-button">
            Cotizar mi plataforma
          </Link>
          <Link href={`${RIFAS_PATH}#planes`} className="design-button is-ghost">
            Ver planes y precios
          </Link>
        </div>
      </div>
    </div>
  );
}
