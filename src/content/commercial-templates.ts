/**
 * PLANTILLAS Y FORMATOS DE PRESENTACIÓN DEL ÁREA COMERCIAL
 * --------------------------------------------------------
 * Correos y mensajes de ejemplo, guiones y formatos de presentación para que
 * ejecutivos, freelancers y practicantes no improvisen ni inventen condiciones.
 *
 * Variables reemplazables (el Centro de conocimiento las completa por ti):
 *   {{cliente}}  nombre de quien recibe el mensaje
 *   {{empresa}}  empresa del cliente
 *   {{ejecutivo}} tu nombre
 *   {{telefono}} tu teléfono o WhatsApp de contacto
 *   {{servicio}} servicio o plan de interés
 *   {{monto}}    total de la cotización (IVA incluido)
 *   {{folio}}    folio de la cotización
 *
 * Reglas que NO se deben alterar al adaptar un texto:
 *   - Los valores se expresan "desde" y sin IVA, salvo en una cotización validada.
 *   - Nunca se promete posicionamiento en Google, descuentos ni plazos sin validar.
 *   - Nunca se piden pagos a cuentas personales: se paga solo a Zyteron.
 */

export type MessageTemplate = {
  id: string;
  title: string;
  /** Cuándo usarlo. */
  when: string;
  channel: "correo" | "whatsapp";
  subject?: string;
  body: string;
  /** Consejo breve para adaptarlo. */
  tip?: string;
};

export const TEMPLATE_VARIABLES: Array<{ key: string; label: string; placeholder: string }> = [
  { key: "cliente", label: "Nombre del cliente", placeholder: "María González" },
  { key: "empresa", label: "Empresa del cliente", placeholder: "Ferretería Los Aromos" },
  { key: "servicio", label: "Servicio o plan de interés", placeholder: "una página web con catálogo" },
  { key: "monto", label: "Monto de la cotización (IVA incl.)", placeholder: "$356.988" },
  { key: "folio", label: "Folio de la cotización", placeholder: "EJ-202612-0001" },
];

export const emailTemplates: MessageTemplate[] = [
  {
    id: "primer-contacto",
    title: "Primer contacto (correo en frío)",
    when: "Primera vez que escribes a una empresa que aún no te conoce.",
    channel: "correo",
    subject: "{{empresa}}: ¿cómo están captando clientes hoy?",
    body: `Hola {{cliente}}:

Soy {{ejecutivo}}, del equipo comercial de Zyteron. Desarrollamos sitios web, sistemas administrativos, tiendas online y automatizaciones para empresas en Chile.

Revisé {{empresa}} y creo que podríamos ayudarles con {{servicio}}. No quiero hacerte perder tiempo: ¿te parece si conversamos 15 minutos esta semana para entender qué necesitan y ver si tiene sentido trabajar juntos?

Puedes responder este correo o escribirme al {{telefono}}.

Saludos cordiales,
{{ejecutivo}}
Zyteron · www.zyteron.cl`,
    tip: "Personaliza la segunda línea con algo real de su negocio (una página mal adaptada al celular, un catálogo en fotos sueltas…). Un correo genérico se ignora.",
  },
  {
    id: "consulta-entrante",
    title: "Respuesta a una consulta entrante",
    when: "El cliente te escribió pidiendo información o precios.",
    channel: "correo",
    subject: "Sobre {{servicio}} · Zyteron",
    body: `Hola {{cliente}}:

Gracias por escribirnos. Soy {{ejecutivo}} y voy a acompañarte en este proyecto.

Para darte una propuesta ajustada a {{empresa}}, necesito conocer tres cosas:
1. ¿Qué problema quieres resolver con {{servicio}}?
2. ¿Para cuándo necesitas tenerlo funcionando?
3. ¿Tienes un rango de inversión en mente?

Con eso preparo una cotización con alcance escrito, plazo y forma de pago. Si prefieres, coordinamos una llamada de 15 minutos: dime qué día te acomoda.

Un abrazo,
{{ejecutivo}} · {{telefono}}
Zyteron`,
    tip: "Responde el mismo día. La velocidad de respuesta es lo que más pesa en la primera impresión.",
  },
  {
    id: "seguimiento-3-dias",
    title: "Seguimiento sin respuesta (3 días)",
    when: "Enviaste el primer correo y no hubo respuesta.",
    channel: "correo",
    subject: "Re: {{empresa}}: ¿lo vemos esta semana?",
    body: `Hola {{cliente}}:

Te escribo de nuevo por si mi mensaje anterior quedó perdido. Sé que el día a día no da tregua.

Si hoy no es el momento, no hay problema: dime cuándo te acomoda que retomemos. Y si prefieres que te envíe primero un resumen de una página con lo que podríamos hacer por {{empresa}}, también lo preparo.

Saludos,
{{ejecutivo}} · {{telefono}}`,
    tip: "Máximo tres intentos espaciados. Registra cada uno en la bitácora y fija la fecha del próximo seguimiento.",
  },
  {
    id: "confirmar-reunion",
    title: "Confirmación de reunión",
    when: "Agendaste una reunión o videollamada.",
    channel: "correo",
    subject: "Confirmada: reunión con Zyteron",
    body: `Hola {{cliente}}:

Confirmo nuestra reunión. Para aprovechar bien el tiempo, te pido tener a mano:
• Qué quieres lograr con {{servicio}}.
• Ejemplos de sitios o sistemas que te gusten (si los tienes).
• Quién más participa en la decisión.

Si surge algún imprevisto, avísame con tiempo y reagendamos sin problema.

Nos vemos,
{{ejecutivo}} · {{telefono}}`,
  },
  {
    id: "resumen-reunion",
    title: "Resumen posterior a la reunión",
    when: "Inmediatamente después de reunirte con el cliente.",
    channel: "correo",
    subject: "Resumen de nuestra reunión · {{empresa}}",
    body: `Hola {{cliente}}:

Gracias por tu tiempo. Dejo por escrito lo que conversamos para que no se pierda nada:

• Lo que necesitan: {{servicio}}.
• Lo que quedó fuera de este alcance: (anota aquí lo que el cliente pidió y no está incluido).
• Próximo paso: preparo la cotización con alcance, plazo y forma de pago, y te la envío en las próximas 48 horas hábiles.

Si algo de lo anterior no refleja lo que conversamos, dímelo y lo corrijo.

Saludos,
{{ejecutivo}} · {{telefono}}`,
    tip: "Escribir el resumen protege al cliente y a ti: evita malentendidos de alcance más adelante.",
  },
  {
    id: "enviar-cotizacion",
    title: "Presentación de la cotización",
    when: "Zyteron validó la cotización y ya puedes presentarla al cliente.",
    channel: "correo",
    subject: "Cotización {{folio}} · {{empresa}}",
    body: `Hola {{cliente}}:

Adjunto la cotización {{folio}} para {{empresa}}, por {{monto}} (IVA incluido).

En el documento encontrarás el alcance escrito, lo que está incluido y lo que no, el plazo de ejecución y la forma de pago. Los valores son los vigentes y la cotización tiene una vigencia de 15 días.

¿Te parece si la revisamos juntos en una llamada corta de 10 minutos? Así resuelvo cualquier duda y, si todo está bien, avanzamos con el inicio del proyecto.

Saludos,
{{ejecutivo}} · {{telefono}}
Zyteron`,
    tip: "Adjunta siempre el PDF oficial descargado desde Cotizaciones y fija una fecha concreta para retomar la conversación.",
  },
  {
    id: "seguimiento-cotizacion",
    title: "Seguimiento de una cotización enviada",
    when: "Pasaron 3 a 5 días desde que presentaste la cotización.",
    channel: "correo",
    subject: "Re: Cotización {{folio}}",
    body: `Hola {{cliente}}:

¿Alcanzaste a revisar la cotización {{folio}}? Me gustaría saber si quedó alguna duda sobre el alcance, el plazo o la forma de pago.

Si hay algo que ajustar, lo conversamos y lo valido con el equipo de Zyteron. Y si prefieres que partamos por una etapa más acotada, también es posible.

Quedo atento,
{{ejecutivo}} · {{telefono}}`,
    tip: "Pregunta qué punto falta resolver (alcance, plazo o inversión): te dice cómo avanzar.",
  },
  {
    id: "esta-caro",
    title: "Respuesta a “está caro”",
    when: "El cliente dice que el precio es alto o que encontró algo más barato.",
    channel: "correo",
    subject: "Re: Cotización {{folio}}",
    body: `Hola {{cliente}}:

Gracias por la franqueza. Para que la comparación sea justa, te sugiero revisar qué incluye cada propuesta: en la nuestra el alcance está escrito, el desarrollo es propio (sin plantillas ni intermediarios), queda administrable por ustedes y se entrega con capacitación.

Si el monto total es el obstáculo, podemos ordenar el proyecto por etapas: partir por lo esencial de {{servicio}} y sumar módulos después sin rehacer nada. Déjame consultar con el equipo cómo armarlo y te lo envío.

Saludos,
{{ejecutivo}} · {{telefono}}`,
    tip: "No ofrezcas un descuento por tu cuenta. Si lo pide, regístralo en la cotización como “descuento solicitado” para que Zyteron lo evalúe.",
  },
  {
    id: "cliente-compra",
    title: "El cliente decidió comprar",
    when: "El cliente aceptó. Antes de enviarlo, informa la compra en Cotizaciones.",
    channel: "correo",
    subject: "Bienvenido a Zyteron · próximos pasos",
    body: `Hola {{cliente}}:

¡Gracias por confiar en Zyteron! A partir de ahora el equipo de administración se pone en contacto contigo para coordinar la forma de pago y el inicio del proyecto {{folio}}.

Para avanzar sin demoras, te recomiendo ir reuniendo:
• Logo y colores de {{empresa}}.
• Textos e imágenes que quieras publicar.
• Accesos (dominio, redes) si corresponde.

Recuerda que los pagos se realizan únicamente a las cuentas oficiales de Zyteron que te indicará administración.

Gracias nuevamente,
{{ejecutivo}} · {{telefono}}`,
    tip: "Desde que informas la compra, la venta queda en control de Zyteron: tú acompañas al cliente, pero no cobras ni cambias condiciones.",
  },
  {
    id: "cierre-amable",
    title: "Cierre amable por falta de respuesta",
    when: "Hiciste tres intentos de seguimiento sin respuesta.",
    channel: "correo",
    subject: "¿Cerramos este tema por ahora?",
    body: `Hola {{cliente}}:

Entiendo que quizás ahora no es prioridad contar con {{servicio}}. Por mi parte dejo este tema en pausa para no importunarte.

Si más adelante retoman el proyecto, escríbeme y partimos de donde quedamos. Gracias por tu tiempo.

Saludos cordiales,
{{ejecutivo}} · {{telefono}}`,
    tip: "Márcalo como “Sin respuesta” en tu cartera y deja la fecha de un último contacto en 60 días.",
  },
];

export const whatsappTemplates: MessageTemplate[] = [
  {
    id: "wa-primer-mensaje",
    title: "Primer mensaje por WhatsApp",
    when: "El cliente dejó su número o pidió que lo contactaran.",
    channel: "whatsapp",
    body: `Hola {{cliente}}, soy {{ejecutivo}} de Zyteron 👋 Vi que consultaste por {{servicio}} para {{empresa}}. ¿Tienes 5 minutos para contarme qué necesitas? Con eso te preparo una propuesta clara, con precio y plazo.`,
  },
  {
    id: "wa-seguimiento",
    title: "Seguimiento breve",
    when: "Pasaron 2 o 3 días sin respuesta.",
    channel: "whatsapp",
    body: `Hola {{cliente}}, ¿cómo estás? Te escribo por lo de {{servicio}} para {{empresa}}. Si te acomoda, lo vemos en una llamada corta esta semana. ¿Qué día te sirve?`,
  },
  {
    id: "wa-recordatorio",
    title: "Recordatorio de reunión",
    when: "El día anterior o la misma mañana de la reunión.",
    channel: "whatsapp",
    body: `Hola {{cliente}}, te recuerdo nuestra reunión de hoy. Cualquier cambio me avisas y reagendamos sin problema. ¡Nos vemos!`,
  },
  {
    id: "wa-cotizacion",
    title: "Aviso de cotización enviada",
    when: "Después de enviar el correo con la cotización.",
    channel: "whatsapp",
    body: `Hola {{cliente}}, te acabo de enviar al correo la cotización {{folio}} por {{monto}} (IVA incluido). ¿Quedamos de revisarla juntos mañana a las 11:00? Así resuelvo tus dudas.`,
  },
];

// -- Formatos de presentación --------------------------------------------------

export const pitch30 = {
  title: "Quién es Zyteron en 30 segundos",
  script:
    "Zyteron desarrolla sitios web, sistemas administrativos, tiendas online, automatizaciones e inteligencia artificial aplicada para empresas en Chile. Trabajamos con alcance escrito, plazos definidos y una entrega que el cliente puede administrar. Tenemos desarrollo propio —sin plantillas genéricas—, capacitamos al equipo y damos soporte posterior, todo con un solo proveedor y documentación tributaria formal.",
  rules: [
    "Preséntate con tu nombre y di que eres parte del equipo comercial de Zyteron.",
    "Termina siempre con una pregunta sobre el negocio del cliente, no con una lista de servicios.",
    "No cites precios en el primer minuto: primero entiende el problema.",
  ],
};

export const meetingAgenda: Array<{ minutes: number; title: string; detail: string }> = [
  {
    minutes: 3,
    title: "Apertura",
    detail: "Agradece, preséntate y confirma cuánto tiempo tienen. Resume en una frase quién es Zyteron.",
  },
  {
    minutes: 7,
    title: "Descubrimiento",
    detail:
      "Deja hablar al cliente: problema, situación actual, quién decide, plazo y rango de inversión. Toma nota; todo irá a la bitácora.",
  },
  {
    minutes: 5,
    title: "Solución propuesta",
    detail:
      "Explica qué plan o módulos resuelven su problema, en lenguaje de negocio. Muestra un caso de éxito o una demo parecida.",
  },
  {
    minutes: 3,
    title: "Inversión y plazo",
    detail:
      "Entrega el valor referencial “desde” sin IVA y el plazo del plan. Aclara que la cotización formal la valida Zyteron.",
  },
  {
    minutes: 2,
    title: "Cierre y próximo paso",
    detail:
      "Acuerda una fecha concreta: cuándo recibe la cotización y cuándo conversan de nuevo. Regístralo con fecha de seguimiento.",
  },
];

export const presentationFormats: Array<{
  id: string;
  title: string;
  duration: string;
  best: string;
  outline: string[];
}> = [
  {
    id: "video-20",
    title: "Videollamada de 20 minutos",
    duration: "20 min",
    best: "Primera reunión con pymes y emprendedores.",
    outline: [
      "Comparte pantalla solo cuando muestres un ejemplo (demo o caso de éxito).",
      "Sigue la agenda de 5 bloques: apertura, descubrimiento, solución, inversión y cierre.",
      "Envía el resumen escrito dentro de las siguientes 2 horas.",
    ],
  },
  {
    id: "presencial",
    title: "Visita o reunión presencial",
    duration: "30–45 min",
    best: "Empresas medianas, decisiones con varios participantes o proyectos de sistemas.",
    outline: [
      "Llega con la cotización o el resumen de una página impreso, si ya está validado.",
      "Lleva un caso de éxito y una demo abierta en el celular o notebook.",
      "Identifícate como parte del equipo comercial de Zyteron; no uses la marca en tarjetas propias sin aprobación.",
      "Termina con el próximo paso acordado por escrito.",
    ],
  },
  {
    id: "resumen-1-pagina",
    title: "Resumen de una página para el socio o el gerente",
    duration: "Lectura de 3 min",
    best: "Cuando el que decide no estuvo en la reunión.",
    outline: [
      "Problema del cliente en una frase.",
      "Solución propuesta y qué incluye (3 a 5 viñetas).",
      "Inversión (total con IVA), plazo y forma de pago.",
      "Qué NO incluye y próximo paso con fecha.",
    ],
  },
  {
    id: "whatsapp",
    title: "Presentación por WhatsApp",
    duration: "Mensajes cortos",
    best: "Comercios y clientes que prefieren la conversación informal.",
    outline: [
      "Un mensaje de presentación, una pregunta, y espera la respuesta.",
      "Envía el PDF oficial de la cotización, nunca capturas de pantalla ni valores sueltos.",
      "Pasa a llamada apenas haya dudas de alcance o precio.",
    ],
  },
];

export const presentationChecklist: string[] = [
  "Registraste al cliente en Mi cartera con datos completos.",
  "La cotización está validada por Zyteron y tienes el PDF oficial.",
  "Sabes qué incluye y qué NO incluye el plan que presentarás.",
  "Tienes un caso de éxito o demo parecido al rubro del cliente.",
  "Conoces el plazo referencial del plan y qué lo puede alterar (contenidos, accesos, revisiones).",
  "Dejaste fijada la fecha del próximo seguimiento en la bitácora.",
];

/** Material público que puedes mostrar al cliente. */
export const presentationAssets: Array<{ label: string; href: string; use: string }> = [
  { label: "Demos de sistemas y sitios", href: "/demos", use: "Muestra algo parecido a lo que el cliente necesita." },
  { label: "Casos de éxito", href: "/casos-exito", use: "Respalda la conversación con proyectos reales." },
  { label: "Planes y precios públicos", href: "/planes", use: "Lo mismo que ve el cliente: no contradigas estos valores." },
  { label: "Servicios", href: "/servicios", use: "Detalle de cada línea de servicio." },
  { label: "Cotizador web", href: "/cotizador", use: "Alternativa si el cliente quiere cotizar solo." },
  { label: "Calculadora de precio de página web", href: "/calculadora-precio-pagina-web", use: "Orienta el rango antes de la propuesta." },
];

// -- Preguntas de precios y condiciones -----------------------------------------

export const pricingFaq: Array<{ question: string; answer: string }> = [
  {
    question: "¿Los precios incluyen IVA?",
    answer:
      "No. Todos los valores del catálogo son netos y se expresan “desde”. La cotización validada desglosa el IVA (19%) y muestra el total final.",
  },
  {
    question: "¿Qué significa “desde”?",
    answer:
      "Es el valor de partida del plan. El monto final depende del alcance: cantidad de pantallas, módulos, usuarios, integraciones y personalización. Por eso toda cotización pasa por validación de Zyteron antes de presentarse.",
  },
  {
    question: "¿Puedo dar un descuento?",
    answer:
      "No directamente. Puedes solicitar hasta un 10% en la cotización (aplica a pagos únicos) y Zyteron decide al validar. Nunca prometas un descuento al cliente antes de esa validación.",
  },
  {
    question: "¿El dominio y el hosting están incluidos?",
    answer:
      "No. Dominio y renovación anual, hosting, licencias, mensajería, inteligencia artificial y otros servicios de terceros se cotizan y cobran por separado, indicando proveedor y periodicidad.",
  },
  {
    question: "¿Cómo se paga?",
    answer:
      "Se acuerda en la cotización y habitualmente es en etapas: un abono inicial para comenzar y el saldo antes de la publicación y entrega de credenciales. Todo pago se hace solo a las cuentas oficiales de Zyteron, nunca a cuentas personales.",
  },
  {
    question: "¿Cuánto demora un proyecto?",
    answer:
      "Cada plan tiene un plazo referencial que se ve al cotizar. El plazo empieza a correr cuando se valida el abono inicial y el cliente entrega todo el material (textos, logos, accesos).",
  },
  {
    question: "¿Qué garantía tiene?",
    answer:
      "30 días de garantía técnica para corregir errores de código. No cubre cambios de contenido ni reparaciones por mal uso. El servicio incluye hasta dos rondas de correcciones; cambios estructurales posteriores tienen costo extra.",
  },
  {
    question: "¿Qué pasa después de la entrega?",
    answer:
      "El cliente puede contratar una mantención mensual (actualizaciones de seguridad, respaldos y soporte). Es lo que sostiene la relación a largo plazo: ofrécela siempre al cerrar.",
  },
  {
    question: "¿Y las mensualidades de IA, flota o mantención?",
    answer:
      "Son recurrentes y se agregan aparte del total inicial. En la cotización se muestran como “mensualidad”. Los servicios de IA no incluyen el consumo de modelos ni servicios de terceros.",
  },
  {
    question: "¿Puedo cotizar una plataforma corporativa o una flota con GPS?",
    answer:
      "Sí, desde Cotizaciones: la flota se calcula por cantidad de vehículos (desarrollo según tramo, GPS e instalación por vehículo, y operación mensual). Los proyectos corporativos requieren un levantamiento funcional: Zyteron confirma el valor final.",
  },
];
