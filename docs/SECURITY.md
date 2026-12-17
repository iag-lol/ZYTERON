# Seguridad

## Objetivos

1. Proteger identidad, secretos y datos de clientes.
2. Evitar bypass del WAF y acceso público a orígenes/datos.
3. Garantizar autorización por acción y recurso.
4. Conservar trazabilidad sin registrar información secreta.
5. Recuperarse de errores, ataques y pérdida regional dentro de objetivos aprobados.

## Fronteras de confianza

- Navegador y PWA: no confiables.
- Front Door/WAF: filtro de borde, no autorización empresarial.
- Web: BFF/presentación; no acceso directo a datos.
- API: única frontera autorizadora para operaciones de negocio.
- Workers: identidades propias y permisos mínimos.
- PostgreSQL, Blob, Key Vault y Service Bus: privados y autenticados.
- Proveedores externos: no confiables; webhooks firmados, validados e idempotentes.

## Controles mínimos

### Identidad

- Entra ID/External ID, Conditional Access, MFA y PIM.
- Sin passwords internos en la aplicación.
- Step-up para operaciones sensibles.
- Managed Identity entre workloads y servicios Azure.

### Aplicación

- Validación de entrada y DTO explícitos.
- Autorización RBAC + ABAC en cada caso de uso.
- CSP con nonce, HSTS, `frame-ancestors`, `nosniff` y referrer policy.
- CSRF para sesiones cookie, CORS cerrado, cookies seguras.
- Límites de tamaño, tiempo y concurrencia.
- Errores RFC 9457 sin stack, SQL, paths o configuración.
- Dependencias fijadas, SBOM y análisis SCA/SAST/secret scanning.

### Datos

- TLS en tránsito; cifrado Azure en reposo.
- Private endpoints y DNS privado.
- AES-256-GCM mediante librería aprobada para campos excepcionalmente sensibles; claves en Key Vault y envelope encryption.
- Clasificación `PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`.
- Minimización, retención y borrado documentados.

### Uploads

1. Autorizar acción y cliente.
2. Limitar tamaño, extensión y MIME detectado.
3. Subir a `quarantine` con nombre generado.
4. Calcular hash y analizar malware.
5. Rechazar contenido activo no permitido y archivos anidados sospechosos.
6. Promover a contenedor limpio sólo tras validación.
7. Descargar mediante autorización y respuesta segura; nunca ruta pública permanente.

## Riesgos del legado que bloquean reutilización directa

- Password administrativo compartido y sesión sin identidad individual.
- Roles administrativos codificados.
- Passwords de portal administrados localmente.
- Mezcla de Supabase, Prisma y lógica empresarial en rutas de UI.
- Secretos numerosos en variables de runtime sin inventario/rotación central.
- Efectos externos y transacciones acoplados.
- Ausencia de autorización contextual homogénea.
- Archivos duplicados en el worktree que pueden divergir de la fuente real.

No se publicarán valores de secretos ni se intentará comprobar credenciales productivas desde desarrollo.

## Logging seguro

Registrar: timestamp, level, service, environment, trace/correlation ID, actor opaco, action, resource type/id opaco, result, latency y error code.

No registrar: passwords, OTP, tokens, cookies, authorization headers, secretos, connection strings, contenido de documentos, tarjetas, credenciales de clientes ni payloads completos de webhooks.

Aplicar redacción central y tests que fallen si aparecen patrones prohibidos.

## Security gates de CI

- lint, typecheck y unit tests;
- pruebas de contratos y permisos;
- secret scanning y bloqueo de secretos;
- dependency review/SCA y licencias;
- SAST;
- scan de imagen y SBOM;
- Bicep lint + what-if + policy evaluation;
- DAST en staging antes de producción;
- aprobación humana para cambios de IAM, red, Key Vault, WAF o datos.

## Riesgos residuales y decisiones pendientes

- Licenciamiento de Conditional Access/PIM y disponibilidad en el tenant.
- Región primaria/secundaria y soporte de zonas para cada recurso.
- Requisitos legales chilenos de retención, DTE y datos laborales.
- Proveedor final para firma/aceptación legal de documentos.
- Alcance de WhatsApp/SMS en la primera producción.
- Nivel de inmutabilidad exigido para auditoría y evidencia.

## Definición de seguridad lista para producción

- threat model y pruebas de abuso actualizados;
- cero secretos versionados;
- orígenes y datos sin acceso público;
- matriz deny-by-default probada;
- restauración y revocación ensayadas;
- alertas con owner/runbook;
- pentest autorizado sin hallazgos críticos/altos abiertos;
- evidencias de go-live aprobadas por Gerencia y responsable técnico.

