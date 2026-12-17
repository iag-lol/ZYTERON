# Proyectos, tareas y worklogs

## Modelo

- `projects`: cliente, OT, owner, estado, fechas, salud y visibilidad.
- `project_members`: usuario, rol, capacidad, vigencia y permisos adicionales.
- `tasks`: tipo, estado, prioridad, assignee, milestone, estimación y visibilidad.
- `task_dependencies`: relaciones acíclicas validadas.
- `task_comments`: conversación con visibilidad interna/cliente.
- `work_logs`: tiempo, descripción, evidencia, commit, deploy y marca de facturación.
- `deployments`: ambiente, versión/commit, actor, aprobaciones y resultado.

## Flujo de proyecto

```mermaid
stateDiagram-v2
  [*] --> PLANNED
  PLANNED --> ACTIVE
  ACTIVE --> BLOCKED
  BLOCKED --> ACTIVE
  ACTIVE --> QA
  QA --> ACTIVE: defectos
  QA --> READY_FOR_PRODUCTION
  READY_FOR_PRODUCTION --> PRODUCTION
  PRODUCTION --> MAINTENANCE
  MAINTENANCE --> CLOSED
```

## Bandejas

- Gerencia: todos los proyectos, riesgos, bloqueos, avance y finanzas autorizadas.
- Jefatura Desarrollo: sin asignar, capacidad, atrasos, QA y producción.
- Programador: mis proyectos, tareas, incidencias, accesos, auditorías y deployments.
- Cliente: sólo milestones, tareas, worklogs e informes marcados visibles.

## Trabajo y evidencia

Un worklog registra tiempo real, no modifica silenciosamente estimaciones. Evidencia y commits son referencias, no secretos. Las correcciones crean entradas compensatorias o versiones auditadas; no se reescribe historial aprobado.

## Avance

El progreso no se ingresa como porcentaje arbitrario único. Se deriva de milestones/tareas ponderadas y permite una explicación. Un estado manual de salud (`ON_TRACK`, `AT_RISK`, `BLOCKED`) requiere razón y owner.

## Deployments

- staging y producción son eventos distintos;
- producción exige policy, evidencia QA y separación de funciones cuando aplique;
- registrar artefacto inmutable/digest, commit, pipeline run y resultado;
- secretos de deployment permanecen en identidades federadas/Key Vault;
- rollback es un deployment nuevo, no eliminación de historial.

## Visibilidad cliente

Cada comentario, tarea, evidencia, worklog y evento tiene clasificación/visibilidad. El default es interno. Publicar al cliente requiere permiso y genera auditoría.

