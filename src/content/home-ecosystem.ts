export const homeIndustries = [
  {
    id: "comercio",
    name: "Comercio y retail",
    tag: "De la vitrina a la venta",
    alt: "Interior de una tienda de ropa con productos y exhibidores",
    title: "Tu catálogo, tus pedidos y tus clientes. Conectados.",
    description:
      "Para tiendas, distribuidores y comercios que necesitan presentar sus productos y ordenar cada venta.",
    features: [
      "Web, catálogo o tienda con pagos",
      "Stock, pedidos y documentos de venta",
      "Seguimiento de despachos y postventa",
    ],
    href: "/tiendas-online",
    link: "Explorar tiendas online",
  },
  {
    id: "industria",
    name: "Industria y construcción",
    tag: "Control en terreno y oficina",
    alt: "Equipo de construcción trabajando en una estructura industrial",
    title: "Menos información dispersa. Más control de cada proyecto.",
    description:
      "Para constructoras, proveedores industriales, talleres y empresas de mantenimiento con procesos propios.",
    features: [
      "Presentación de servicios y cotizaciones B2B",
      "Órdenes de trabajo, inventario y documentos",
      "Aprobaciones y reportes por proyecto",
    ],
    href: "/paginas-web/industria-b2b",
    link: "Ver soluciones para industria",
  },
  {
    id: "transporte",
    name: "Transporte y logística",
    tag: "Una operación con trazabilidad",
    alt: "Camión de transporte de carga en una carretera",
    title: "De la planificación al seguimiento de tu operación.",
    description:
      "Para transportistas, operadores logísticos y empresas que administran vehículos, entregas o equipos en terreno.",
    features: [
      "Control de flota y documentación",
      "Alertas, vencimientos y mantenimiento",
      "Conexión con GPS según proveedor y API",
    ],
    href: "/sistemas-web",
    link: "Evaluar un sistema de operación",
  },
  {
    id: "salud",
    name: "Salud y bienestar",
    tag: "Una atención mejor coordinada",
    alt: "Pasillo luminoso de un centro de salud",
    title: "Haz más simple el contacto y la coordinación de horas.",
    description:
      "Para consultas, centros médicos, odontología y profesionales del bienestar que buscan una presencia clara y accesible.",
    features: [
      "Web con especialidades y profesionales",
      "Solicitudes de hora y recordatorios",
      "Permisos y tratamiento de datos definidos",
    ],
    href: "/contacto?tipo=sistema&origen=inicio-rubros-salud",
    link: "Conversar sobre mi centro",
  },
  {
    id: "educacion",
    name: "Educación y capacitación",
    tag: "Más cerca de tu comunidad",
    alt: "Edificio de una institución de educación superior y sus áreas verdes",
    title: "Toda la información que tu comunidad necesita encontrar.",
    description:
      "Para colegios, academias, OTEC e instituciones que necesitan difundir programas y gestionar solicitudes.",
    features: [
      "Programas, cursos e inscripciones",
      "Portales con acceso por perfil",
      "Calendarios, documentos y comunicaciones",
    ],
    href: "/contacto?tipo=sistema&origen=inicio-rubros-educacion",
    link: "Evaluar mi proyecto educativo",
  },
  {
    id: "instituciones",
    name: "Municipalidades y fundaciones",
    tag: "Servicios al alcance de la comunidad",
    alt: "Arquitectura de edificios de oficinas e instituciones",
    title: "Servicios digitales con información y procesos ordenados.",
    description:
      "Para municipalidades, corporaciones, fundaciones y organizaciones que coordinan programas y atención a personas.",
    features: [
      "Portales de servicios y actividades",
      "Formularios, solicitudes y seguimiento",
      "Roles, documentos y reportes de gestión",
    ],
    href: "/contacto?tipo=sistema&origen=inicio-rubros-instituciones",
    link: "Evaluar una solución institucional",
  },
  {
    id: "deporte",
    name: "Deporte, cultura y clubes",
    tag: "Una comunidad que participa",
    alt: "Jugadores participando en una actividad deportiva en una cancha de fútbol",
    title: "Más participación. Menos tareas administrativas.",
    description:
      "Para clubes, gimnasios, centros culturales y organizaciones que gestionan socios, recintos y actividades.",
    features: [
      "Actividades, reservas e inscripciones",
      "Membresías y pagos según alcance",
      "Avisos y seguimiento de participantes",
    ],
    href: "/contacto?tipo=sistema&origen=inicio-rubros-clubes",
    link: "Digitalizar mi organización",
  },
  {
    id: "turismo",
    name: "Turismo y hotelería",
    tag: "Una experiencia que comienza online",
    alt: "Hotel con piscina y áreas de descanso al aire libre",
    title: "Muestra la experiencia. Facilita la próxima reserva.",
    description:
      "Para alojamientos, operadores turísticos y empresas de experiencias que necesitan convertir visitas en consultas.",
    features: [
      "Web de alojamientos y experiencias",
      "Solicitudes de reserva y pagos",
      "Calendarios y canales según acceso disponible",
    ],
    href: "/contacto?tipo=web&origen=inicio-rubros-turismo",
    link: "Cotizar una web de turismo",
  },
  {
    id: "servicios",
    name: "Servicios profesionales",
    tag: "Confianza desde el primer contacto",
    alt: "Oficina de una empresa de servicios profesionales con espacios de reunión",
    title: "Tu experiencia merece una presentación a su altura.",
    description:
      "Para estudios jurídicos, consultoras, oficinas contables e inmobiliarias que necesitan captar y atender oportunidades.",
    features: [
      "Servicios, equipo y proyectos destacados",
      "Formularios conectados con tu CRM",
      "Cotizaciones, avisos y seguimiento comercial",
    ],
    href: "/paginas-web-para-empresas",
    link: "Ver páginas para empresas",
  },
];

export type IntegrationPlatform = {
  id: string;
  name: string;
  use: string;
  docs: string;
  logo?: string;
  featured?: boolean;
};

export type IntegrationGroup = {
  id: string;
  name: string;
  description: string;
  requirement: string;
  platforms: IntegrationPlatform[];
};

export const integrationGroups: IntegrationGroup[] = [
  {
    id: "pagos",
    name: "Pagos y recaudación",
    description:
      "Conecta la venta con la confirmación del pago y el seguimiento del pedido o servicio.",
    requirement:
      "Requiere cuenta de comercio, credenciales y habilitación del proveedor. Las comisiones se contratan por separado.",
    platforms: [
      {
        id: "transbank",
        name: "Transbank · Webpay Plus",
        use: "Pagos online con tarjetas y confirmación de transacciones.",
        docs: "https://transbankdevelopers.com/documentacion/webpay-plus",
        logo: "transbank.svg",
        featured: true,
      },
      {
        id: "mercadopago",
        name: "Mercado Pago",
        use: "Checkout, estados de pago y notificaciones de cobro.",
        docs: "https://www.mercadopago.cl/developers/es/reference",
        logo: "mercadopago.svg",
        featured: true,
      },
      {
        id: "flow",
        name: "Flow",
        use: "Órdenes de pago, cobros y suscripciones según servicio.",
        docs: "https://developers.flow.cl/",
        logo: "flow.svg",
        featured: true,
      },
      {
        id: "khipu",
        name: "Khipu",
        use: "Cobros por transferencia y consulta del estado del pago.",
        docs: "https://docs.khipu.com/",
        logo: "khipu.svg",
        featured: true,
      },
    ],
  },
  {
    id: "erp",
    name: "ERP, contabilidad y facturación",
    description:
      "Evita duplicar registros entre la web, la administración, el inventario y los documentos de venta.",
    requirement:
      "Los módulos, la versión del ERP y los permisos contratados determinan los datos que se pueden intercambiar.",
    platforms: [
      {
        id: "bsale",
        name: "Bsale",
        use: "Productos, stock, clientes y documentos tributarios.",
        docs: "https://docs.bsale.dev/get-started/",
        logo: "bsale.svg",
        featured: true,
      },
      {
        id: "defontana",
        name: "Defontana",
        use: "Intercambio de información comercial con el ERP.",
        docs: "https://apiintegraciones.defontana.com/",
        logo: "defontana.svg",
        featured: true,
      },
      {
        id: "nubox",
        name: "Nubox",
        use: "Documentos de compra y venta, pagos y registros contables.",
        docs: "https://developers.nubox.com/",
        logo: "nubox.svg",
        featured: true,
      },
      {
        id: "sap",
        name: "SAP",
        use: "Procesos y datos empresariales mediante las APIs de cada producto.",
        docs: "https://api.sap.com/",
        logo: "sap.svg",
        featured: true,
      },
      {
        id: "odoo",
        name: "Odoo",
        use: "Ventas, inventario y gestión; acceso externo según plan y versión.",
        docs: "https://www.odoo.com/documentation/19.0/developer/reference/external_api.html",
      },
    ],
  },
  {
    id: "ecommerce",
    name: "Ecommerce y marketplaces",
    description:
      "Conecta productos, pedidos y clientes entre tu tienda y las herramientas que sostienen la venta.",
    requirement:
      "Se revisan permisos de la aplicación, plan de la tienda, versiones de API y reglas de cada marketplace.",
    platforms: [
      {
        id: "shopify",
        name: "Shopify",
        use: "Catálogo, pedidos e inventario a través de sus APIs y eventos.",
        docs: "https://shopify.dev/docs/api",
        logo: "shopify.svg",
        featured: true,
      },
      {
        id: "woocommerce",
        name: "WooCommerce",
        use: "Productos, pedidos, clientes y estados de compra en WordPress.",
        docs: "https://developer.woocommerce.com/docs/apis/",
        logo: "woocommerce.svg",
        featured: true,
      },
      {
        id: "jumpseller",
        name: "Jumpseller",
        use: "Sincronización de productos y pedidos de tu tienda.",
        docs: "https://jumpseller.com/support/api/",
      },
      {
        id: "mercadolibre",
        name: "Mercado Libre",
        use: "Publicaciones, ventas y datos autorizados de la cuenta vendedora.",
        docs: "https://developers.mercadolibre.cl/",
      },
    ],
  },
  {
    id: "crm",
    name: "CRM y gestión comercial",
    description:
      "Convierte una consulta de tu web en una oportunidad que tu equipo pueda atender y seguir.",
    requirement:
      "Se acuerdan campos, responsables, consentimiento y reglas para evitar contactos duplicados.",
    platforms: [
      {
        id: "hubspot",
        name: "HubSpot",
        use: "Contactos, negocios y seguimiento de oportunidades comerciales.",
        docs: "https://developers.hubspot.com/docs/api-reference/latest/overview",
        logo: "hubspot.svg",
        featured: true,
      },
      {
        id: "salesforce",
        name: "Salesforce",
        use: "Clientes, oportunidades y procesos mediante APIs autorizadas.",
        docs: "https://developer.salesforce.com/developer-centers/integration-apis",
      },
      {
        id: "zoho",
        name: "Zoho CRM",
        use: "Leads, contactos, negocios y avisos de cambios en el CRM.",
        docs: "https://www.zoho.com/crm/developer/docs/api/v8/",
      },
      {
        id: "pipedrive",
        name: "Pipedrive",
        use: "Personas, empresas, actividades y etapas de venta.",
        docs: "https://developers.pipedrive.com/docs/api/v1",
      },
    ],
  },
  {
    id: "logistica",
    name: "Despachos y logística",
    description:
      "Lleva el pedido desde tu tienda hasta la operación de despacho, con información para postventa.",
    requirement:
      "Tarifas, cobertura y servicios dependen del contrato y las credenciales del operador logístico.",
    platforms: [
      {
        id: "chilexpress",
        name: "Chilexpress",
        use: "Cotización, órdenes de transporte y seguimiento de envíos.",
        docs: "https://developers.wschilexpress.com/como-integrarse",
        logo: "chilexpress.svg",
        featured: true,
      },
      {
        id: "starken",
        name: "Starken",
        use: "Tarifas, órdenes de flete y tracking del despacho.",
        docs: "https://starken.cl/integraciones",
        logo: "starken.webp",
        featured: true,
      },
      {
        id: "shipit",
        name: "Shipit",
        use: "Pedidos, cotización y seguimiento con servicios de despacho.",
        docs: "https://developers.shipit.cl/reference/comienza-con-nuestra-api",
        logo: "shipit.png",
        featured: true,
      },
    ],
  },
  {
    id: "personas",
    name: "Personas y gastos",
    description:
      "Relaciona información del equipo y rendiciones con los procesos internos que necesita tu organización.",
    requirement:
      "Los datos personales y laborales requieren permisos limitados por función y autorización de la empresa.",
    platforms: [
      {
        id: "buk",
        name: "Buk",
        use: "Información de personas y organización según los permisos del token.",
        docs: "https://supportcenter.buk.cl/hc/es-419/articles/36657679009307-C%C3%B3mo-integrarse-a-Buk-a-trav%C3%A9s-de-API",
        logo: "buk.svg",
        featured: true,
      },
      {
        id: "talana",
        name: "Talana",
        use: "Datos de personas, asistencia y otros módulos habilitados.",
        docs: "https://developers.talana.com/docs/getting-started",
      },
      {
        id: "rindegastos",
        name: "Rindegastos",
        use: "Rendiciones y gastos aprobados para flujos administrativos.",
        docs: "https://rindegastos.com/documentacion-api",
      },
    ],
  },
  {
    id: "comunicacion",
    name: "Mensajería y comunicación",
    description:
      "Envía confirmaciones y avisos útiles en el canal que corresponde a cada etapa de atención.",
    requirement:
      "Requiere consentimiento, configuración del remitente y cumplimiento de las políticas y plantillas del canal.",
    platforms: [
      {
        id: "whatsapp",
        name: "WhatsApp Business Platform",
        use: "Mensajes y notificaciones mediante la API oficial de Meta.",
        docs: "https://developers.facebook.com/docs/whatsapp/cloud-api/",
        logo: "whatsapp.svg",
        featured: true,
      },
      {
        id: "twilio",
        name: "Twilio",
        use: "Mensajería programable según canales y cobertura contratados.",
        docs: "https://www.twilio.com/docs/messaging",
      },
      {
        id: "brevo",
        name: "Brevo",
        use: "Correos transaccionales, contactos y eventos de comunicación.",
        docs: "https://developers.brevo.com/",
      },
      {
        id: "mailchimp",
        name: "Mailchimp",
        use: "Audiencias y campañas con datos autorizados de tus formularios.",
        docs: "https://mailchimp.com/developer/",
      },
    ],
  },
  {
    id: "productividad",
    name: "Productividad y reportes",
    description:
      "Conecta los datos de operación con documentos, calendarios y paneles para tu equipo.",
    requirement:
      "Se definen cuentas de servicio, accesos a archivos y licencias necesarias para cada herramienta.",
    platforms: [
      {
        id: "google",
        name: "Google Workspace",
        use: "Google Sheets, Drive, Gmail y Calendar según permisos.",
        docs: "https://developers.google.com/workspace",
        logo: "google.svg",
        featured: true,
      },
      {
        id: "microsoft",
        name: "Microsoft 365",
        use: "Excel, Outlook, Teams y SharePoint mediante Microsoft Graph.",
        docs: "https://learn.microsoft.com/es-es/graph/overview",
        logo: "microsoft.svg",
        featured: true,
      },
      {
        id: "powerbi",
        name: "Microsoft Power BI",
        use: "Reportes y conjuntos de datos; publicación según licenciamiento.",
        docs: "https://learn.microsoft.com/es-es/rest/api/power-bi/",
      },
      {
        id: "slack",
        name: "Slack",
        use: "Avisos de tareas, solicitudes y eventos a canales del equipo.",
        docs: "https://api.slack.com/",
      },
    ],
  },
  {
    id: "identidad",
    name: "Identidad y acceso",
    description:
      "Evalúa un acceso centralizado para que cada persona utilice los servicios que le corresponden.",
    requirement:
      "La autenticación se diseña con permisos mínimos y políticas de acceso; no constituye una certificación de seguridad.",
    platforms: [
      {
        id: "entra",
        name: "Microsoft Entra ID",
        use: "Inicio de sesión empresarial con OAuth 2.0 y OpenID Connect.",
        docs: "https://learn.microsoft.com/es-es/entra/identity-platform/",
      },
      {
        id: "auth0",
        name: "Auth0",
        use: "Identidad, inicio de sesión y autorización de aplicaciones.",
        docs: "https://auth0.com/docs",
      },
      {
        id: "googleidentity",
        name: "Google Identity",
        use: "Inicio de sesión con Google y acceso autorizado a APIs.",
        docs: "https://developers.google.com/identity",
      },
    ],
  },
  {
    id: "publico",
    name: "Servicios públicos y datos en Chile",
    description:
      "Evalúa procesos tributarios y consultas de información pública con las vías oficiales de cada institución.",
    requirement:
      "La facturación exige los requisitos del SII. La API de Mercado Público entrega consultas; no implica presentar ofertas ni acceso a sistemas internos.",
    platforms: [
      {
        id: "sii",
        name: "Servicio de Impuestos Internos · SII",
        use: "Documentos tributarios mediante proveedor o solución habilitada; sujeto a certificación y autorización.",
        docs: "https://www.sii.cl/servicios_online/1039-1182.html",
      },
      {
        id: "mercadopublico",
        name: "ChileCompra · Mercado Público",
        use: "Consulta de licitaciones y órdenes de compra según cobertura de la API.",
        docs: "https://www.chilecompra.cl/api/",
      },
    ],
  },
];

export const integrationPlatformCount = integrationGroups.reduce(
  (count, group) => count + group.platforms.length,
  0,
);
