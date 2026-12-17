# Monitoreo de sitios e incidentes automáticos

## Componentes

- Scheduler: selecciona monitores vencidos y publica `MonitorCheckRequested`.
- Check runners: ejecutan HTTP/HTTPS/DNS/SSL desde ubicaciones controladas.
- Evaluator: aplica umbrales, ventanas y mantenimiento.
- Incident service: abre, actualiza y resuelve incidentes.
- Notification service: resuelve destinatarios y severidad.
- Azure Monitor: observa la propia plataforma Zyteron Control; no sustituye el monitoreo de sitios de clientes.

## Configuración de monitor

- URL normalizada y método permitido;
- frecuencia, timeout y regiones;
- códigos esperados, redirects y contenido opcional;
- validación TLS, dominio y fecha de expiración;
- umbrales de latencia;
- número de fallos/éxitos consecutivos;
- ventanas de mantenimiento;
- severidad, destinatarios y visibilidad cliente.

URLs se validan contra SSRF: sólo `http/https`, resolución DNS segura, bloqueo de rangos privados/link-local/metadata, control de redirects y revalidación de cada destino.

## Flujo

```mermaid
sequenceDiagram
  participant Scheduler
  participant Bus
  participant Runner
  participant Evaluator
  participant Incident
  participant Notify
  Scheduler->>Bus: MonitorCheckRequested
  Bus->>Runner: check idempotente
  Runner->>Evaluator: resultado firmado/normalizado
  Evaluator->>Incident: éxito/fallo + política
  Incident->>Incident: correlacionar o cambiar estado
  Incident->>Bus: WebsiteDown/Recovered
  Bus->>Notify: destinatarios y canales
```

## Evitar falsos positivos

- Exigir fallos consecutivos y, para criticidad alta, más de una ubicación.
- No abrir incidente durante mantenimiento autorizado.
- Distinguir DNS, TCP/TLS, HTTP, contenido y latencia.
- Aplicar jitter para evitar ráfagas.
- Correlacionar fallos comunes de proveedor.
- Recuperar sólo tras éxitos consecutivos.
- No ocultar datos: conservar checks crudos según retención.

## Incidentes

Un incidente posee severidad, monitor, comienzo/detección, owner, estado, impacto, eventos, causa y resolución. El primer fallo no necesariamente crea incidente; la política decide.

```mermaid
stateDiagram-v2
  [*] --> OPEN
  OPEN --> ACKNOWLEDGED
  ACKNOWLEDGED --> INVESTIGATING
  INVESTIGATING --> MITIGATED
  MITIGATED --> RESOLVED
  RESOLVED --> CLOSED
  RESOLVED --> OPEN: recaída
```

## SSL y dominio

Registrar issuer, subject, SAN, fechas y días restantes. Alertas escalonadas configurables, por ejemplo 30/14/7/3/1 días. Monitorear resolución DNS y fecha de expiración del dominio sólo mediante fuentes autorizadas y confiables.

## Escala y almacenamiento

`monitor_checks` se particiona temporalmente y se resume para tendencias. No publicar cada check exitoso como notificación. Service Bus absorbe ráfagas; runners tienen límites por dominio y circuit breakers.

## Pruebas

- timeout, DNS, TLS vencido, redirect loop y contenido inesperado;
- bloqueo SSRF a metadata y redes privadas;
- mantenimiento y cambio horario;
- fallos/éxitos consecutivos;
- duplicados/reintentos sin incidentes dobles;
- recuperación y notificación;
- aislamiento y visibilidad del cliente.

