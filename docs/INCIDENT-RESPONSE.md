# Respuesta a incidentes

## Alcance

Este runbook cubre incidentes de la plataforma, seguridad, datos, integraciones y sitios de clientes. Los incidentes automáticos de disponibilidad usan el mismo modelo, pero no toda caída de cliente implica compromiso de seguridad.

## Severidad

| Nivel | Ejemplo | Respuesta inicial propuesta |
| --- | --- | ---: |
| SEV0 | compromiso activo, fuga confirmada, pérdida amplia | inmediata, guardia y Gerencia |
| SEV1 | producción indisponible, corrupción, auth bypass | ≤ 15 min |
| SEV2 | degradación importante o integración crítica caída | ≤ 30 min |
| SEV3 | impacto limitado con workaround | horario operativo |
| SEV4 | defecto menor/sin impacto actual | backlog priorizado |

Los tiempos son objetivos iniciales y requieren acuerdo de operación.

## Roles

- Incident Commander: coordina y decide.
- Technical Lead: diagnóstico y mitigación.
- Security Lead: evidencia, alcance y contención cuando aplica.
- Communications Lead: mensajes internos/cliente.
- Scribe: timeline inalterable.
- Business Owner: prioriza impacto y recuperación.

Una persona puede cubrir más de un rol en equipos pequeños, pero Incident Commander no debe ejecutar todas las acciones sin revisión en SEV0/SEV1.

## Flujo

```mermaid
flowchart LR
  Detect[Detectar] --> Triage[Clasificar y asignar]
  Triage --> Contain[Contener]
  Contain --> Preserve[Preservar evidencia]
  Preserve --> Eradicate[Erradicar causa]
  Eradicate --> Recover[Recuperar y verificar]
  Recover --> Communicate[Comunicar cierre]
  Communicate --> Review[Postmortem y acciones]
```

## Primeros pasos

1. Crear incidente y correlation ID.
2. Confirmar impacto sin destruir evidencia.
3. Asignar severidad y roles.
4. Revocar/aislar sólo lo necesario; preferir acciones reversibles.
5. Preservar logs, audit events, snapshots y versiones.
6. Abrir canal de coordinación privado.
7. Definir siguiente actualización y audiencia.

## Incidente de credenciales

- revocar identidad/secreto y sesiones;
- rotar con mecanismo dual cuando sea posible;
- revisar accesos y dependencias;
- no pegar secretos en tickets/chat;
- reanudar servicios con credencial nueva;
- determinar alcance de exposición y obligaciones de notificación.

## Incidente de datos

- detener escritura afectada;
- identificar primera transacción incorrecta;
- conservar evidencia y consultar PITR;
- preferir reparación auditable cuando el alcance sea conocido;
- restaurar a servidor nuevo si corresponde;
- reconciliar outbox, mensajes y efectos externos.

## Comunicación

Mensajes separados para equipo, Gerencia y clientes. Indicar hechos confirmados, impacto, mitigación, próxima actualización y canal. No especular ni exponer detalles que aumenten el riesgo.

## Postmortem

Obligatorio para SEV0–SEV2, sin culpabilización:

- impacto y duración;
- timeline;
- causa raíz y factores contribuyentes;
- qué detectó/no detectó;
- respuesta y recuperación;
- acciones con owner y fecha;
- pruebas que evitan regresión;
- actualización de arquitectura/runbook.

Cerrar el incidente no cierra automáticamente las acciones correctivas.

