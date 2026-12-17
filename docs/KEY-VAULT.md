# Key Vault y Zyteron Vault

## Separación conceptual

- Azure Key Vault guarda el valor secreto real, claves y certificados.
- `vault_items` en PostgreSQL guarda metadata empresarial y `key_vault_reference`.
- Zyteron Vault es la experiencia de solicitud, aprobación, acceso temporal y auditoría; no es otro almacén criptográfico.

## Configuración Azure

- Un vault por ambiente; producción nunca comparte vault con non-production.
- Azure RBAC, public network access deshabilitado y private endpoint.
- Soft delete y purge protection con retención de 90 días.
- Diagnostic settings hacia Log Analytics.
- Acceso de workloads mediante Managed Identity.
- Acceso humano just-in-time mediante PIM; sin permisos permanentes de lectura masiva.
- Rotación automatizada cuando el proveedor y formato lo permitan.

Microsoft recomienda Managed Identity, soft delete, purge protection y rotación para reducir secretos codificados y pérdida destructiva: <https://learn.microsoft.com/azure/key-vault/general/secure-key-vault>.

## Modelo de datos

`vault_items`:

- `id`, `organization_id`, `client_id`, `project_id`;
- `name`, `kind`, `classification`, `owner_user_id`;
- `key_vault_reference` con nombre lógico/version opcional, nunca valor;
- `access_policy_id`, `rotation_policy_id`;
- `created_at`, `last_rotated_at`, `expires_at`, `status`.

`access_requests`:

- solicitante, propósito, duración, recurso y ticket/tarea;
- política, aprobadores, decisiones y expiración;
- estado `PENDING`, `APPROVED`, `REJECTED`, `EXPIRED`, `REVOKED`, `CONSUMED`.

## Flujo de revelación

1. Autorizar `vault.request_secret` por cliente/proyecto.
2. Crear solicitud con propósito y duración.
3. Resolver aprobaciones según clasificación.
4. Exigir step-up reciente.
5. Emitir autorización de una sola sesión y corta duración.
6. Backend lee Key Vault usando su Managed Identity.
7. Revelar sólo en respuesta no cacheable; nunca reenviar por SignalR/email.
8. Registrar acceso sin valor secreto.
9. Revocar al vencer, consumir o cambiar contexto.

Cuando sea viable, preferir credenciales federadas o acceso directo del servicio en vez de mostrar un secreto a una persona.

## Reglas de no exposición

- Sin secretos en logs, traces, auditoría, eventos, notificaciones, URLs o analytics.
- Headers `Cache-Control: no-store` y CSP estricta en vistas de revelación.
- No permitir copiar/exportar masivamente.
- No almacenar el secreto temporal en estado global del frontend.
- No capturar screenshots desde la aplicación ni afirmar que puede impedir capturas del sistema operativo.

## Rotación y compromiso

Cada tipo define owner, periodicidad, mecanismo dual y prueba. Ante compromiso: revocar, rotar, identificar accesos, invalidar sesiones dependientes, verificar servicios y abrir incidente de seguridad.

