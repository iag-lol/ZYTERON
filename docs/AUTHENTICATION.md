# Autenticación, sesiones y dispositivos

## Personal interno

Proveedor: Microsoft Entra ID en tenant workforce.

```mermaid
sequenceDiagram
  actor Employee
  participant Web
  participant Entra
  participant API
  participant Policy
  Employee->>Web: iniciar sesión
  Web->>Entra: Authorization Code + PKCE
  Entra-->>Web: identidad + MFA/CA
  Web->>API: token de acceso
  API->>API: validar firma, issuer, audience, exp, tid, oid
  API->>Policy: identidad + contexto
  Policy-->>API: acceso o step-up
  API-->>Web: sesión/capacidades mínimas
```

- La aplicación no presenta ni recibe el password corporativo.
- Tokens para API usan audience exclusiva y scopes/app roles mínimos.
- Validación estricta de issuer, tenant, audience, firma, expiración y algoritmo.
- La identidad de negocio se enlaza por `(tenant_id, object_id)`, nunca sólo email.
- Conditional Access gestiona MFA, dispositivo compatible, ubicación y riesgo según licencia/capacidad disponible.
- Cuentas privilegiadas deben usar método resistente a phishing, idealmente passkeys/FIDO2.

## Verificación adicional Zyteron

Es una política de step-up de aplicación, no reemplaza MFA de Entra.

- 8 dígitos generados con CSPRNG.
- TTL recomendado: 5 minutos, configurable.
- Máximo 5 intentos y 3 reenvíos por ventana configurable.
- Guardar sólo HMAC del código con clave versionada en Key Vault más nonce/salt.
- Invalidar al usar, vencer o regenerar.
- Rate limits por usuario, sesión, IP y dispositivo.
- Email mediante Azure Communication Services a la dirección corporativa validada.
- Nunca escribir el código, hash, token o contenido completo en logs/traces.

Políticas iniciales de step-up: revelar secretos, cambiar roles, aprobar acceso producción, exportar datos sensibles, cerrar sesiones ajenas y ejecutar overrides de alto impacto.

## Sesiones de aplicación

Aunque Entra emite tokens, Zyteron Control mantiene un registro de sesión para revocación y auditoría:

- `session_id`, usuario, dispositivo y hash de token de refresh/sesión cuando aplique;
- inicio, última actividad, expiración absoluta e inactividad;
- nivel MFA/step-up, IP, ASN/país aproximado y user-agent normalizado;
- estado `ACTIVE`, `REVOKED`, `EXPIRED`, `RISK_BLOCKED`;
- motivo y actor de revocación.

La web usa cookie opaca `HttpOnly`, `Secure` y con protección CSRF. No se guarda access token privilegiado en `localStorage`. La sesión se rota después de autenticación y step-up.

Capacidades: cerrar sesión actual, cerrar todas, revocar dispositivo y bloquear usuario. Bloquear usuario invalida sesiones activas y emite `USER_BLOCKED`.

## Dispositivos

Un dispositivo reconocido es una señal, no prueba suficiente. Se registra un identificador opaco, nombre, plataforma, primera/última actividad, estado de confianza y evidencia Entra/Conditional Access disponible. No usar fingerprinting invasivo.

Políticas:

- `NORMAL`: identidad, MFA según riesgo y dispositivo reconocido recomendado.
- `RESTRICTED`: dispositivo administrado/compliant o red autorizada.
- `HIGH_SECURITY`: dispositivo administrado, MFA resistente a phishing y red/VPN aprobada.

Un dispositivo nuevo genera evento de seguridad y notificación. La ubicación es aproximada y su tratamiento debe constar en política de privacidad.

## Clientes

Microsoft Entra External ID se implementa en tenant externo separado. La aplicación se registra para OIDC y enlaza `subject/tenant` con `users` y `client_memberships`.

- No reutilizar cuentas workforce para consumidores salvo colaboración B2B explícita.
- El tenant externo almacena credenciales del cliente; PostgreSQL no almacena passwords.
- Flujos de alta pueden ser sólo invitación inicialmente.
- Recuperación, bloqueo y métodos de acceso viven en External ID.
- Toda autorización de datos sigue ocurriendo en `control-api`.

Azure AD B2C no se elige: desde el 1 de mayo de 2025 dejó de estar disponible para nuevas compras. La solución actual es Entra External ID.

Fuente oficial: <https://learn.microsoft.com/en-us/entra/external-id/external-identities-overview>

## Offboarding

1. Bloquear identidad en Entra.
2. Deshabilitar usuario en Zyteron Control.
3. Revocar sesiones y dispositivos.
4. Retirar roles, equipos y accesos temporales.
5. Transferir ownership de recursos.
6. Rotar secretos a los que tuvo acceso cuando el riesgo lo requiera.
7. Registrar evidencia y confirmación del proceso.

## Pruebas obligatorias

- issuer/audience/tenant incorrectos;
- token vencido o firmado con algoritmo no permitido;
- usuario bloqueado con token aún válido;
- sesión revocada;
- step-up ausente/vencido/reutilizado;
- OTP incorrecto, expirado, rate-limited y regenerado;
- acceso de cliente a otro `client_id`;
- downgrade/upgrade de rol durante una sesión.

