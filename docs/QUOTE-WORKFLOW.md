# CRM y flujo de cotización

## CRM

```mermaid
stateDiagram-v2
  [*] --> PROSPECT
  PROSPECT --> CONTACTED
  CONTACTED --> MEETING
  MEETING --> DISCOVERY
  DISCOVERY --> OPPORTUNITY
  OPPORTUNITY --> PROPOSAL
  PROPOSAL --> NEGOTIATION
  NEGOTIATION --> WON
  NEGOTIATION --> LOST
  WON --> CLIENT_ONBOARDING
```

Cada transición crea actividad, actor, timestamp, nota estructurada y próxima acción. Los estados y transiciones permitidas se configuran por proceso, con una versión de workflow vigente.

## Agregado Quote

- `quotes`: número, cliente/oportunidad, owner, moneda, estado y versión vigente.
- `quote_versions`: snapshot inmutable de datos comerciales, totales, condiciones y política aplicada.
- `quote_items`: productos/servicios, cantidades, precios, impuestos y descuentos.
- `quote_approvals`: requisito, nivel, decisión, razón y actor.
- `quote_deliveries`: versión, canal, destinatarios, estado de envío y proveedor.
- `quote_acceptances`: quién, método, evidencia, timestamp y términos aceptados.

Editar una cotización enviada crea una versión nueva. Nunca se modifica la versión que el cliente recibió.

## Flujo Cotización → PDF → Cliente

```mermaid
sequenceDiagram
  actor Sales
  participant API
  participant DB
  participant Bus
  participant Renderer
  participant Blob
  participant Email

  Sales->>API: crear/editar borrador
  API->>DB: quote + version + items
  Sales->>API: solicitar aprobación
  API->>DB: evaluar policy y crear approvals
  Sales->>API: generar y enviar versión aprobada
  API->>DB: transacción estado + outbox
  DB-->>Bus: DocumentRenderRequested
  Bus->>Renderer: render version exacta
  Renderer->>Blob: PDF privado + hash
  Renderer->>DB: document_version READY
  DB-->>Bus: QuoteDocumentReady
  Bus->>Email: enviar enlace/adjunto autorizado
  Email->>DB: delivery status
  DB-->>Bus: QuoteSent
```

## Motor PDF

- Worker dedicado y plantilla versionada.
- Input JSON canónico generado desde una `quote_version`.
- HTML/CSS o motor elegido sin acceso arbitrario a red/archivos.
- PDF con número, versión, fechas, moneda, impuestos, condiciones y datos legales.
- Guardar hash SHA-256, tamaño, template version y ETag de Blob.
- Una regeneración idéntica no crea otro documento salvo solicitud explícita.
- El endpoint de descarga vuelve a autorizar; el contenedor no es público.

## Aprobaciones y descuentos

Las reglas son datos: porcentaje/monto, servicio, margen, rol/capacidad, vigencia y secuencia. El API calcula la política sobre el snapshot. Cambiar una regla no altera aprobaciones históricas.

## Envío

- Destinatarios provienen de contactos autorizados, no emails codificados.
- Azure Communication Services registra message ID, entrega, rebote y queja cuando esté disponible.
- Reintentar sólo errores transitorios con la misma clave idempotente.
- La cotización pasa a `SENT` sólo después de aceptar el proveedor el envío; fallos quedan visibles.
- El cuerpo no incluye secretos y los links expiran.

## Aceptación y conversión

La aceptación debe vincular identidad, versión exacta, términos y evidencia. Después:

1. estado `ACCEPTED`;
2. evento `QUOTE_ACCEPTED`;
3. comando idempotente `ConvertQuoteToWorkOrder`;
4. OT enlazada por constraint única;
5. estado `CONVERTED` sólo cuando la OT existe.

## Pruebas mínimas

- totales, impuestos, redondeo y moneda;
- versiones inmutables;
- políticas en límites exactos;
- impedir envío sin aprobación;
- idempotencia de render, envío, aceptación y conversión;
- PDF corresponde a la versión enviada;
- acceso cruzado de clientes rechazado;
- override auditado y notificado.

