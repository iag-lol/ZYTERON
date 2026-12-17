# Eventos, notificaciones y tiempo real

## Principio

Las notificaciones son consecuencia de eventos comprometidos, no llamadas laterales dentro de la transacción. La transacción empresarial guarda el cambio, auditoría y outbox; luego Service Bus distribuye.

## Sobre de evento

```json
{
  "eventId": "uuid",
  "eventType": "QUOTE_ACCEPTED",
  "schemaVersion": 1,
  "occurredAt": "ISO-8601",
  "organizationId": "uuid",
  "aggregateType": "Quote",
  "aggregateId": "uuid",
  "actorId": "uuid|null",
  "correlationId": "uuid",
  "causationId": "uuid|null",
  "classification": "INTERNAL",
  "payload": {}
}
```

Payload mínimo, versionado y sin secretos. Los consumidores consultan la API/base con su identidad si requieren más información.

## Eventos iniciales

`PROJECT_UPDATED`, `TASK_ASSIGNED`, `TASK_COMPLETED`, `QUOTE_CREATED`, `QUOTE_SENT`, `QUOTE_ACCEPTED`, `WORK_ORDER_CREATED`, `PROJECT_ASSIGNED`, `DOCUMENT_UPLOADED`, `WEBSITE_DOWN`, `WEBSITE_RECOVERED`, `AUDIT_COMPLETED`, `SECURITY_EVENT`, `PAYMENT_REGISTERED`.

## Resolución de destinatarios

El Notification Service resuelve receptores al procesar:

- roles/capacidades vigentes;
- equipo/departamento;
- membresía de proyecto;
- owner/assignee;
- cliente y membresía portal;
- severidad y escalamiento;
- preferencias y horarios.

Nunca hardcodear emails. Eventos críticos pueden ignorar preferencias de canales opcionales, pero deben respetar canales legalmente permitidos y políticas de guardia.

## Canales

| Canal | Uso | Fuente de verdad |
| --- | --- | --- |
| In-app | centro de notificaciones | PostgreSQL |
| SignalR | aviso inmediato/invalida cache | efímero |
| Email | acciones y comunicaciones duraderas | delivery record + proveedor |
| Web Push | alertas PWA consentidas | delivery record |
| SMS/WhatsApp | fase posterior y casos aprobados | delivery record |

Una caída de SignalR no pierde información: el usuario vuelve a consultar notificaciones por API.

## Idempotencia y entrega

- `notification_dedup_key` única por evento/receptor/tipo.
- Estado separado por canal: `PENDING`, `SENT`, `DELIVERED`, `FAILED`, `BOUNCED`, `SUPPRESSED`.
- Retries exponenciales con límite y DLQ.
- Errores permanentes no se reintentan indefinidamente.
- Operadores pueden replay desde DLQ con audit event.
- Service Bus usa peek-lock y consumers registran inbox.

Microsoft documenta entrega at-least-once con peek-lock y recomienda consumidores idempotentes incluso con duplicate detection: <https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-message-loss-and-duplicates>.

## SignalR

El API negocia conexión y grupos. El frontend no puede agregarse a grupos arbitrarios. Mensajes contienen tipo, recurso e ID/version; el cliente invalida la consulta correspondiente.

## Sonido y PWA

Sonido sólo tras interacción/consentimiento y según preferencias. Categorías sugeridas: normal, urgente y crítica. No prometer reproducción cuando el navegador/sistema la impide.

## Observabilidad

Métricas: lag de outbox, edad de mensaje, profundidad/DLQ, éxito por canal, latencia, rebotes, conexiones SignalR y notificaciones no leídas. Alertas incluyen owner y runbook.

