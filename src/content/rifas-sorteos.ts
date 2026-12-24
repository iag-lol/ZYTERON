import {
  COMMISSION_NOTE,
  RAFFLE_TIERS,
  RIFAS_DEMO_PATH,
  RIFAS_PATH,
  formatRaffleClp,
} from "@/config/rifas-sorteos";

import { publicContent } from "@/lib/public-prices";
const [inicial, profesional, empresarial] = RAFFLE_TIERS;
const price = formatRaffleClp;

const RAW_RIFAS_META = {
  title: "Páginas Web para Rifas y Sorteos en Chile | Zyteron",
  description: `Creamos páginas web para rifas, sorteos de autos y stickers digitales en Chile desde ${price(inicial.developmentFrom)} + IVA. Carrito de compras, panel propio y 0% de comisión Zyteron.`,
  h1: "Desarrollo de páginas web para rifas, sorteos de autos y venta de stickers digitales en Chile",
  subtitle:
    "Creamos tu propia plataforma de venta de stickers digitales, con números únicos de participación, carrito de compras, pagos online autorizados, administración independiente y herramientas avanzadas para sorteos promocionales.",
  directAnswer: `Zyteron desarrolla plataformas web propias para campañas promocionales autorizadas: venta de stickers digitales con números únicos, carrito, pasarela de pagos compatible, panel administrativo y publicación transparente de resultados. El desarrollo parte desde ${price(inicial.developmentFrom)} + IVA, más una mensualidad de infraestructura y soporte desde ${price(inicial.monthlyFrom)} + IVA. Zyteron no cobra comisión sobre las ventas y no organiza los sorteos.`,
};
/** Con los precios ocultos (ver config/price-visibility.ts) quita las frases con montos. */
export const RIFAS_META = publicContent(RAW_RIFAS_META);


export const RIFAS_HIGHLIGHTS = [
  { label: "Desarrollo desde", value: `${price(inicial.developmentFrom)} + IVA` },
  { label: "Comisión Zyteron sobre ventas", value: "0%" },
  { label: "Marca y dominio", value: "Propios" },
  { label: "Panel administrativo", value: "Independiente" },
  { label: "Automatización", value: "Compras y correos" },
  { label: "Soporte", value: "Tecnológico especializado" },
];

export const RIFAS_STEPS = [
  {
    title: "El organizador configura su campaña",
    text: "Define premio, cantidad de números, precios, paquetes, fechas y las bases que rigen la campaña.",
  },
  {
    title: "El comprador elige sus stickers",
    text: "Selecciona uno o varios stickers digitales, o un paquete, desde el catálogo de la campaña.",
  },
  {
    title: "Paga con una pasarela compatible",
    text: "La compra se realiza mediante una pasarela de pagos autorizada e integrada a la plataforma.",
  },
  {
    title: "El sistema registra cada número",
    text: "Cada sticker queda asociado a un identificador único, con prevención de duplicados en el servidor.",
  },
  {
    title: "El comprador recibe su confirmación",
    text: "La plataforma envía por correo electrónico la confirmación y los stickers con sus números.",
  },
  {
    title: "El organizador administra sus registros",
    text: "Desde su panel revisa compradores, ventas, avance de la campaña y exporta la información.",
  },
  {
    title: "Se realiza el sorteo según las bases",
    text: "El mecanismo de sorteo se ejecuta conforme a las bases autorizadas de la campaña.",
  },
  {
    title: "Se publica el resultado con transparencia",
    text: "El resultado queda registrado, es verificable y se publica de forma visible para los participantes.",
  },
];

export const RIFAS_BENEFITS = [
  "0% de comisión Zyteron sobre las ventas",
  "Marca comercial propia",
  "Dominio independiente",
  "Diseño personalizado",
  "Administración independiente",
  "Base de datos propia o dedicada al cliente",
  "Control de tus registros comerciales",
  "Independencia frente a plataformas compartidas",
  "Infraestructura escalable",
  "Soporte tecnológico",
  "Desarrollo de funcionalidades adicionales",
  "Seguridad y trazabilidad",
  "Administración desde cualquier dispositivo",
  "Integración con herramientas de marketing",
  "Posibilidad de crecimiento y nuevas campañas",
];

export const RIFAS_DRAW_MODES = {
  roulette: {
    title: "Ruleta digital",
    path: `${RIFAS_PATH}/ruleta-digital`,
    items: [
      "Presentación animada",
      "Identidad visual personalizada",
      "Visualización de números",
      "Presentación del resultado",
      "Compatibilidad con pantallas grandes",
      "Visualización para transmisiones en directo",
      "Registro verificable del resultado",
    ],
  },
  water: {
    title: "Modalidad «al agua»",
    path: `${RIFAS_PATH}/sorteo-al-agua`,
    items: [
      "Visualización progresiva de números descartados",
      "Historial de números descartados",
      "Presentación del resultado definitivo",
      "Personalización visual",
      "Presentación pública conforme a las bases establecidas",
    ],
  },
};

export const RIFAS_TRANSPARENCY =
  "Los resultados deben ser verificables y auditables. La plataforma no incluye funciones para manipular resultados, favorecer participantes, ocultar modificaciones ni seleccionar fraudulentamente a un ganador. La ejecución real de estos mecanismos queda condicionada a la validación jurídica de la campaña, de sus bases y de los requisitos de autorización, y a la aceptación de los proveedores involucrados.";

export const RIFAS_EMAIL_ITEMS = [
  "Confirmación de compra",
  "Entrega de stickers digitales",
  "Identificación de números",
  "Información del pedido",
  "Comunicaciones transaccionales",
  "Recuperación de comprobantes",
];

export const RIFAS_WHATSAPP_ITEMS = [
  "Confirmaciones de compra",
  "Enlaces seguros de consulta",
  "Notificaciones transaccionales",
  "Consentimiento del usuario cuando corresponda",
  "Plantillas aprobadas",
  "Costos por consumo informados por separado",
];

export const RIFAS_SECURITY_ITEMS = [
  "Validación de datos en el servidor",
  "Protección contra XSS e inyección SQL",
  "Límites de solicitudes (rate limiting)",
  "Control de accesos y mínimo privilegio",
  "Gestión segura de secretos",
  "Auditoría de operaciones",
  "Copias de seguridad según capacidad contratada",
  "Entornos de prueba separados de producción",
];

export const RIFAS_COMPLIANCE_ITEMS = [
  "Revisión jurídica del modelo comercial",
  "Autorizaciones aplicables a la campaña",
  "Bases y condiciones",
  "Identificación del organizador",
  "Aprobación de la pasarela de pagos",
  "Aceptación de los proveedores de mensajería",
  "Protección de datos personales",
  "Cumplimiento tributario",
  "Procedimientos de reclamos y devoluciones",
];

export type RifasFaq = { question: string; answer: string };

const RAW_RIFAS_FAQS: RifasFaq[] = [
  {
    question: "¿Cuánto cuesta crear una página web de rifas en Chile?",
    answer: `En Zyteron el desarrollo parte desde ${price(inicial.developmentFrom)} + IVA (Plan Rifa Inicial), ${price(profesional.developmentFrom)} + IVA (Profesional) y ${price(empresarial.developmentFrom)} + IVA (Empresarial). A eso se suma una mensualidad de infraestructura y soporte desde ${price(inicial.monthlyFrom)}, ${price(profesional.monthlyFrom)} y ${price(empresarial.monthlyFrom)} + IVA respectivamente. Son precios «desde»: el valor final depende del alcance acordado.`,
  },
  {
    question: "¿Zyteron desarrolla páginas para sorteos de autos?",
    answer:
      "Sí, desarrollamos la tecnología para campañas de sorteo de vehículos, con ficha técnica del premio, galería, catálogo de stickers y panel de administración. Zyteron es el proveedor tecnológico: la campaña debe contar con las autorizaciones y bases que correspondan y es responsabilidad del organizador.",
  },
  {
    question: "¿Puedo vender stickers digitales desde mi propia página?",
    answer:
      "Sí. La plataforma se publica con tu marca y tu dominio, con catálogo de stickers digitales, carrito de compras y pagos mediante una pasarela compatible. No dependes de una plataforma compartida con otros organizadores.",
  },
  {
    question: "¿Qué incluye el carrito de compras?",
    answer:
      "Selección de stickers individuales o paquetes, resumen del pedido, cupones y descuentos en planes Profesional y Empresarial, pago mediante pasarela integrada y confirmación automática por correo. El carrito reserva los números mientras se completa el pago para evitar duplicados.",
  },
  {
    question: "¿Cómo funcionan los números únicos?",
    answer:
      "Cada sticker queda asociado a un identificador único generado y validado en el servidor. Una restricción de unicidad en la base de datos impide asignar dos veces el mismo número, aunque dos personas intenten comprarlo al mismo tiempo. Los planes superiores añaden códigos QR de verificación.",
  },
  {
    question: "¿Puedo vender paquetes de stickers?",
    answer:
      "Sí. Todos los planes permiten venta individual y por paquetes. Los planes Profesional y Empresarial suman gestión avanzada de paquetes y cupones de descuento.",
  },
  {
    question: "¿Los stickers se envían por correo electrónico?",
    answer:
      "Sí. Tras confirmarse el pago, la plataforma envía por correo la confirmación de compra con los stickers digitales y sus números. El comprador puede recuperar sus comprobantes, y en el plan Profesional también consultar sus stickers en un portal de compradores. Los correos transaccionales están dentro de los límites contratados.",
  },
  {
    question: "¿Puedo enviar confirmaciones por WhatsApp?",
    answer:
      "Sí, como integración en el Plan Empresarial o como adicional en otros planes. Usamos únicamente la API oficial de WhatsApp Business y proveedores autorizados, con plantillas aprobadas y consentimiento del usuario cuando corresponde. La integración está sujeta a aprobación de Meta y los mensajes tienen costo por consumo que se cotiza por separado.",
  },
  {
    question: "¿Qué es la ruleta digital?",
    answer:
      "Es una presentación animada del sorteo, con la identidad visual de tu campaña, que muestra los números participantes y presenta el resultado. Está pensada para pantallas grandes y transmisiones en directo, y deja un registro verificable del resultado. Su uso real depende de que las bases de la campaña lo permitan.",
  },
  {
    question: "¿Qué es un sorteo al agua?",
    answer:
      "Es una modalidad de sorteo en la que los números se descartan de forma progresiva hasta llegar al resultado definitivo. La plataforma muestra los números descartados y conserva su historial, de modo que el proceso pueda revisarse. Debe ejecutarse conforme a las bases establecidas para la campaña.",
  },
  {
    question: "¿Puedo transmitir los resultados en vivo?",
    answer:
      "Sí. El Plan Empresarial incluye una pantalla de presentación diseñada para transmisiones en vivo. En el Plan Profesional los resultados se publican en una visualización pública. La transmisión en sí la realiza el organizador en la plataforma que elija.",
  },
  {
    question: "¿Puedo tener varias campañas activas?",
    answer:
      "El Plan Rifa Inicial incluye una campaña activa. Los planes Profesional y Empresarial permiten múltiples campañas simultáneas, cada una con su premio, sus bases y su catálogo de stickers.",
  },
  {
    question: "¿Zyteron cobra comisiones por ventas?",
    answer: `No. Zyteron no cobra comisión sobre las ventas de tu campaña: pagas el desarrollo inicial y la mensualidad del plan. ${COMMISSION_NOTE}`,
  },
  {
    question: "¿Qué incluye la mensualidad?",
    answer:
      "Según el contrato: hosting administrado, base de datos, certificado SSL, almacenamiento, administración de infraestructura, actualizaciones de seguridad, mantenimiento correctivo, monitoreo, copias de seguridad según la capacidad contratada, correos transaccionales dentro de los límites contratados y soporte técnico. Dominios, licencias externas, consumos extraordinarios, mensajes de WhatsApp y comisiones de pasarela se cotizan aparte cuando corresponde.",
  },
  {
    question: "¿Puedo utilizar mi propio dominio?",
    answer:
      "Sí. La configuración de dominio propio está incluida en todos los planes. El registro y la renovación del dominio se pagan aparte al registrador que elijas, y la titularidad queda a tu nombre.",
  },
  {
    question: "¿Puedo administrar la plataforma desde mi teléfono?",
    answer:
      "Sí. El panel administrativo y el sitio público son adaptables a computadores, tablets y teléfonos, por lo que puedes revisar ventas, compradores y resultados desde cualquier dispositivo con conexión.",
  },
  {
    question: "¿Qué medios de pago se pueden integrar?",
    answer:
      "Se integra una pasarela de pagos compatible y autorizada para la actividad. La disponibilidad depende de que el proveedor de pagos acepte el modelo de tu campaña, algo que debe confirmarse con cada proveedor antes de operar. Las comisiones de la pasarela las define el proveedor y son independientes de Zyteron.",
  },
  {
    question: "¿Qué requisitos legales debo cumplir?",
    answer:
      "Dependen del tipo de campaña, del premio y de cómo se participa. Normalmente deben revisarse la normativa aplicable a concursos y sorteos, las autorizaciones necesarias, las bases, la protección de datos personales, las obligaciones tributarias y los derechos del consumidor, además de los reclamos y devoluciones. Como referencia oficial, la autorización para rifas, sorteos y colectas públicas se tramita ante la Subsecretaría del Interior (ficha de ChileAtiende y portal rifasycolectas.interior.gob.cl), y su alcance para campañas online debe confirmarse con la autoridad. Zyteron no entrega asesoría legal ni garantiza la legalidad de una campaña por su nombre comercial: te recomendamos validar el modelo con un abogado antes de operar.",
  },
  {
    question: "¿Zyteron organiza los sorteos?",
    answer:
      "No. Zyteron es exclusivamente proveedor tecnológico: desarrolla y mantiene la plataforma. No organiza los concursos, no recibe los fondos de los participantes y no determina a los ganadores.",
  },
  {
    question: "¿Puedo solicitar funcionalidades personalizadas?",
    answer:
      "Sí. Podemos desarrollar funciones adicionales y integraciones a medida, que se evalúan y cotizan según su alcance. Los planes no incluyen desarrollos ilimitados ni consumos externos gratuitos: cada ampliación se acuerda por escrito.",
  },
];

/* -------------------------------------------------------------------------- */
/* Subpáginas con intención de búsqueda diferenciada                          */
/* -------------------------------------------------------------------------- */
/** Con los precios ocultos (ver config/price-visibility.ts) quita las frases con montos. */
export const RIFAS_FAQS: RifasFaq[] = publicContent(RAW_RIFAS_FAQS);


export type RifasSubpageSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type RifasSubpage = {
  slug: "precios" | "stickers-digitales" | "ruleta-digital" | "sorteo-al-agua";
  path: string;
  breadcrumbLabel: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  sections: RifasSubpageSection[];
  faqs: RifasFaq[];
  ctaLabel: string;
  /** Slugs de otras subpáginas a enlazar (enlazado interno). */
  related: RifasSubpage["slug"][];
};

const RAW_RIFAS_SUBPAGES: RifasSubpage[] = [
  {
    slug: "precios",
    path: `${RIFAS_PATH}/precios`,
    breadcrumbLabel: "Precios",
    metaTitle: "Precio de una Página Web de Rifas y Sorteos en Chile | Zyteron",
    metaDescription: `Cuánto cuesta una plataforma de rifas y stickers digitales en Chile: desarrollo desde ${price(inicial.developmentFrom)} + IVA y mensualidad desde ${price(inicial.monthlyFrom)} + IVA. Qué incluye cada plan.`,
    h1: "Precio de una página web para rifas, sorteos y stickers digitales en Chile",
    intro: `El desarrollo de una plataforma de rifas o sorteos con Zyteron parte desde ${price(inicial.developmentFrom)} + IVA, con una mensualidad de infraestructura y soporte desde ${price(inicial.monthlyFrom)} + IVA. No cobramos comisión sobre tus ventas. Esta página explica cómo se compone el costo para que puedas comparar con transparencia.`,
    sections: [
      {
        heading: "Los dos componentes del costo",
        paragraphs: [
          "El costo de una plataforma propia tiene dos partes que conviene no mezclar. La primera es el desarrollo inicial: diseño, programación, integración con la pasarela de pagos, panel administrativo y puesta en marcha. Se paga una vez por cada plataforma.",
          "La segunda es la mensualidad: la infraestructura administrada que mantiene el sitio disponible y el soporte que lo mantiene seguro y actualizado. Separarlas permite entender qué se paga por construir y qué se paga por operar.",
        ],
      },
      {
        heading: "Cómo se compone la mensualidad",
        paragraphs: [
          "Cada plan suma infraestructura administrada y soporte y mantenimiento. Infraestructura incluye hosting administrado, base de datos, certificado SSL, almacenamiento, monitoreo y copias de seguridad según la capacidad contratada. Soporte incluye actualizaciones de seguridad, mantenimiento correctivo y atención técnica.",
        ],
        bullets: RAFFLE_TIERS.map(
          (tier) =>
            `${tier.name}: infraestructura desde ${price(tier.infrastructureFrom)} + soporte desde ${price(tier.supportFrom)} = desde ${price(tier.monthlyFrom)} + IVA al mes.`,
        ),
      },
      {
        heading: "Qué suele cotizarse aparte",
        paragraphs: [
          "Hay costos que no dependen de Zyteron y que se transparentan desde el inicio para evitar sorpresas.",
        ],
        bullets: [
          "Comisiones de la pasarela de pagos, definidas por el proveedor.",
          "Registro y renovación del dominio.",
          "Mensajes de WhatsApp sobre los límites contratados.",
          "Licencias de herramientas externas.",
          "Consumos extraordinarios de infraestructura por picos de tráfico fuera de lo contratado.",
          "Desarrollos y funcionalidades adicionales, cotizados según su alcance.",
        ],
      },
      {
        heading: "Qué cambia de un plan a otro",
        paragraphs: [
          `El Plan Inicial resuelve una campaña activa con catálogo, carrito, correos y panel. El Plan Profesional, desde ${price(profesional.developmentFrom)} + IVA, suma múltiples campañas, portal de compradores, cupones, reportes, analítica y las modalidades de ruleta digital y sorteo al agua. El Plan Empresarial, desde ${price(empresarial.developmentFrom)} + IVA, añade múltiples premios, transmisiones en vivo, roles y permisos, auditoría avanzada y automatizaciones.`,
        ],
      },
      {
        heading: "Qué no incluye ningún plan",
        paragraphs: [
          "No ofrecemos infraestructura ilimitada, desarrollos ilimitados ni consumos externos gratuitos. Tampoco se incluye asesoría legal ni se garantiza que una campaña cumpla la normativa: eso debe validarlo el organizador con un abogado antes de operar.",
        ],
      },
    ],
    faqs: [
      {
        question: "¿Los precios incluyen IVA?",
        answer:
          "No. Todos los valores se expresan en pesos chilenos más IVA y son precios «desde», sujetos al alcance acordado por escrito.",
      },
      {
        question: "¿Se paga una comisión por cada venta?",
        answer: `No. ${COMMISSION_NOTE}`,
      },
    ],
    ctaLabel: "Cotizar mi plataforma",
    related: ["stickers-digitales", "ruleta-digital"],
  },
  {
    slug: "stickers-digitales",
    path: `${RIFAS_PATH}/stickers-digitales`,
    breadcrumbLabel: "Stickers digitales",
    metaTitle: "Tienda de Stickers Digitales con Números Únicos | Zyteron",
    metaDescription:
      "Desarrollamos tu tienda de stickers digitales con números únicos, carrito, paquetes, entrega por correo y panel propio. Plataforma con marca propia en Chile.",
    h1: "Tienda de stickers digitales con números únicos de participación",
    intro:
      "Un sticker digital es una imagen coleccionable asociada a un número único de participación dentro de una campaña. Desarrollamos la tienda completa para venderlos con tu marca: catálogo, carrito, pagos, entrega por correo y un panel para administrar compradores y registros.",
    sections: [
      {
        heading: "Cómo funciona un catálogo de stickers",
        paragraphs: [
          "Cada campaña define su cantidad de números y el diseño de sus stickers. El comprador ve en tiempo real qué números están disponibles, cuáles están reservados mientras se completa un pago y cuáles ya fueron vendidos. La barra de progreso se calcula sobre registros reales, no sobre cifras editables a mano.",
        ],
      },
      {
        heading: "Números únicos y prevención de duplicados",
        paragraphs: [
          "La unicidad se garantiza en la base de datos, no solo en la pantalla: si dos personas intentan comprar el mismo número al mismo tiempo, solo una operación se confirma. Las reservas temporales liberan los números si el pago no se completa, y cada asignación queda registrada con fecha y origen para poder auditarla.",
        ],
        bullets: [
          "Identificadores únicos generados en el servidor.",
          "Reserva temporal durante el pago.",
          "Registro de cada asignación con fecha y estado.",
          "Códigos QR de verificación en planes Profesional y Empresarial.",
        ],
      },
      {
        heading: "Venta individual, paquetes y cupones",
        paragraphs: [
          "Puedes vender stickers sueltos o armar paquetes con distintas cantidades. Los planes Profesional y Empresarial permiten cupones y descuentos y una gestión avanzada de paquetes, con reportes para ver qué combinaciones se compran más.",
        ],
      },
      {
        heading: "Entrega por correo y consulta posterior",
        paragraphs: [
          "Al confirmarse el pago, el comprador recibe un correo con su confirmación y sus stickers numerados. Puede recuperar sus comprobantes y, en el plan Profesional, consultar sus stickers desde un portal de compradores.",
        ],
      },
      {
        heading: "Tu tienda, tu marca, tus datos",
        paragraphs: [
          "La plataforma se publica en tu dominio, con tu diseño y con una base de datos independiente. Tú controlas tus registros comerciales y puedes exportarlos a Excel. Zyteron no cobra comisión sobre las ventas.",
          "Recuerda que la venta de stickers asociados a un sorteo debe ajustarse a la normativa aplicable y a las autorizaciones que correspondan. Zyteron entrega la tecnología; la validación jurídica de la campaña es responsabilidad del organizador.",
        ],
      },
    ],
    faqs: [
      {
        question: "¿Puedo personalizar el diseño de los stickers?",
        answer:
          "Sí. El diseño de los stickers forma parte de la identidad visual de tu campaña y se define durante el desarrollo.",
      },
      {
        question: "¿Qué pasa si el pago no se completa?",
        answer:
          "Los números reservados se liberan automáticamente pasado el tiempo de reserva configurado, para que otros compradores puedan elegirlos.",
      },
    ],
    ctaLabel: "Cotizar mi tienda de stickers",
    related: ["precios", "ruleta-digital"],
  },
  {
    slug: "ruleta-digital",
    path: `${RIFAS_PATH}/ruleta-digital`,
    breadcrumbLabel: "Ruleta digital",
    metaTitle: "Ruleta Digital para Sorteos con Registro Verificable | Zyteron",
    metaDescription:
      "Ruleta digital para sorteos con identidad visual propia, pantalla para transmisiones en vivo y registro verificable del resultado. Desarrollo a medida en Chile.",
    h1: "Ruleta digital para sorteos con resultado verificable",
    intro:
      "La ruleta digital es la presentación animada del sorteo: muestra los números participantes y revela el resultado frente a los asistentes o en una transmisión en vivo. La desarrollamos con la identidad de tu campaña y con un registro verificable de lo ocurrido.",
    sections: [
      {
        heading: "Qué entrega una ruleta digital",
        paragraphs: [
          "Más que una animación, es una forma de dar visibilidad y confianza al momento del sorteo. Los participantes ven los números en juego, el giro y el resultado, con una presentación pensada para pantallas grandes.",
        ],
        bullets: RIFAS_DRAW_MODES.roulette.items,
      },
      {
        heading: "Verificable y auditable",
        paragraphs: [
          "El resultado se obtiene con una fuente de aleatoriedad criptográfica del servidor, y cada ejecución queda registrada con fecha, lista de números participantes y resultado. Esa trazabilidad permite revisar después que el proceso se realizó sobre los registros reales de la campaña.",
          "La plataforma no incluye funciones para manipular resultados, favorecer participantes ni ocultar modificaciones. Esa es una decisión de diseño, no una opción de configuración.",
        ],
      },
      {
        heading: "Para transmisiones en vivo",
        paragraphs: [
          "El Plan Empresarial incluye una pantalla de presentación pensada para transmisiones: tipografía legible a distancia, elementos de marca y control de la secuencia desde el panel. La transmisión la realiza el organizador en la plataforma que elija.",
        ],
      },
      {
        heading: "Cuándo corresponde usarla",
        paragraphs: [
          "Que una ruleta digital pueda usarse como mecanismo de sorteo depende de las bases y de las autorizaciones de cada campaña. La ejecución real está condicionada a la validación jurídica del organizador y a la aceptación de los proveedores involucrados. Puedes probar una versión demostrativa con datos ficticios en nuestra demo.",
        ],
      },
    ],
    faqs: [
      {
        question: "¿La ruleta puede trucarse?",
        answer:
          "No. La plataforma no incluye funciones para alterar resultados y registra cada ejecución para su auditoría.",
      },
      {
        question: "¿Qué plan incluye la ruleta digital?",
        answer: `Está incluida desde el Plan Rifa Profesional (desde ${price(profesional.developmentFrom)} + IVA). El Plan Empresarial suma personalización visual avanzada y pantalla para transmisiones en vivo.`,
      },
    ],
    ctaLabel: "Cotizar ruleta digital",
    related: ["sorteo-al-agua", "precios"],
  },
  {
    slug: "sorteo-al-agua",
    path: `${RIFAS_PATH}/sorteo-al-agua`,
    breadcrumbLabel: "Sorteo al agua",
    metaTitle: "Sorteo al Agua Digital: Plataforma y Registro | Zyteron",
    metaDescription:
      "Qué es un sorteo al agua y cómo se implementa en una plataforma digital: descarte progresivo de números, historial auditable y presentación pública del resultado.",
    h1: "Sorteo al agua digital: descarte progresivo de números y resultado auditable",
    intro:
      "En un sorteo al agua los números se descartan de forma progresiva hasta que queda el resultado definitivo. Desarrollamos esta modalidad dentro de tu plataforma, con historial de números descartados y una presentación pública conforme a las bases de tu campaña.",
    sections: [
      {
        heading: "En qué consiste la modalidad",
        paragraphs: [
          "En lugar de elegir un número de una sola vez, el sorteo va eliminando números por etapas. El público ve cómo se reduce el universo de participantes hasta llegar al resultado. Esta secuencia puede generar expectación y hace visible el proceso.",
        ],
      },
      {
        heading: "Qué incluye la implementación",
        paragraphs: ["La modalidad se integra a la plataforma y a los registros de tu campaña."],
        bullets: RIFAS_DRAW_MODES.water.items,
      },
      {
        heading: "Trazabilidad de cada descarte",
        paragraphs: [
          "Cada número descartado queda registrado con su orden y su fecha, y el historial puede consultarse después del sorteo. Así, quien revise el proceso puede reconstruir la secuencia completa y verificar que se trabajó sobre los números realmente vendidos.",
          "No existen funciones para reservar números, evitar descartes ni reordenar la secuencia. El mecanismo busca ser transparente, no discrecional.",
        ],
      },
      {
        heading: "Condicionada a las bases y a la autorización",
        paragraphs: [
          "Una modalidad de sorteo solo puede ejecutarse si sus condiciones están contempladas en las bases de la campaña y si la campaña cuenta con las autorizaciones que le correspondan. Zyteron desarrolla la herramienta; no organiza el sorteo ni determina a los ganadores. Consulta a un abogado antes de operar.",
        ],
      },
    ],
    faqs: [
      {
        question: "¿El sorteo al agua está en todos los planes?",
        answer: `Se incluye desde el Plan Rifa Profesional (desde ${price(profesional.developmentFrom)} + IVA).`,
      },
      {
        question: "¿Puedo ver el historial de descartes después del sorteo?",
        answer:
          "Sí. La plataforma conserva y publica el historial de números descartados conforme a las bases establecidas.",
      },
    ],
    ctaLabel: "Cotizar sorteo al agua",
    related: ["ruleta-digital", "precios"],
  },
];
/** Con los precios ocultos (ver config/price-visibility.ts) quita las frases con montos. */
export const RIFAS_SUBPAGES: RifasSubpage[] = publicContent(RAW_RIFAS_SUBPAGES);


export function getRifasSubpage(slug: string) {
  return RIFAS_SUBPAGES.find((page) => page.slug === slug);
}

/** Enlaces a servicios existentes de Zyteron para el enlazado interno. */
export const RIFAS_RELATED_SERVICES = [
  {
    label: "Tiendas online",
    href: "/tiendas-online",
    description: "Ecommerce con carrito y pagos para productos y servicios.",
  },
  {
    label: "Sistemas web a medida",
    href: "/sistemas-web",
    description: "Paneles y plataformas para administrar procesos y registros.",
  },
  {
    label: "Automatización",
    href: "/automatizacion",
    description: "Correos, avisos y procesos automáticos conectados a tus herramientas.",
  },
  {
    label: "Automatización de WhatsApp",
    href: "/automatizacion-whatsapp-empresas",
    description: "Mensajes transaccionales con API oficial.",
  },
  {
    label: "Soporte TI",
    href: "/soporte-ti",
    description: "Mantención, monitoreo y soporte para tu plataforma.",
  },
  {
    label: "Planes y precios generales",
    href: "/planes",
    description: "Escalera completa de planes de Zyteron.",
  },
];

export const RIFAS_DEMO_HREF = RIFAS_DEMO_PATH;
