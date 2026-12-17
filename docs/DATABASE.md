# Base de datos y ERD

Estado: diseño lógico inicial  
Motor: Azure Database for PostgreSQL Flexible Server

## Convenciones

- Identificadores UUID generados por aplicación o PostgreSQL.
- Fechas `timestamptz` en UTC; presentación en zona del usuario.
- Dinero como `numeric(18,2)` más `currency char(3)`; nunca `float`.
- RUT y emails normalizados, con el valor de presentación separado cuando sea necesario.
- `created_at`, `created_by`, `updated_at`, `updated_by` en entidades mutables.
- `version bigint` para optimistic concurrency en agregados críticos.
- Soft delete sólo donde el negocio lo requiera; registros financieros y de auditoría no se borran lógicamente para ocultarlos.
- Constraints y claves foráneas expresan invariantes; no depender sólo del ORM.
- Índices parciales para colas/outbox, estados activos y unicidad condicionada.

## Dominios y tablas

### Organización e identidad

`organizations`, `users`, `employee_profiles`, `departments`, `teams`, `team_members`, `roles`, `permissions`, `role_permissions`, `user_roles`, `permission_overrides`, `sessions`, `devices`, `security_events`.

`users` representa una identidad de aplicación y guarda `entra_tenant_id`, `entra_object_id`, `identity_type`, estado y perfil mínimo. No contiene password. La combinación `(entra_tenant_id, entra_object_id)` es única.

### Clientes y CRM

`clients`, `client_contacts`, `client_memberships`, `leads`, `opportunities`, `crm_activities`.

Un cliente puede tener múltiples contactos y múltiples identidades externas. `client_memberships` define a qué clientes puede acceder cada usuario del portal.

### Cotizaciones

`quotes`, `quote_versions`, `quote_items`, `quote_approvals`, `quote_deliveries`, `quote_acceptances`.

`quotes` contiene identidad y estado actual. El contenido comercial vive en versiones inmutables. Una entrega referencia exactamente una versión y un documento generado.

### Operaciones y desarrollo

`work_orders`, `work_order_events`, `projects`, `project_members`, `tasks`, `task_comments`, `task_dependencies`, `work_logs`, `deployments`.

Una cotización aceptada puede originar una sola OT mediante clave única. Una OT puede originar un solo proyecto principal inicialmente; extensiones futuras pueden permitir varios proyectos explícitos.

### Monitoreo y auditorías

`websites`, `website_monitors`, `monitor_checks`, `incidents`, `incident_events`, `maintenance_windows`, `audit_templates`, `audit_template_items`, `audits`, `audit_findings`, `audit_evidence`, `remediation_actions`.

Los checks de alta frecuencia se particionan por mes cuando el volumen lo justifique. Los incidentes son agregados duraderos y no se deducen nuevamente de cada check.

### Documentos, Vault y finanzas

`documents`, `document_versions`, `vault_items`, `access_requests`, `secret_access_events`, `invoices`, `payments`, `payment_allocations`, `commissions`.

`vault_items` sólo guarda `key_vault_reference`, clasificación y metadata autorizada. `document_versions` sólo guarda metadata Blob, hash y estado de análisis.

### Soporte, comunicación y gobierno

`tickets`, `ticket_messages`, `notifications`, `notification_deliveries`, `notification_preferences`, `approvals`, `activities`, `audit_events`, `domain_events`, `outbox_events`, `inbox_messages`, `idempotency_keys`.

## ERD de alto nivel

```mermaid
erDiagram
  ORGANIZATION ||--o{ USER : contains
  ORGANIZATION ||--o{ DEPARTMENT : has
  DEPARTMENT ||--o{ TEAM : has
  USER ||--o| EMPLOYEE_PROFILE : owns
  USER ||--o{ USER_ROLE : receives
  ROLE ||--o{ USER_ROLE : assigned
  ROLE ||--o{ ROLE_PERMISSION : grants
  PERMISSION ||--o{ ROLE_PERMISSION : included
  USER ||--o{ SESSION : opens
  USER ||--o{ DEVICE : registers

  CLIENT ||--o{ CLIENT_CONTACT : has
  CLIENT ||--o{ CLIENT_MEMBERSHIP : authorizes
  USER ||--o{ CLIENT_MEMBERSHIP : belongs
  CLIENT ||--o{ OPPORTUNITY : owns
  LEAD ||--o| OPPORTUNITY : converts

  OPPORTUNITY ||--o{ QUOTE : receives
  QUOTE ||--o{ QUOTE_VERSION : versions
  QUOTE_VERSION ||--o{ QUOTE_ITEM : contains
  QUOTE_VERSION ||--o{ QUOTE_APPROVAL : requires
  QUOTE_VERSION ||--o{ QUOTE_DELIVERY : delivered
  QUOTE ||--o| WORK_ORDER : converts

  WORK_ORDER ||--o| PROJECT : starts
  PROJECT ||--o{ PROJECT_MEMBER : staffed
  USER ||--o{ PROJECT_MEMBER : assigned
  PROJECT ||--o{ TASK : contains
  TASK ||--o{ WORK_LOG : records

  CLIENT ||--o{ WEBSITE : owns
  PROJECT ||--o{ WEBSITE : delivers
  WEBSITE ||--o{ WEBSITE_MONITOR : monitored
  WEBSITE_MONITOR ||--o{ MONITOR_CHECK : checks
  WEBSITE_MONITOR ||--o{ INCIDENT : raises
  INCIDENT ||--o{ INCIDENT_EVENT : tracks

  PROJECT ||--o{ AUDIT : reviewed
  AUDIT_TEMPLATE ||--o{ AUDIT : instantiates
  AUDIT ||--o{ AUDIT_FINDING : finds
  AUDIT_FINDING ||--o{ AUDIT_EVIDENCE : proves
  AUDIT_FINDING ||--o{ TASK : remediates

  CLIENT ||--o{ DOCUMENT : owns
  DOCUMENT ||--o{ DOCUMENT_VERSION : versions
  CLIENT ||--o{ INVOICE : billed
  INVOICE ||--o{ PAYMENT_ALLOCATION : allocated
  PAYMENT ||--o{ PAYMENT_ALLOCATION : applies

  USER ||--o{ NOTIFICATION : receives
  NOTIFICATION ||--o{ NOTIFICATION_DELIVERY : sends
  DOMAIN_EVENT ||--|| OUTBOX_EVENT : publishes
```

## Estados e invariantes

### Cotización

`DRAFT → PENDING_APPROVAL → APPROVED → SENT → ACCEPTED → CONVERTED`

Ramas terminales: `REJECTED`, `EXPIRED`, `CANCELLED`. Una transición excepcional requiere permiso `quote.override_workflow`, razón y audit event.

### Orden de trabajo

`DRAFT → PENDING_APPROVAL → APPROVED → READY_FOR_ASSIGNMENT → ASSIGNED → IN_PROGRESS → COMPLETED → CLOSED`

No se crea desde una cotización no aceptada salvo override autorizado. `source_quote_id` es único.

### Proyecto

`PLANNED → ACTIVE → BLOCKED → QA → READY_FOR_PRODUCTION → PRODUCTION → MAINTENANCE → CLOSED`

No se permite `PRODUCTION` sin evidencia de QA y aprobación exigida por política.

### Incidente

`OPEN → ACKNOWLEDGED → INVESTIGATING → MITIGATED → RESOLVED → CLOSED`, con reapertura explícita.

## Aislamiento de clientes

1. Todas las entidades visibles por clientes contienen una ruta verificable a `client_id`.
2. Los repositorios reciben un `AccessContext`; no aceptan un `client_id` libre sin comprobar membresía.
3. Se evalúa usar PostgreSQL Row-Level Security como defensa adicional para proyecciones del portal, nunca como único control.
4. Jobs y reportes conservan `client_id` en el mensaje y vuelven a autorizar el acceso al procesar.
5. Tests negativos prueban acceso cruzado entre dos clientes en cada endpoint.

## Outbox, inbox e idempotencia

`outbox_events` se inserta en la misma transacción del cambio de negocio. Campos mínimos:

- `event_id`, `aggregate_type`, `aggregate_id`, `event_type`, `schema_version`;
- `occurred_at`, `actor_id`, `correlation_id`, `causation_id`;
- payload JSON validado, `published_at`, `attempt_count`, `next_attempt_at`.

Cada consumidor registra `event_id` en `inbox_messages` bajo constraint única antes de confirmar el mensaje. Los endpoints de creación sensibles guardan `idempotency_key`, identidad y hash de request.

## Auditoría

`audit_events` es append-only. No expone passwords, OTP, tokens, secretos ni payloads completos sensibles. Registra actor, acción, recurso, resultado, razón, IP normalizada, dispositivo, correlation ID y cambios permitidos. Una exportación periódica firmada se archiva en Blob con política de inmutabilidad.

## Migraciones

- Prisma Migrate genera SQL versionado; el SQL se revisa antes de desplegar.
- Producción ejecuta migraciones con una identidad de despliegue separada de la identidad de runtime.
- Cambios compatibles siguen expand/migrate/contract.
- Índices grandes se crean de forma no bloqueante cuando corresponda.
- No usar `prisma db push` fuera de entornos efímeros.
- Seeds productivos sólo incluyen permisos, estados y catálogos controlados; nunca personas, clientes ni credenciales ficticias.
- Cada migración irreversible exige backup/PITR verificado y procedimiento de avance, no una promesa de rollback imposible.

## Índices mínimos

- FKs de alta cardinalidad y `(client_id, status)`.
- `sessions(user_id, revoked_at, expires_at)`.
- `tasks(project_id, status, assignee_id)`.
- `monitor_checks(monitor_id, checked_at desc)` y partición temporal.
- `outbox_events(published_at, next_attempt_at)` parcial donde `published_at is null`.
- `notifications(user_id, read_at, created_at desc)`.
- Unicidad de números empresariales por organización y período cuando aplique.

