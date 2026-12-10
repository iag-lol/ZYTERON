# Rifas, sorteos y stickers digitales — estrategia SEO y estado de implementación

Actualizado: 9 de diciembre de 2026. Rama `codex/rifas-sorteos-20261209` (basada en `codex/rediseno-visual-20261110`, el diseño publicado).

> **Alerta legal previa a cualquier publicación comercial.** Las fuentes oficiales consultadas indican que las rifas y sorteos con autorización se tramitan ante la Subsecretaría del Interior ([ChileAtiende, ficha 3760](https://www.chileatiende.gob.cl/fichas/3760)) y que ese marco está pensado para fines benéficos. Un análisis jurídico citado en los resultados sostiene que la normativa no contempla la venta online. No se pudo confirmar en esta revisión el alcance vigente para campañas online. **Antes de publicar y de captar clientes con esta oferta, un abogado debe validar el modelo comercial** (venta de «stickers digitales» asociados a un sorteo de premios). El contenido evita presentar los stickers como un mecanismo para eludir restricciones y condiciona toda campaña real a su validación jurídica.

## 1. Rutas y decisiones de arquitectura

| Ruta | Rol | Indexación |
| --- | --- | --- |
| `/desarrollo-web-rifas-sorteos` | Página pilar (intención comercial principal) | index |
| `/desarrollo-web-rifas-sorteos/precios` | Intención de costo/cotización | index |
| `/desarrollo-web-rifas-sorteos/stickers-digitales` | Intención de tienda de stickers con números únicos | index |
| `/desarrollo-web-rifas-sorteos/ruleta-digital` | Intención de ruleta digital para sorteos | index |
| `/desarrollo-web-rifas-sorteos/sorteo-al-agua` | Intención de sorteo al agua | index |
| `/demo/rifas-sorteos` | Demostración con datos ficticios | **noindex**, fuera del sitemap |

**Páginas evaluadas y descartadas** (para evitar canibalización): `/rifas-online` y `/sorteos-de-autos` comparten la intención comercial del pilar (su H1 ya incluye «rifas», «sorteos de autos»). Se cubren con el pilar y se reevaluarán con datos de Search Console. Cualquier otro slug bajo la carpeta responde 404 real (`dynamicParams = false`). No se crean páginas por ciudad ni sucursales simuladas: la cobertura nacional se declara en texto.

Enlazado interno hacia el pilar: menú «Soluciones» (escritorio y móvil), familia «Ecommerce y catálogos» (`/servicios` y portada), pie de página, `/tiendas-online` (enlaces relacionados), `/cotizador`, `/demos`, mapa del sitio, `llms.txt`. Subpáginas ↔ pilar ↔ demo ↔ servicios existentes (tiendas, sistemas web, automatización, WhatsApp, soporte TI, planes).

## 2. Palabras clave

**No hay volúmenes de búsqueda verificables en este informe.** No hubo acceso a Google Search Console, Keyword Planner, Trends ni Bing Webmaster Tools, y no se inventan cifras. La columna «Volumen» queda pendiente de esas fuentes. Relevancia y potencial de conversión son una **estimación editorial** (no un dato medido).

Intención: C = comercial/contratación, T = transaccional/cotización, I = informativa/funcional.

| Palabra clave | Int. | Volumen | Relevancia | Potencial | Página objetivo |
| --- | --- | --- | --- | --- | --- |
| Crear página web de rifas Chile | C | pendiente | Alta | Alto | Pilar |
| Desarrollo web para rifas | C | pendiente | Alta | Alto | Pilar |
| Páginas web para rifas online | C | pendiente | Alta | Alto | Pilar |
| Crear página web para rifar autos | C | pendiente | Alta | Alto | Pilar |
| Desarrollo de páginas web para sorteos | C | pendiente | Alta | Alto | Pilar |
| Crear plataforma de rifas / plataforma de rifas personalizada | C | pendiente | Alta | Alto | Pilar |
| Diseño web para rifas de autos | C | pendiente | Alta | Medio | Pilar |
| Sistema web para rifas · software para rifas online Chile | C | pendiente | Alta | Alto | Pilar |
| Empresa que desarrolla páginas de rifas · programador de páginas web para rifas | C | pendiente | Alta | Alto | Pilar |
| Desarrollo de plataformas de sorteos / de concursos | C | pendiente | Media | Medio | Pilar |
| Crear tienda de stickers digitales · página web para vender stickers digitales | C | pendiente | Alta | Alto | Stickers digitales |
| Desarrollo web para stickers digitales · plataforma de venta de stickers digitales Chile · tienda online de stickers digitales | C | pendiente | Alta | Alto | Stickers digitales |
| Cuánto cuesta crear una página web de rifas · precio página web de rifas Chile | T | pendiente | Alta | Alto | Precios |
| Precio plataforma de sorteos · desarrollo web para sorteos de autos precio | T | pendiente | Alta | Alto | Precios |
| Cotizar página web para rifas · contratar desarrollo web para rifas | T | pendiente | Alta | Muy alto | Precios + formulario |
| Crear página de sorteos con pagos online | T | pendiente | Alta | Alto | Pilar |
| Página de rifas con dominio propio · plataforma de rifas sin comisión de desarrollo sobre ventas | T | pendiente | Alta | Alto | Pilar |
| Página web de stickers con carrito de compras | T | pendiente | Media | Medio | Stickers digitales |
| Sistema de números únicos para stickers · plataforma de stickers con panel administrativo | I | pendiente | Alta | Medio | Stickers digitales |
| Software para administrar concursos promocionales | I | pendiente | Media | Medio | Pilar |
| Sistema de sorteos con ruleta digital · ruleta digital para sorteos | I | pendiente | Alta | Medio | Ruleta digital |
| Plataforma de sorteo al agua | I | pendiente | Alta | Medio | Sorteo al agua |
| Sistema de sorteos para transmisiones en vivo | I | pendiente | Media | Medio | Ruleta digital / pilar |
| Tienda online de productos digitales con automatización · plataforma de sorteos con correo automático | I | pendiente | Media | Bajo–medio | Pilar |

**Riesgo de intención mezclada:** términos como «ruleta digital para sorteos» y «sorteo al agua» también los buscan personas que quieren participar o usar una ruleta gratuita, no contratar desarrollo. Las páginas están redactadas para el comprador de tecnología (cotización, precios, límites), pero el CTR/conversión real deberá medirse en Search Console y GA4.

## 3. Análisis de competencia (acotado)

Alcance: se usó una herramienta de búsqueda web de uso general, no consultas desde `google.cl`. **Es una primera aproximación; el análisis de SERP real en Chile queda pendiente** (posiciones, títulos, esquema, enlaces, autoridad).

Observado:
- **Demanda de desarrollo a medida**: múltiples publicaciones en Workana piden plataformas de rifas/sorteos con compra y gestión de tickets (señal de demanda de compradores de tecnología; sin precios publicados).
- **Plataformas de sorteos ya instaladas**: aparece al menos una plataforma chilena de sorteos online (Premia2) y apps de rifas; operan como plataformas compartidas, no como desarrollo con marca propia del cliente.
- **Contenido de precios genérico**: GoDaddy publica un rango de $500.000–$2.000.000 CLP para páginas web en general; no hay una referencia pública específica de precio para plataformas de rifas.
- **Contexto editorial**: cobertura de prensa sobre el aumento de sorteos online (p. ej. El Dínamo, abril de 2026), útil para entender la intención de búsqueda y el escrutinio público.
- **Fuentes oficiales** relevantes para citar: ChileAtiende ficha 3760 y el portal `rifasycolectas.interior.gob.cl`.

Oportunidad de diferenciación aplicada: precios y mensualidades publicados con IVA aclarado, separación desarrollo/mensualidad, tabla comparativa, límites explícitos (sin «ilimitado»), rol de Zyteron como proveedor, FAQ de 20 preguntas y advertencia legal visible. No se copió contenido ni diseño.

## 4. SEO técnico implementado

- Contenido completo en el HTML inicial (RSC estático; pilar y subpáginas prerenderizadas en build). Sin imágenes raster en la página comercial (ilustraciones SVG): sin riesgo de CLS por imágenes.
- `title` y `meta description` del pilar exactamente como se propuso. Canonical, Open Graph, Twitter Card (imagen social propia generada con `next/og`), `lang="es-CL"`, robots `index,follow` con directivas de snippet.
- Un solo H1 por página, jerarquía H2/H3, breadcrumbs visibles y en JSON-LD, tablas con `caption` y `scope`.
- JSON-LD en `@graph` con `@id` consistentes: `WebPage`, `BreadcrumbList`, `Service` + `OfferCatalog`/`Offer` (CLP, `valueAddedTaxIncluded: false`, `minPrice` desde la misma fuente que la tabla visible) y `FAQPage`; el `Organization`/`WebSite` ya existentes se referencian por `@id`. Sin reseñas, calificaciones ni ubicaciones inventadas. `VideoObject`/`Article` no se emiten porque no hay video ni artículos publicados.
- Demo con `noindex, follow`; fuera del sitemap. Sitemap con las 5 URLs nuevas (lastmod = fecha real de la última revisión del contenido). Rutas administrativas ya protegidas por `proxy.ts`.
- `llms.txt` actualizado con los planes de rifas desde la fuente única. No se agregaron archivos ni etiquetas «obligatorias» para IA sin respaldo documental.
- Precios en un único módulo (`src/config/rifas-sorteos.ts`) con prueba automatizada: infraestructura + soporte = mensualidad, escalado entre planes, un único plan recomendado.

## 5. Medición

Eventos (solo ruta pública e id de plan; nunca nombre, correo, RUT ni teléfono): `view_raffle_service`, `view_pricing`, `select_plan`, `view_demo`, `click_whatsapp`, `begin_quote`, `submit_quote`, `generate_lead`.
- `generate_lead` se emite una vez por `lead_id` (deduplicación existente); `submit_quote` y `quote_request_submit` son eventos de embudo distintos. **Se recomienda marcar solo `generate_lead` como evento clave en GA4.**
- Los enlaces con `data-analytics-event` no emiten además el evento genérico `whatsapp_click`.
- El plan queda en el payload del formulario y en el panel comercial; el origen y los UTM viajan como respuesta «Origen comercial (UTM)».

## 6. Plan editorial (no publicado)

No se publicaron artículos: el blog se administra desde el CMS (Supabase) y el contenido legal exige revisión previa. Orden sugerido (cada uno con una intención concreta, autoría y fecha reales, fuentes oficiales y CTA a cotización):

1. Cuánto cuesta crear una página web para rifas en Chile → enlaza a `/precios`.
2. Qué incluye una plataforma de venta de stickers digitales → `/stickers-digitales`.
3. Cómo elegir una empresa de desarrollo web para sorteos → pilar.
4. Diferencias entre una plataforma propia y una compartida → pilar.
5. Ventajas de administrar tu propia tienda de productos digitales → `/tiendas-online`.
6. Qué es una ruleta digital para sorteos → `/ruleta-digital`.
7. En qué consiste la modalidad de sorteo al agua → `/sorteo-al-agua`.
8. Seguridad y trazabilidad de números únicos → `/stickers-digitales`.
9. Cómo elegir infraestructura para una campaña de alto tráfico → `/soporte-ti`.
10. Costos de mantenimiento de plataformas de sorteos → `/precios`.
11. Requisitos legales y tecnológicos de concursos promocionales en Chile (**requiere revisión de un abogado; citar ChileAtiende y la BCN**).
12. Integraciones de correo y WhatsApp para tiendas digitales → `/automatizacion-whatsapp-empresas`.

## 7. Pendientes y decisiones del equipo

- **Revisión jurídica** del modelo (ver alerta). Condiciona lanzar la sección y cualquier campaña.
- **Fotografías reales de vehículos**: la página y la demo usan ilustraciones SVG de un vehículo ficticio. Reemplazar por fotografías propias o con licencia comprada (no se descargó ni se usó material de terceros).
- **Verificar con proveedores** (pasarela, correo transaccional, WhatsApp/Meta) que aceptan el modelo, y con Render/Supabase los costos reales antes de fijar límites de capacidad definitivos. No se contrató ningún servicio.
- **Amazon SES u otro proveedor transaccional**: evaluar; hoy el sitio usa Resend.
- Búsqueda de volúmenes y SERP reales (Search Console, Keyword Planner, Trends, Bing).
- Lighthouse y Core Web Vitals de **campo** (CrUX/Search Console) tras publicar; los valores de laboratorio de abajo no los reemplazan.

## 8. Costos externos potenciales

Pasarela de pagos (comisiones del proveedor), dominios del cliente, mensajes de WhatsApp Business (por conversación/plantilla), correo transaccional sobre el límite del plan, almacenamiento/base de datos sobre el límite del plan, asesoría legal, fotografía de vehículos. Ninguno se contrató ni comprometió.

## 9. Indexación (después de publicar)

1. Search Console: inspeccionar y solicitar indexación de `/desarrollo-web-rifas-sorteos` y las 4 subpáginas; reenviar `sitemap.xml`; confirmar que `/demo/rifas-sorteos` figura como «Excluida por noindex».
2. Bing Webmaster Tools: reenviar sitemap y usar «Inspección de URL»; revisar el informe de datos estructurados.
3. Validar JSON-LD con [Schema Markup Validator](https://validator.schema.org/) y [Rich Results Test](https://search.google.com/test/rich-results). FAQPage ya no genera resultados enriquecidos para la mayoría de los sitios; se mantiene por claridad semántica, sin esperar fragmentos.
4. En 4–6 semanas: consultas, CTR y posición por página; decidir si `/rifas-online` o `/sorteos-de-autos` tienen intención diferenciada.
5. Marcar `generate_lead` como evento clave en GA4 y revisar en DebugView que no haya duplicados.

## 10. Resultados de calidad (laboratorio, build de producción local)

Lighthouse 12 contra `next start` local, 9 de diciembre de 2026. Son **métricas de laboratorio** (móvil con throttling simulado 4G/CPU 4x); no equivalen a datos reales de usuarios (CrUX).

| Página | Perf. móvil | Perf. escritorio | Accesibilidad | Buenas prácticas | SEO | LCP móvil | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pilar | 88 | 100 | 100 | 100 | 100 | 3,8 s | 0 | ~10 ms |
| `/precios` | 90 | 100 | 100 | 100 | 100 | 3,5 s | 0 | 0 |
| `/demo/rifas-sorteos` | 90 | 100 | 100 | 100 | 66* | 3,5 s | 0 | 0 |

\* La demo es `noindex` por diseño; Lighthouse penaliza SEO por eso.

**No se cumple todavía** la meta de LCP ≤ 2,5 s ni Performance móvil > 90 en el pilar. La referencia del sitio existente medida igual es 89–90 (`/planes`, `/servicios`) con LCP 3,6–3,7 s: el cuello de botella es común (≈44 KB de CSS global bloqueante y las fuentes), y el pilar agrega un archivo CSS propio (~300 ms simulados). Mejorarlo de forma global (CSS crítico en línea, precarga de fuentes) afecta a todo el sitio y se dejó fuera de esta entrega para no alterar las reglas vigentes.

Pruebas en navegador (`scripts/qa-rifas.mjs`, 110 comprobaciones): sin desbordes horizontales a 1440/390/360 px, sin errores de consola, axe sin violaciones graves en las 6 páginas (se excluye el encabezado global: `label-content-name-mismatch` en `.brand` es un hallazgo previo que también aparece en `/planes` y `/servicios`), validación y envío del formulario con el payload verificado contra el esquema del servidor, eventos de analítica sin datos personales y recorrido completo de la demo (incluida la animación real de ruleta y sorteo al agua).
