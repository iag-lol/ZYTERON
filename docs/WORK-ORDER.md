# Orden de trabajo y handoff

## Creación

Una OT puede originarse desde una cotización aceptada o por creación manual autorizada. La procedencia queda explícita.

`ConvertQuoteToWorkOrder` copia un snapshot mínimo:

- cliente y contactos;
- versión de cotización aceptada;
- alcance, entregables, exclusiones y condiciones;
- fechas objetivo y prioridad;
- responsables comerciales;
- documentos relacionados.

La conversión es idempotente con unicidad sobre `source_quote_id`. No enlaza objetos mutables de forma que una edición posterior cambie el alcance histórico.

## Estados

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> PENDING_APPROVAL
  PENDING_APPROVAL --> APPROVED
  APPROVED --> READY_FOR_ASSIGNMENT
  READY_FOR_ASSIGNMENT --> ASSIGNED
  ASSIGNED --> IN_PROGRESS
  IN_PROGRESS --> COMPLETED
  COMPLETED --> CLOSED
  PENDING_APPROVAL --> REJECTED
  IN_PROGRESS --> BLOCKED
  BLOCKED --> IN_PROGRESS
```

Cada transición usa optimistic concurrency, reglas de autorización y razón cuando corresponda.

## Handoff Ventas → Desarrollo

Checklist obligatorio y configurable:

- necesidad y objetivo del cliente;
- alcance vendido y exclusiones;
- contactos y canales acordados;
- archivos/documentos recibidos;
- integraciones y accesos pendientes;
- fechas, hitos y SLA;
- riesgos y supuestos;
- estado financiero requerido para iniciar;
- clasificación de información.

Ventas marca la OT `READY_FOR_ASSIGNMENT`. Jefatura de Desarrollo recibe notificación y acepta, rechaza con motivo o solicita antecedentes. La aceptación produce `WORK_ORDER_HANDOFF_ACCEPTED`.

## Asignación

Jefe de Desarrollo y Gerente General pueden asignar. El Gerente puede saltar jerarquía con permiso override y motivo; Jefatura recibe notificación.

La asignación incluye rol de proyecto, capacidad prevista, fechas y porcentaje de dedicación. No sólo un `developer_id` en la OT.

## OT → Proyecto

`CreateProjectFromWorkOrder`:

1. valida OT aprobada y no convertida;
2. autoriza actor y obligaciones;
3. crea proyecto, milestones iniciales y miembros;
4. enlaza documentos y alcance como referencias inmutables;
5. marca OT con `project_id` único;
6. escribe auditoría y outbox en la misma transacción;
7. notifica responsables y cliente sólo según visibilidad.

## Cierre

Requiere entregables, aprobación final, estado financiero definido, transferencia operacional, monitores configurados cuando aplique y tareas críticas cerradas/aceptadas como deuda.

