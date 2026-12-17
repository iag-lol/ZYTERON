# Backup, continuidad y recuperación

## Objetivos iniciales propuestos

Estos valores requieren aprobación del negocio y validación de costos.

| Componente | RPO objetivo | RTO objetivo | Estrategia |
| --- | ---: | ---: | --- |
| PostgreSQL producción | ≤ 5 min | ≤ 60 min | backups/PITR + HA zonal + réplica/región según BIA |
| Blob documentos | ≤ 15 min | ≤ 4 h | versioning, soft delete, redundancia y copia controlada |
| Key Vault | configuración | ≤ 4 h | soft delete/purge protection + IaC/RBAC reproducible |
| Service Bus | N/A transaccional | ≤ 2 h | outbox permite republicar; IaC recrea entidades |
| Aplicaciones | 0 | ≤ 30 min | imágenes inmutables y redeploy automatizado |
| Configuración/IaC | 0 | ≤ 30 min | Git protegido y artefactos versionados |

HA no sustituye backup; réplica no sustituye recuperación ante borrado lógico.

## PostgreSQL

- Backups automáticos y retención aprobada.
- Point-in-time restore habilitado y ensayado.
- HA zone-redundant en producción si la región/SKU lo soportan.
- Backups lógicos cifrados sólo cuando exista caso de uso adicional.
- Restaurar siempre a servidor nuevo; validar antes de conmutar.
- Catálogo de extensiones, usuarios y grants reproducible.

Azure PostgreSQL Flexible Server usa primario/standby síncronos en HA y admite recuperación PITR: <https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-high-availability>.

## Blob

- Versioning y soft delete.
- Lifecycle por clasificación; no borrar evidencia antes de retención.
- Inmutabilidad para archivo de auditoría cuando se apruebe el período.
- Hashes en PostgreSQL para verificar integridad tras restauración.
- Prueba de restauración de una versión, un contenedor lógico y un conjunto de documentos relacionados.

## Qué no es backup

- la base de staging;
- una réplica accesible por la misma identidad comprometida;
- archivos descargados en equipos personales;
- una exportación sin prueba de restauración;
- la historia de Git para secretos.

## Prueba de recuperación

Trimestral en producción o con frecuencia definida por BIA:

1. declarar escenario y punto objetivo;
2. restaurar PostgreSQL y blobs en entorno aislado;
3. desplegar versión compatible;
4. ejecutar checks de integridad, autorización y documentos;
5. medir RPO/RTO real;
6. destruir el entorno de prueba de forma controlada;
7. registrar hallazgos, owner y fecha de corrección.

## Runbook de restauración

El incidente designa Incident Commander. Se congela escritura si es necesario, se preserva evidencia, se selecciona punto de restauración, se valida en privado, se cambia tráfico, se reanudan outbox/jobs con idempotencia y se reconcilian eventos ocurridos durante la ventana.

