import type { NextConfig } from "next";

type Redirect = Awaited<ReturnType<NonNullable<NextConfig["redirects"]>>>[number];
import {
  PRICE_PAGE_DESTINATIONS,
  PRICE_PAGE_SOURCES,
  PUBLIC_PRICES_VISIBLE,
  QUOTE_REQUEST_PATH,
} from "./src/config/price-visibility";
import { publicSupabaseKey, publicSupabaseUrl } from "./src/lib/supabase/public-config";

const isDevelopment = process.env.NODE_ENV !== "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://www.google.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isDevelopment ? " http://localhost:* ws://localhost:* ws://127.0.0.1:*" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googleadservices.com https://www.google.com https://pagead2.googlesyndication.com https://*.doubleclick.net https://*.supabase.co wss://*.supabase.co https://api.resend.com https://sandbox.flow.cl https://www.flow.cl`,
  // 'self' y blob: habilitan el visor de PDF embebido y la impresión de
  // documentos propios (contratos, cotizaciones) desde un iframe del mismo
  // origen. Sin ellos el navegador bloquea el marco y no se ve nada.
  // www.google.com permite el mapa embebido de la oficina (footer).
  "frame-src 'self' blob: https://www.googletagmanager.com https://www.google.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "manifest-src 'self'",
  "media-src 'self' data: https:",
  "worker-src 'self' blob:",
].join("; ");

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
];

const privateNoIndexHeaders = [
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "X-Robots-Tag",
    value: "noindex, nofollow, noarchive",
  },
];

const privateHtmlRoutes = [
  "/admin/:path*",
  "/portal-clientes/:path*",
  "/administracion/:path*",
  "/equipo/:path*",
  "/clientes/:path*",
  "/portal-comercial/:path*",
  "/checkout/:path*",
  "/pagos/:path*",
  "/roadmap",
];

/**
 * Con los precios ocultos (src/config/price-visibility.ts) las páginas que giran
 * en torno a montos llevan a "Solicitar cotización". Son redirecciones temporales
 * (307): el código de esas páginas no se tocó y, al volver a mostrar los precios,
 * estas reglas desaparecen solas.
 */
const priceRedirects = PUBLIC_PRICES_VISIBLE
  ? []
  : [...PRICE_PAGE_SOURCES].map((source) => ({
      source,
      destination: QUOTE_REQUEST_PATH,
      permanent: false,
    }));

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_SUPABASE_URL: publicSupabaseUrl(
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
    ),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: publicSupabaseKey(
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY,
    ),
  },
  poweredByHeader: false,
  agentRules: false,
  // Next.js y la API comparten los 512 MB del servicio en Render.
  cacheMaxMemorySize: 8 * 1024 * 1024,
  experimental: {
    preloadEntriesOnStart: false,
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    deviceSizes: [320, 384, 640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128, 200, 256, 300, 384, 512, 640, 800],
    qualities: [70, 75, 80, 85, 90, 95],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.falabella.com",
      },
      {
        protocol: "https",
        hostname: "cdnx.jumpseller.com",
      },
      {
        // Imágenes subidas al Storage de Supabase (portadas de blog e imágenes de casos)
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
  async redirects() {
    const rules: Redirect[] = [
      ...priceRedirects,
      {
        source: "/clientes/admin",
        destination: "/administracion/portal-clientes",
        permanent: false,
      },
      {
        source: "/clientes/admin/:path*",
        destination: "/administracion/portal-clientes/:path*",
        permanent: false,
      },
      { source: "/admin/:path*", destination: "/administracion/:path*", permanent: false },
      { source: "/portal-clientes/:path*", destination: "/clientes/:path*", permanent: false },
      // Consolidación SEO: estas URLs antiguas o duplicadas ya compiten con
      // páginas principales. Los redirects permanentes concentran sus señales
      // y evitan que Google siga rastreando versiones equivalentes.
      {
        source: "/blog/seo-para-pymes-chile",
        destination: "/servicios/seo-para-empresas-chile",
        permanent: true,
      },
      // Artículos históricos que Google indexó y que hoy responden 404 porque su
      // contenido se retiró del código. Los que tienen un reemplazo claro se
      // consolidan aquí; el resto se restaura en su misma URL desde la base.
      // Todos los destinos son rutas estáticas: nunca dependen de la base de
      // datos, así que un redirect no puede terminar en 404.
      {
        // Canibalizaba con /blog/cuanto-cuesta-pagina-web-empresa-chile. /planes
        // es la URL canónica de la intención "precio página web Chile".
        source: "/blog/cuanto-cuesta-una-pagina-web-en-chile",
        destination: "/planes",
        permanent: true,
      },
      {
        source: "/blog/como-elegir-agencia-diseno-web-chile",
        destination: "/recursos/como-elegir-empresa-desarrollo-web-chile",
        permanent: true,
      },
      {
        source: "/blog/elegir-wordpress-nextjs-saas-web-empresa-chile",
        destination: "/recursos/wordpress-vs-web-a-medida-chile",
        permanent: true,
      },
      {
        source: "/blog/diseno-web-chile-vs-plantillas",
        destination: "/recursos/wordpress-vs-web-a-medida-chile",
        permanent: true,
      },
      {
        source: "/blog/landing-pages-para-empresas-checklist",
        destination: "/servicios/landing-pages-para-empresas",
        permanent: true,
      },
      {
        source: "/blog/mantencion-web-chile-que-incluye",
        destination: "/servicios/mantencion-web-chile",
        permanent: true,
      },
      {
        source: "/blog/por-que-empresa-necesita-web-profesional",
        destination: "/paginas-web-para-empresas",
        permanent: true,
      },
      {
        source: "/servicios/desarrollo-web-chile",
        destination: "/desarrollo-web",
        permanent: true,
      },
      {
        source: "/servicios/paginas-web-para-empresas",
        destination: "/paginas-web-para-empresas",
        permanent: true,
      },
      {
        // URL antigua de la money page de empresas. Se renombró al slug
        // exact-match; todas las demás reglas apuntan ya al destino final
        // para no encadenar redirecciones.
        source: "/diseno-web-empresas",
        destination: "/paginas-web-para-empresas",
        permanent: true,
      },
      {
        source: "/servicios/creacion-de-sitios-web-para-empresas",
        destination: "/desarrollo-web",
        permanent: true,
      },
      {
        source: "/servicios/paginas-web-para-pymes",
        destination: "/paginas-web-para-pymes",
        permanent: true,
      },
      {
        source: "/servicios/diseno-web-chile",
        destination: "/paginas-web-para-empresas",
        permanent: true,
      },
      {
        source: "/servicios/agencia-diseno-web-chile",
        destination: "/paginas-web-para-empresas",
        permanent: true,
      },
      {
        // "Diseño web Santiago" se consolida en la página pilar de Santiago.
        source: "/servicios/diseno-web-santiago",
        destination: "/paginas-web-santiago",
        permanent: true,
      },
      {
        // Duplicaba la intención de /tiendas-online con contenido casi igual.
        source: "/tiendas-online-chile",
        destination: "/tiendas-online",
        permanent: true,
      },
      {
        // Duplicaba la intención de /sistemas-web (mismo metaTitle objetivo).
        source: "/sistemas-web-a-medida",
        destination: "/sistemas-web",
        permanent: true,
      },
      // Landings locales generadas por plantilla (5 servicios × 35 comunas):
      // contenido casi duplicado sin valor individual. Se consolidan en la
      // página del servicio; las variantes "santiago" van a la página local real.
      {
        source: "/desarrollo-web/santiago",
        destination: "/desarrollo-web-santiago",
        permanent: true,
      },
      {
        source: "/desarrollo-web/:ubicacion",
        destination: "/desarrollo-web",
        permanent: true,
      },
      {
        source: "/diseno-web/santiago",
        destination: "/paginas-web-santiago",
        permanent: true,
      },
      {
        source: "/diseno-web/:ubicacion",
        destination: "/paginas-web-para-empresas",
        permanent: true,
      },
      {
        source: "/diseno-web",
        destination: "/paginas-web-para-empresas",
        permanent: true,
      },
      {
        source: "/paginas-web-para-pymes/santiago",
        destination: "/paginas-web-santiago",
        permanent: true,
      },
      {
        source: "/paginas-web-para-pymes/:ubicacion",
        destination: "/paginas-web-para-pymes",
        permanent: true,
      },
      {
        // Consolida las antiguas landings por comuna, pero NO las subpáginas
        // reales del cluster de sistemas, que tienen contenido propio.
        source:
          "/sistemas-web/:ubicacion((?!intranet-corporativa$|gestion-documental$|control-flota$|gestion-personas$).*)",
        destination: "/sistemas-web",
        permanent: true,
      },
      {
        source: "/soporte-ti/santiago",
        destination: "/soporte-ti-pymes-santiago",
        permanent: true,
      },
      {
        source: "/soporte-ti/:ubicacion",
        destination: "/soporte-ti",
        permanent: true,
      },
      {
        // URL padre del cluster vertical (/paginas-web/transporte-logistica,
        // etc.): no tiene página propia y daba 404. Se resuelve en la portada,
        // que cubre la intención general "páginas web". Solo coincide con la
        // ruta exacta, así que las 4 verticales siguen funcionando.
        source: "/paginas-web",
        destination: "/",
        permanent: true,
      },
      {
        // Variante corta de la URL de conversión; la canónica es /cotizador.
        source: "/cotizar",
        destination: "/cotizador",
        permanent: true,
      },
      {
        // Productos TI dejó de ser línea comercial pública. No existe página
        // equivalente, así que la intención "qué ofrece Zyteron" se resuelve
        // en el hub de servicios. El catálogo sigue vivo en el panel privado.
        source: "/productos",
        destination: "/servicios",
        permanent: true,
      },
      {
        source: "/productos/:path*",
        destination: "/servicios",
        permanent: true,
      },
      {
        // Hub local noindex y huérfano: se consolida en el servicio principal.
        source: "/ciudades",
        destination: "/desarrollo-web",
        permanent: true,
      },
      {
        source: "/ciudades/santiago",
        destination: "/desarrollo-web-santiago",
        permanent: true,
      },
      {
        source: "/ciudades/:slug",
        destination: "/desarrollo-web",
        permanent: true,
      },
      {
        source: "/nosotros",
        destination: "/quienes-somos",
        permanent: true,
      },
      {
        source: "/nosotros/:path*",
        destination: "/quienes-somos",
        permanent: true,
      },
      {
        // /paquetes ya no existe: se unifica en /cotizador para no competir.
        source: "/paquetes",
        destination: "/cotizador",
        permanent: true,
      },
      {
        source: "/paquetes/:path*",
        destination: "/cotizador",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.zyteron.cl",
          },
          {
            type: "header",
            key: "x-forwarded-proto",
            value: "http",
          },
        ],
        destination: "https://www.zyteron.cl/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "zyteron.cl",
          },
        ],
        destination: "https://www.zyteron.cl/:path*",
        permanent: true,
      },
    ];
    // Con los precios ocultos, ningún redirect antiguo debe terminar en una
    // página de precios (evita cadenas): todos apuntan a la solicitud de cotización.
    if (PUBLIC_PRICES_VISIBLE) return rules;
    return rules.map((rule) =>
      PRICE_PAGE_DESTINATIONS.has(rule.destination)
        ? { ...rule, destination: QUOTE_REQUEST_PATH }
        : rule,
    );
  },
  async headers() {
    return [
      ...privateHtmlRoutes.map((source) => ({
        source,
        headers: privateNoIndexHeaders,
      })),
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/boletas/consulta",
        headers: [...privateNoIndexHeaders, { key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/:all*(svg|jpg|jpeg|png|webp|gif|ico|avif|woff|woff2|ttf)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
