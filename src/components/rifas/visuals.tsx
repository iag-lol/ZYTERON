import styles from "./rifas.module.css";

/**
 * Ilustraciones de ejemplo (vehículo ficticio, tienda, panel y ruleta).
 * Son componentes de servidor sin JavaScript de cliente: no afectan LCP ni INP.
 * Todo dato mostrado es ficticio y está rotulado como ejemplo.
 */

export function CarIllustration({
  className,
  color = "#1d3a78",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 480 200"
      className={className}
      role="img"
      aria-label="Ilustración de un automóvil ficticio usado como premio de ejemplo"
    >
      <ellipse cx="240" cy="184" rx="200" ry="9" fill="#0b1630" opacity="0.12" />
      <path
        d="M30 140 L30 118 Q30 108 42 104 L110 92 Q140 54 190 50 L310 50 Q350 52 372 84 L430 98 Q452 104 452 124 L452 140 Q452 148 444 148 L418 148 A36 36 0 0 0 346 148 L156 148 A36 36 0 0 0 84 148 L40 148 Q30 148 30 140 Z"
        fill={color}
      />
      <path
        d="M135 92 Q155 64 192 62 L242 62 L242 94 Z M254 62 L308 62 Q334 64 350 92 L254 94 Z"
        fill="#dbe7ff"
      />
      <path d="M30 122 L452 122" stroke="#0b1f44" strokeWidth="2" opacity="0.5" />
      <rect x="418" y="104" width="22" height="9" rx="3" fill="#fde68a" />
      <rect x="38" y="106" width="16" height="8" rx="3" fill="#fca5a5" />
      <g>
        <circle cx="120" cy="148" r="30" fill="#0b1630" />
        <circle cx="120" cy="148" r="14" fill="#cbd5e1" />
        <circle cx="120" cy="148" r="5" fill="#64748b" />
        <circle cx="382" cy="148" r="30" fill="#0b1630" />
        <circle cx="382" cy="148" r="14" fill="#cbd5e1" />
        <circle cx="382" cy="148" r="5" fill="#64748b" />
      </g>
    </svg>
  );
}

const SAMPLE_NUMBERS: Array<{ n: string; state: "free" | "sold" | "selected" }> = [
  { n: "001", state: "sold" },
  { n: "002", state: "free" },
  { n: "003", state: "sold" },
  { n: "004", state: "free" },
  { n: "005", state: "selected" },
  { n: "006", state: "free" },
  { n: "007", state: "free" },
  { n: "008", state: "sold" },
  { n: "009", state: "free" },
  { n: "010", state: "selected" },
  { n: "011", state: "free" },
  { n: "012", state: "sold" },
  { n: "013", state: "free" },
  { n: "014", state: "free" },
  { n: "015", state: "sold" },
  { n: "016", state: "free" },
  { n: "017", state: "free" },
  { n: "018", state: "free" },
];

/** Maqueta de una tienda de stickers digitales dentro de un marco de navegador. */
export function PlatformMockup() {
  return (
    <figure className={styles.figure}>
      <div className={styles.browser} role="img" aria-label="Maqueta ilustrativa de una plataforma de stickers digitales con premio, barra de progreso, números y carrito">
        <div className={styles.browserBar} aria-hidden="true">
          <i />
          <i />
          <i />
          <span className={styles.browserUrl}>tumarca.cl/campana-ejemplo</span>
        </div>
        <div className={styles.shop} aria-hidden="true">
          <div className={styles.shopHero}>
            <CarIllustration />
            <div className={styles.shopTitle}>
              <b>Campaña de ejemplo</b>
              <span>Premio ficticio</span>
            </div>
            <div className={styles.progress}>
              <i style={{ width: "62%" }} />
            </div>
          </div>
          <div className={styles.stickerGrid}>
            {SAMPLE_NUMBERS.map(({ n, state }) => (
              <span
                key={n}
                className={`${styles.sticker} ${
                  state === "sold" ? styles.stickerSold : state === "selected" ? styles.stickerSelected : ""
                }`}
              >
                {n}
              </span>
            ))}
          </div>
          <div className={styles.cartBar}>
            <span>Carrito · 2 stickers</span>
            <b>Pagar con pasarela</b>
          </div>
        </div>
      </div>
      <figcaption>Ilustración de ejemplo con datos ficticios. Tu plataforma se diseña con tu marca.</figcaption>
    </figure>
  );
}

/** Maqueta del panel administrativo con cifras ficticias. */
export function AdminMockup() {
  return (
    <figure className={styles.figure}>
      <div className={styles.browser} role="img" aria-label="Maqueta ilustrativa de un panel administrativo con indicadores, gráfico de ventas y listado de registros">
        <div className={styles.browserBar} aria-hidden="true">
          <i />
          <i />
          <i />
          <span className={styles.browserUrl}>tumarca.cl/panel</span>
        </div>
        <div className={styles.admin} aria-hidden="true">
          <div className={styles.adminSide}>
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className={styles.adminMain}>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <span>Stickers vendidos</span>
                <b>620 / 1.000</b>
              </div>
              <div className={styles.stat}>
                <span>Compradores</span>
                <b>214</b>
              </div>
              <div className={styles.stat}>
                <span>Campañas</span>
                <b>1 activa</b>
              </div>
            </div>
            <div className={styles.bars}>
              {[28, 44, 36, 58, 52, 70, 64, 82].map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className={styles.rows}>
              <div>
                <span>Pedido #0412 · 3 stickers</span>
                <span>Confirmado</span>
              </div>
              <div>
                <span>Pedido #0411 · 1 sticker</span>
                <span>Confirmado</span>
              </div>
              <div>
                <span>Pedido #0410 · 5 stickers</span>
                <span>Pago pendiente</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption>Panel de ejemplo: las cifras son ficticias.</figcaption>
    </figure>
  );
}

const WHEEL_COLORS = ["#1d4ed8", "#dbe7ff"];

/** Ruleta estática (SVG). La versión animada vive solo en la demostración. */
export function StaticWheel({ segments = 12 }: { segments?: number }) {
  const r = 100;
  const cx = 110;
  const cy = 110;
  const step = (Math.PI * 2) / segments;
  return (
    <svg
      viewBox="0 0 220 220"
      role="img"
      aria-label="Ilustración de una ruleta digital con números de ejemplo"
    >
      <circle cx={cx} cy={cy} r={r + 6} fill="#0b1f44" />
      {Array.from({ length: segments }, (_, i) => {
        const a0 = i * step - Math.PI / 2;
        const a1 = (i + 1) * step - Math.PI / 2;
        const x0 = cx + r * Math.cos(a0);
        const y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const mid = (a0 + a1) / 2;
        const tx = cx + r * 0.68 * Math.cos(mid);
        const ty = cy + r * 0.68 * Math.sin(mid);
        const dark = i % 2 === 0;
        return (
          <g key={i}>
            <path
              d={`M${cx} ${cy} L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`}
              fill={WHEEL_COLORS[i % 2]}
              stroke="#fff"
              strokeWidth="1.5"
            />
            <text
              x={tx.toFixed(2)}
              y={ty.toFixed(2)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="11"
              fontWeight="700"
              fill={dark ? "#fff" : "#1838a8"}
              transform={`rotate(${((mid * 180) / Math.PI + 90).toFixed(1)} ${tx.toFixed(2)} ${ty.toFixed(2)})`}
            >
              {String(i * 7 + 3).padStart(3, "0")}
            </text>
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r="14" fill="#fff" stroke="#0b1f44" strokeWidth="3" />
      <path d="M110 2 L102 18 L118 18 Z" fill="#f59e0b" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}
