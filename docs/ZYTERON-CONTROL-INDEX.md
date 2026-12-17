# Zyteron Control — paquete de arquitectura

Estado: propuesta inicial para aprobación  
Fecha base: 2026-09-30  
Alcance: Fase 0 (auditoría) y Fase 1 (arquitectura)

Este paquete es el punto de partida de Zyteron Control. Todavía no autoriza un despliegue productivo ni reemplaza el sistema actual. Su objetivo es fijar límites, riesgos, decisiones y criterios verificables antes de escribir módulos empresariales.

## Documentos

| Documento | Decisiones cubiertas |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Auditoría, arquitectura lógica, módulos, frontend, backend, estructura y fases |
| [AZURE.md](./AZURE.md) | Recursos Azure, red privada, entornos e infraestructura Bicep |
| [DATABASE.md](./DATABASE.md) | PostgreSQL, dominios, ERD, aislamiento, migraciones e invariantes |
| [RBAC-ABAC.md](./RBAC-ABAC.md) | Roles, permisos, scopes, evaluación y overrides |
| [AUTHENTICATION.md](./AUTHENTICATION.md) | Entra ID, External ID, MFA, OTP adicional, sesiones y dispositivos |
| [SECURITY.md](./SECURITY.md) | Riesgos actuales, modelo de amenazas, controles y hardening |
| [KEY-VAULT.md](./KEY-VAULT.md) | Secretos empresariales, referencias, acceso temporal y rotación |
| [QUOTE-WORKFLOW.md](./QUOTE-WORKFLOW.md) | CRM, cotización, versiones, aprobaciones, PDF y envío |
| [WORK-ORDER.md](./WORK-ORDER.md) | Conversión de cotización, OT y handoff a Desarrollo |
| [PROJECTS.md](./PROJECTS.md) | Proyectos, asignaciones, tareas, worklogs y visibilidad cliente |
| [MONITORING.md](./MONITORING.md) | Monitores, checks, incidentes, recuperación, SSL y mantenimiento |
| [AUDITS.md](./AUDITS.md) | Plantillas, ejecuciones, evidencia, hallazgos, remediación e informes |
| [NOTIFICATIONS.md](./NOTIFICATIONS.md) | Outbox, Service Bus, SignalR, email, destinatarios e idempotencia |
| [CLIENT-PORTAL.md](./CLIENT-PORTAL.md) | Entra External ID, contrato de datos y aislamiento por cliente |
| [BACKUP-RECOVERY.md](./BACKUP-RECOVERY.md) | Backups, PITR, restauraciones, RPO/RTO y pruebas |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | CI/CD, ambientes, artefactos, migraciones y promoción |
| [INCIDENT-RESPONSE.md](./INCIDENT-RESPONSE.md) | Clasificación, respuesta, evidencia, comunicación y postmortem |

## Cobertura de la solicitud inicial

Los treinta elementos solicitados en el documento maestro quedan distribuidos así:

- Repositorio, riesgos, arquitectura, diagrama, módulos, frontend, backend, carpetas y fases: `ARCHITECTURE.md`.
- Recursos Azure, SignalR, Service Bus, Key Vault, Blob, Entra e infraestructura Bicep: `AZURE.md` y documentos especializados.
- PostgreSQL, estructura y ERD: `DATABASE.md`.
- Roles y permisos: `RBAC-ABAC.md`.
- CRM y los flujos Cotización → PDF → Cliente, Cotización → OT, OT → Proyecto y asignación: documentos de workflows.
- Monitoreo, incidentes y auditorías: documentos operacionales dedicados.
- Portal cliente: `CLIENT-PORTAL.md`.
- Riesgos y decisiones técnicas: `ARCHITECTURE.md` y `SECURITY.md`.

## Puerta de aprobación

Antes de iniciar la Fase 2 se deben aprobar explícitamente:

1. la separación entre legado y Zyteron Control;
2. Azure Container Apps como runtime objetivo;
3. NestJS como API y worker;
4. PostgreSQL Flexible Server y Prisma Migrate;
5. Entra workforce para personal y External ID en tenant separado para clientes;
6. RBAC + ABAC almacenado en base de datos, con deny-by-default;
7. patrón transactional outbox + Azure Service Bus;
8. Blob privado y Key Vault sin secretos persistidos en PostgreSQL;
9. objetivos iniciales de continuidad indicados en `BACKUP-RECOVERY.md`;
10. estrategia de migración por dominio, sin big bang.

