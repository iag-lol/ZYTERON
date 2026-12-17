# Arquitectura Azure

Estado: propuesta para aprobación  
Fecha: 2026-09-30

## Topología objetivo

| Capa | Recurso | Configuración esencial |
| --- | --- | --- |
| Edge | Azure Front Door Premium | dominios, TLS, WAF managed rules, rate limits, bot protection, logs |
| Compute | Azure Container Apps | ambiente con workload profiles, acceso público deshabilitado, Private Link |
| Web | Container App `control-web` | ingress privado desde Front Door, Managed Identity |
| API | Container App `control-api` | ingress privado, mínimo dos réplicas en producción |
| Worker | Container App `control-worker` | sin ingress, escalado por Service Bus |
| Scheduling | Azure Functions Premium o Container Apps Jobs | timers de monitoreo y tareas programadas con integración VNet |
| Registry | Azure Container Registry | acceso privado, imágenes firmadas/escaneadas |
| Database | PostgreSQL Flexible Server | acceso privado, TLS, HA por zona en producción, PITR |
| Files | Storage Account GPv2 / Blob | acceso anónimo deshabilitado, private endpoint, versioning y lifecycle |
| Secrets | Azure Key Vault | RBAC, private endpoint, soft delete y purge protection |
| Messaging | Azure Service Bus Premium | topics/queues, DLQ, duplicate detection, private endpoint |
| Realtime | Azure SignalR Service | Managed Identity, private endpoint donde aplique |
| Email | Azure Communication Services Email | dominio verificado y eventos de entrega |
| Observability | Azure Monitor, Log Analytics, Application Insights | OpenTelemetry, alertas y retención definida |
| Security | Defender for Cloud y Defender for Storage | recomendaciones, alertas y análisis de uploads |
| DNS | Azure DNS + Private DNS Zones | resolución pública y privada separadas |

Azure Front Door Premium permite Private Link hacia orígenes compatibles y debe bloquearse el acceso directo al origen. Container Apps admite private endpoints con acceso público deshabilitado. PostgreSQL Flexible Server debe quedar en red privada sin endpoint público.

## Segmentación de red

```text
vnet-control-<env> 10.<env>.0.0/16
  snet-container-apps       /23  delegada al environment
  snet-postgresql           /27  delegada exclusivamente a PostgreSQL
  snet-private-endpoints    /24  Key Vault, Storage, Service Bus, SignalR, ACR
  snet-functions            /24  si el plan elegido necesita integración dedicada
```

- NSG por subnet con salida mínima necesaria.
- Private DNS zones vinculadas sólo a VNets autorizadas.
- PostgreSQL no comparte subnet con otros recursos.
- Producción usa VNet y zonas DNS propias.
- Front Door es el único camino público hacia web/API.
- Egress fijo mediante NAT Gateway cuando un tercero requiera allowlist.
- El acceso operacional se realiza con Entra, PIM y herramientas administradas; no se abre SSH/RDP público.

## Ambientes y suscripciones

Recomendación:

- suscripción `zyteron-nonprod`: `dev` y `staging` en resource groups separados;
- suscripción `zyteron-prod`: producción;
- suscripción de conectividad/seguridad cuando el tamaño operativo lo justifique.

Cada ambiente posee identidades, Key Vault, Storage, Service Bus, base de datos y observabilidad propios. No se copian datos productivos a `dev`; cualquier muestra debe anonimizarse mediante proceso auditado.

## Identidades administradas

Usar identidades administradas distintas por carga:

| Identidad | Acceso mínimo |
| --- | --- |
| `mi-control-api-<env>` | secretos específicos, Blob Data Contributor acotado, Service Bus Sender, SignalR App Server |
| `mi-control-worker-<env>` | Service Bus Receiver, Blob acotado, ACS/Key Vault necesarios |
| `mi-monitoring-<env>` | Service Bus Sender y escritura de resultados mediante API o DB controlada |
| `mi-deployer-<env>` | despliegue CI/CD mediante federated credentials, sin secreto estático |

No compartir una identidad entre web, API y worker. Roles de datos se asignan al scope más estrecho posible.

## Diseño de Service Bus

| Entidad | Propósito |
| --- | --- |
| Topic `domain-events` | eventos empresariales publicados desde outbox |
| Subscription `notifications` | crear y enrutar notificaciones |
| Subscription `audit-archive` | archivo de auditoría fuera de la transacción primaria |
| Subscription `realtime` | publicar a SignalR |
| Subscription `reporting` | proyecciones y métricas |
| Queue `document-rendering` | PDF y documentos |
| Queue `email-delivery` | envío y seguimiento de email |
| Queue `monitor-checks` | comprobaciones de sitios |

Usar `MessageId = eventId`, peek-lock, DLQ, consumidores idempotentes e inbox table. Duplicate detection ayuda al envío, pero no reemplaza idempotencia del consumidor.

## SignalR

- Modo Default con API/worker como app servers, salvo que una prueba justifique serverless.
- El backend negocia la conexión después de autorizar al usuario.
- Grupos opacos: `user:<id>`, `client:<id>`, `project:<id>`, `role:<id>`; el cliente nunca decide su pertenencia.
- Eventos contienen identificadores y versión, no registros sensibles completos.
- La recepción de un evento invalida/refresca datos por API.
- Managed Identity y RBAC sustituyen connection strings cuando el SDK lo permite.

## Storage y archivos

Contenedores iniciales:

- `quarantine`: uploads pendientes de validación/análisis;
- `documents`: documentos empresariales limpios;
- `generated`: PDFs e informes generados;
- `audit-archive`: exportaciones inmutables de auditoría;
- `evidence`: evidencia de auditorías, con retención;
- `backups-export`: sólo si existe una necesidad aprobada.

Todos son privados y la cuenta tiene `allowBlobPublicAccess=false`. El backend emite acceso temporal mínimo o transmite el archivo. Cada blob se relaciona con `document_versions` mediante URI lógica, ETag, hash SHA-256, tamaño y clasificación.

## Bicep

```text
infra/bicep/
  main.bicep
  environments/
    dev.bicepparam
    staging.bicepparam
    prod.bicepparam
  modules/
    resource-groups.bicep
    network.bicep
    private-dns.bicep
    managed-identities.bicep
    container-apps.bicep
    postgres.bicep
    storage.bicep
    key-vault.bicep
    service-bus.bicep
    signalr.bicep
    communication-services.bicep
    front-door-waf.bicep
    monitoring.bicep
    role-assignments.bicep
```

Reglas:

- parámetros no secretos en `.bicepparam`; secretos nunca en Git;
- nombres y tags deterministas (`system`, `environment`, `owner`, `costCenter`, `dataClassification`);
- `what-if` obligatorio en pull request;
- lint de Bicep y validación de Azure Policy;
- módulos pequeños con outputs mínimos;
- locks/protection en recursos productivos críticos;
- cambios destructivos requieren aprobación manual y plan de recuperación.

## Recursos por etapa

### Base mínima `dev`

Front Door puede postergarse durante desarrollo local, pero el ambiente compartido debe incluir VNet, Container Apps, PostgreSQL, Storage, Key Vault, Service Bus, Log Analytics y App Insights. SignalR y ACS se habilitan cuando se construyan sus fases.

### Producción

Front Door Premium/WAF, Container Apps con redundancia, PostgreSQL HA, Service Bus Premium, private endpoints, Defender, alertas 24/7, budgets y diagnóstico centralizado son obligatorios antes del go-live.

## Fuentes oficiales verificadas

- Azure Front Door y seguridad del origen: <https://learn.microsoft.com/en-us/azure/frontdoor/origin-security>
- Private endpoints en Container Apps: <https://learn.microsoft.com/en-us/azure/container-apps/how-to-use-private-endpoint>
- PostgreSQL con acceso privado: <https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-networking-private>
- Alta disponibilidad PostgreSQL: <https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-high-availability>
- Blob sin acceso anónimo: <https://learn.microsoft.com/en-us/azure/storage/blobs/anonymous-read-access-configure>
- Managed Identity en Container Apps: <https://learn.microsoft.com/en-us/azure/container-apps/managed-identity>
- Bicep `what-if`: <https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/deploy-what-if>

