# Arquitectura de Zyteron Control

Estado: propuesta para aprobación  
Versión: 0.1  
Fecha: 2026-09-30

## Resumen ejecutivo

Zyteron Control será una plataforma nueva, no una ampliación del panel administrativo existente. El sistema actual seguirá funcionando como legado mientras los dominios se migran de forma controlada. El objetivo es evitar que la nueva seguridad, la autorización y la trazabilidad hereden acoplamientos de Supabase, sesiones locales y rutas API mezcladas con la interfaz pública.

La arquitectura objetivo separa cuatro responsabilidades:

1. `control-web`: interfaz Next.js para personal y, más adelante, portal cliente.
2. `control-api`: API NestJS que concentra autorización, casos de uso y transacciones.
3. `control-worker`: consumidores asíncronos, generación documental y notificaciones.
4. `monitoring-functions`: ejecución programada y distribuida de comprobaciones web.

PostgreSQL es la fuente transaccional. Blob Storage conserva binarios privados. Key Vault conserva secretos. Service Bus distribuye eventos desde un outbox transaccional. SignalR entrega cambios en tiempo real, pero nunca es la fuente de verdad.

## Fase 0 — auditoría del repositorio actual

### Inventario verificable

| Área | Estado observado |
| --- | --- |
| Aplicación | Monolito Next.js 16.3.6, React 19.2.4 y TypeScript |
| Persistencia | PostgreSQL mediante Prisma 7 y acceso paralelo a Supabase |
| Tamaño | 681 archivos rastreados; 548 archivos TypeScript/TSX |
| API | 110 Route Handlers bajo `src/app/**/route.ts` |
| Modelo Prisma | 41 modelos y 11 enums |
| Pruebas | 23 archivos de pruebas TypeScript |
| Supabase | Referenciado por 77 archivos de aplicación/configuración |
| Autenticación interna | Password administrativo propio + cookie HMAC de 12 horas |
| Portal | NextAuth Credentials/Google, password hashes locales y JWT |
| Autorización | Roles `ADMIN`/`SUPERADMIN` codificados y validaciones dispersas |
| Dominios existentes | CRM parcial, cotizaciones, pagos Flow, portal, OT, proyectos, DTE, WhatsApp, PWA y sales-AI |

El grafo del repositorio identifica como zonas centrales `prisma`, `admin/repository.ts`, `quote-payment-workflow.ts`, `client-finance.ts`, `operations.ts`, `portal-auth.ts` y `work-orders.ts`. Son fuentes útiles para descubrir reglas existentes, pero no se reutilizarán como límites arquitectónicos.

### Código potencialmente reusable

- Reglas de negocio puras: cálculos tributarios, precios, transiciones y normalizadores, después de extraerlas de dependencias de infraestructura.
- Casos y pruebas que describen comportamiento real: pagos, operaciones, SEO, sesión y flujos sales-AI.
- Contratos visuales y componentes sin acceso a datos.
- Plantillas PDF como referencia funcional, no como servicio productivo definitivo.
- Datos maestros y catálogos, después de limpieza y trazabilidad de origen.

No se reutilizarán directamente sesiones, adaptadores Supabase, Route Handlers con lógica de dominio, claves, credenciales, roles codificados ni repositorios que mezclen varios almacenes.

## Riesgos actuales

| Severidad | Riesgo | Evidencia | Tratamiento |
| --- | --- | --- | --- |
| Crítica | Identidad interna local y compartida | `ADMIN_PASSWORD` y cookie HMAC sin identidad individual | Reemplazar por Entra ID workforce; no migrar el mecanismo |
| Crítica | Autorización insuficiente | Conjunto estático `ADMIN`/`SUPERADMIN`; controles distribuidos | Motor central RBAC + ABAC en API, deny-by-default |
| Alta | Dos capas de persistencia | Prisma y Supabase conviven en flujos centrales | Migración por dominio a PostgreSQL Azure; reconciliación e idempotencia |
| Alta | Credenciales de clientes en la aplicación | Password hashes y recuperación gestionados localmente | External ID en tenant externo; eliminar password local al migrar |
| Alta | Gran superficie de secretos | Variables para Supabase, Flow, WhatsApp, VAPID, SII, sesiones y seed | Inventario, rotación y Key Vault; Managed Identity donde sea posible |
| Alta | Frontend y backend acoplados | 110 Route Handlers en la misma aplicación | API NestJS separada; web consume contratos HTTP versionados |
| Alta | Falta de outbox general | Efectos externos dentro de flujos de pago/operación | Outbox transaccional + consumidores idempotentes |
| Alta | Trazabilidad parcial | No existe historial inalterable transversal | Audit ledger append-only y archivo inmutable |
| Media | Estados y permisos dispersos | Transiciones implementadas por módulo | Máquinas de estado explícitas y policy service |
| Media | Convención obsoleta de Next.js | Existe `middleware.ts`; Next 16 usa `proxy.ts` | Sólo afecta legado; la nueva web partirá con convenciones Next 16 |
| Media | Archivos duplicados no rastreados | Copias con sufijo ` 2.ts/tsx` en el worktree | No incorporar; resolver manualmente antes de migrar reglas |
| Media | Cobertura de pruebas baja para la superficie | 23 archivos para cientos de módulos/rutas | Pirámide de tests, pruebas de permisos y contratos obligatorias |

## Principios

- Autenticación delegada; Zyteron Control no recibe passwords del personal.
- Autorización siempre en API y por recurso, nunca sólo en navegación.
- Denegación por defecto y mínimo privilegio.
- Un único escritor por agregado y transacciones locales.
- Efectos externos asíncronos mediante outbox.
- Ningún secreto de negocio en PostgreSQL; sólo referencias a Key Vault.
- Ningún contenedor Blob público.
- Toda transición sensible produce auditoría y evento de dominio.
- Datos de cliente filtrados por membresía y scope en cada consulta.
- Entornos y secretos separados; producción no comparte recursos de datos con desarrollo.
- La migración es reversible hasta el corte de cada dominio.

## Diagrama lógico

```mermaid
flowchart TB
  U[Personal Zyteron] --> EI[Microsoft Entra ID workforce]
  C[Clientes] --> EE[Microsoft Entra External ID]
  U --> FD[Azure Front Door Premium + WAF]
  C --> FD
  EI --> FD
  EE --> FD

  FD -->|Private Link| WEB[control-web\nNext.js]
  FD -->|/api + Private Link| API[control-api\nNestJS]
  WEB -->|OIDC token + HTTPS| API

  subgraph Private Azure network
    API --> PG[(PostgreSQL Flexible Server)]
    API --> BLOB[Blob Storage privado]
    API --> KV[Key Vault]
    API --> OUTBOX[(outbox_events)]
    OUTBOX --> PUBLISHER[Outbox publisher]
    PUBLISHER --> SB[Azure Service Bus]
    SB --> WORKER[control-worker]
    SB --> FUN[Monitoring Functions]
    WORKER --> SIG[Azure SignalR]
    WORKER --> ACS[Communication Services Email]
    WORKER --> BLOB
    FUN --> PG
    FUN --> SB
  end

  API --> MON[Application Insights / Azure Monitor]
  WORKER --> MON
  FUN --> MON
  SIG --> U
  SIG --> C
```

## Módulos empresariales

| Contexto | Responsabilidad | Agregados principales |
| --- | --- | --- |
| Identity & Access | usuarios, sesiones, dispositivos, roles, políticas | User, Session, Device, RoleAssignment |
| Organization | personal, departamentos, equipos y cargos | Employee, Department, Team |
| CRM | prospectos, contactos, oportunidades y actividad | Lead, Client, Opportunity, Activity |
| Quoting | cotizaciones, versiones, aprobaciones, PDF y aceptación | Quote, QuoteVersion, Approval |
| Work Management | OT, handoff, proyectos, tareas y worklogs | WorkOrder, Project, Task, WorkLog |
| Client Operations | sitios, activos, documentos y portal | Website, Document, ClientMembership |
| Monitoring | monitores, checks, incidentes y ventanas | Monitor, Incident, MaintenanceWindow |
| Audits | plantillas, auditorías, hallazgos y remediación | Audit, Finding, Evidence |
| Finance | facturas, pagos, asignaciones y comisiones | Invoice, Payment, Commission |
| Vault | referencias, solicitudes y revelaciones temporales | VaultItem, AccessRequest |
| Notifications | preferencias, entregas y realtime | Notification, Delivery |
| Governance | auditoría, aprobaciones, eventos y reportes | AuditEvent, DomainEvent, Report |

Los módulos se implementarán dentro de un modular monolith NestJS. No se introducirán microservicios por módulo en la primera versión. Los límites de dominio y eventos permitirán extraer servicios sólo cuando exista una necesidad operativa medida.

## Arquitectura frontend

- Next.js 16 App Router, desplegado como contenedor independiente.
- OIDC Authorization Code + PKCE contra Entra; sesión segura BFF mediante cookie `HttpOnly`, `Secure`, `SameSite=Lax/Strict` según flujo.
- La web no accede a PostgreSQL, Storage, Key Vault ni Service Bus.
- Toda lectura/mutación empresarial pasa por `control-api`.
- Server Components para composición y lectura; Client Components sólo donde exista interacción.
- DTO mínimos y tipados, generados desde OpenAPI. Nunca serializar entidades de persistencia completas.
- `proxy.ts` se limita a redirección y control temprano; la autorización real vive en API.
- CSP estricta con nonces, headers de seguridad, sin source maps públicos y sin secretos `NEXT_PUBLIC_*`.
- Navegación y menú se derivan de capacidades devueltas por API, pero ocultar opciones no reemplaza autorización.
- React Query sólo para estado remoto interactivo; SignalR invalida consultas, no reemplaza la API.
- PWA opcional después del core; sonidos y push requieren consentimiento.

La recomendación de usar una única estrategia de acceso y DTO mínimos coincide con la guía de seguridad incluida en Next.js 16 (`node_modules/next/dist/docs/01-app/02-guides/data-security.md`).

## Arquitectura backend

- NestJS sobre Node.js LTS, OpenAPI versionado bajo `/v1`.
- Módulos por contexto, con capas `application`, `domain`, `infrastructure` e `interfaces` cuando aporten claridad.
- Guards de autenticación sólo validan identidad/tokens; un `PolicyService` evalúa RBAC + ABAC.
- Validación de entrada global, serialización explícita y problem details RFC 9457.
- Prisma sólo dentro de adaptadores de repositorio del backend/worker.
- Cada comando sensible recibe `actor`, `correlationId`, `idempotencyKey` y contexto de autorización.
- Transacción: cambio de agregado + audit event + outbox event.
- Worker con `peek-lock`, idempotencia, reintentos limitados y dead-letter queue.
- Endpoints `/health/live`, `/health/ready` y `/health/startup`; readiness verifica dependencias necesarias sin exponer detalles.
- Límites de tasa por identidad, IP, acción y severidad en WAF y API.

## Flujo de datos

### Comando sincrónico

```mermaid
sequenceDiagram
  actor User
  participant Web
  participant API
  participant Policy
  participant DB
  User->>Web: acción
  Web->>API: token + comando + idempotency key
  API->>Policy: actor, acción, recurso, contexto
  Policy-->>API: allow/deny + razón
  API->>DB: transacción negocio + auditoría + outbox
  DB-->>API: commit
  API-->>Web: DTO mínimo
```

### Efecto asíncrono

```mermaid
sequenceDiagram
  participant Publisher
  participant DB
  participant Bus as Service Bus
  participant Worker
  Publisher->>DB: bloquea eventos pendientes
  Publisher->>Bus: mensaje con eventId
  Bus-->>Publisher: aceptado
  Publisher->>DB: marca publicado
  Bus->>Worker: peek-lock
  Worker->>DB: verifica inbox/idempotencia
  Worker->>Worker: ejecuta efecto
  Worker->>DB: registra resultado
  Worker-->>Bus: complete
```

## Estructura propuesta

```text
apps/
  control-web/              # Next.js 16
  control-api/              # NestJS HTTP API
  control-worker/           # NestJS standalone / Service Bus consumers
  monitoring-functions/     # timers y fan-out de checks
packages/
  contracts/                # OpenAPI generado, eventos y esquemas públicos
  database/                 # Prisma schema, migrations y seed mínimo
  authorization/            # tipos de políticas compartidos, sin acceso a datos
  observability/            # logging, tracing y correlation IDs
  testing/                  # fixtures y utilidades sin datos ficticios productivos
infra/
  bicep/
    main.bicep
    environments/{dev,staging,prod}.bicepparam
    modules/{network,identity,compute,data,messaging,edge,monitoring}.bicep
docs/
  ...
legacy/
  README.md                 # frontera documentada; movimiento físico posterior
```

En la primera iteración no se moverá el monolito actual a `legacy/`: hacerlo mezclaría un cambio estructural grande con el diseño inicial. La frontera será lógica hasta que CI pueda construir ambas aplicaciones.

## Estrategia de migración

1. Congelar contratos críticos del legado con pruebas de caracterización.
2. Crear infraestructura `dev` y esqueleto de API/web sin datos productivos.
3. Implementar identidad, autorización y auditoría antes de dominios.
4. Migrar Organization y Client como datos maestros.
5. Migrar CRM y cotizaciones con lectura paralela y reconciliación.
6. Cambiar el escritor de cotizaciones sólo después de validar conteos, hashes y estados.
7. Continuar con OT, proyectos, finanzas, monitoreo y auditorías.
8. Activar portal cliente cuando el aislamiento y External ID pasen pruebas.
9. Retirar cada ruta heredada sólo después de rollback probado y ventana de observación.

No habrá dual-write sin un ledger de reconciliación. Durante una migración, un solo sistema será autoritativo por agregado.

## Fases y entregables

| Fase | Resultado verificable |
| --- | --- |
| 0 Auditoría | inventario, riesgos, mapa de dependencias y reglas candidatas |
| 1 Arquitectura | este paquete aprobado y ADR de decisiones |
| 2 Database | schema, migraciones, constraints, ERD validado y pruebas de aislamiento |
| 3 Identidad | Entra workforce, sesiones, MFA/CA, OTP adicional y revocación |
| 4 Seguridad | red privada, Key Vault, Managed Identity, WAF y policy engine |
| 5 Core | usuarios, estructura organizacional y clientes |
| 6 Comercial | CRM, cotizaciones, PDF, envío y aceptación |
| 7 OT | conversión idempotente, handoff y asignación |
| 8 Proyectos | tareas, worklogs, deployments y avance |
| 9 Monitoreo | checks, incidentes, recuperación y alertas |
| 10 Auditorías | plantillas, evidencia, hallazgos, remediación e informes |
| 11 Realtime | SignalR, centro de notificaciones y preferencias |
| 12 Vault | referencias Key Vault, aprobaciones y acceso temporal |
| 13 Reportes | PDF/XLSX y métricas auditables |
| 14 Hardening | pruebas de permisos, seguridad y recuperación |
| 15 Producción | CI/CD, observabilidad, runbooks, backup y go-live |

## Decisiones que requieren aprobación

1. Container Apps en lugar de App Service para web/API/worker, por aislamiento uniforme y jobs/consumidores.
2. Modular monolith en lugar de microservicios iniciales.
3. Prisma se conserva como herramienta de esquema/migración, pero sólo detrás de NestJS.
4. API REST/OpenAPI; eventos para integración interna. GraphQL no es necesario inicialmente.
5. Tenant Entra externo separado para clientes.
6. OTP de aplicación como control adicional adaptable, nunca sustituto de MFA resistente a phishing.
7. Migración incremental por dominio y no reescritura de un solo corte.

## Criterio para iniciar código masivo

La Fase 2 comienza sólo cuando se hayan revisado los diagramas, el modelo de autorización, los límites de módulos, el ERD, los objetivos de continuidad, los costos aproximados por ambiente y las decisiones anteriores. Hasta entonces sólo se permiten pruebas de concepto desechables y scaffolding mínimo sin lógica empresarial.

