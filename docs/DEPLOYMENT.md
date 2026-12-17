# Despliegue y CI/CD

## Estrategia

Un mismo commit produce imágenes inmutables para `control-web`, `control-api` y `control-worker`. Se promueve el mismo digest entre ambientes; no se reconstruye para producción.

## Pipeline de pull request

1. formato, lint y typecheck;
2. unit tests y pruebas de máquinas de estado;
3. contract tests API/eventos;
4. pruebas de autorización allow/deny;
5. migración sobre PostgreSQL efímero;
6. SAST, dependency review, licencias y secret scanning;
7. Bicep lint y `what-if` sin aplicar;
8. build de imágenes, SBOM y scan de vulnerabilidades;
9. preview no productivo sin datos reales cuando aporte valor.

## Pipeline de promoción

```mermaid
flowchart LR
  PR[Pull request] --> BUILD[Build + tests + SBOM]
  BUILD --> DEV[Deploy dev]
  DEV --> INT[Integration/security tests]
  INT --> STG[Promote digest to staging]
  STG --> E2E[E2E + DAST + recovery checks]
  E2E --> APPROVE[Approval production]
  APPROVE --> MIGRATE[Expand migration]
  MIGRATE --> CANARY[Canary/blue-green]
  CANARY --> PROD[Promote traffic]
  PROD --> OBSERVE[Observe + verify]
```

GitHub Actions debe autenticarse a Azure mediante OpenID Connect/federated credentials. No usar client secrets versionados.

## Migraciones de base de datos

- Expand antes de desplegar código que lo use.
- Backfill con job idempotente y observable.
- Cambiar lectura/escritura después de verificar.
- Contract en release posterior.
- La identidad de aplicación no posee permiso DDL.
- Lock timeout y statement timeout específicos para migraciones.
- Plan de roll-forward preferido; restauración sólo cuando el daño lo justifica.

## Configuración

- Parámetros públicos/no secretos por ambiente en Bicep/App Configuration cuando se adopte.
- Secretos mediante Key Vault references o acceso de runtime por Managed Identity.
- Feature flags con owner, expiración y default seguro.
- Nunca modificar configuración productiva manualmente sin ticket/auditoría; reconciliar cualquier emergencia en IaC.

## Release

Cada release registra commit, digests, migraciones, cambios IaC, aprobador, ventana, métricas y rollback/roll-forward. Front Door facilita cambio de tráfico; health probes impiden promover instancias no listas.

## Rollback

- Aplicación: volver al digest anterior compatible.
- Configuración: versión previa aprobada.
- Base de datos: sólo si la migración es compatible; de lo contrario roll-forward.
- Eventos: consumidores deben tolerar al menos versión actual y anterior durante la ventana.

## Puertas de producción

- cero vulnerabilidades críticas conocidas y altas sin excepción aprobada;
- migrations ensayadas con volumen representativo;
- dashboards/alertas/runbooks activos;
- backup y recuperación verificados;
- smoke tests de identidad, permisos, Blob, Service Bus y SignalR;
- WAF en modo preventivo después de tuning;
- aprobación de negocio y técnica.

