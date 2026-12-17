# Autorización RBAC + ABAC

## Regla principal

Toda decisión parte en `DENY`. La interfaz puede ocultar acciones, pero sólo `control-api` autoriza. No se codifican correos, usuarios ni listas de roles en el código.

## Modelo de permiso

Formato canónico:

```text
<resource>.<action>
```

Ejemplos: `client.view`, `quote.approve`, `work_order.convert`, `project.assign`, `vault.reveal_secret`, `security.manage_roles`, `audit.view`.

Una asignación incluye:

- permiso;
- efecto `ALLOW` o `DENY`;
- scope `OWN`, `TEAM`, `DEPARTMENT`, `ASSIGNED_CLIENTS`, `ASSIGNED_PROJECTS`, `ALL` o `CUSTOM`;
- condiciones ABAC JSON validadas;
- vigencia y motivo;
- creador y aprobador cuando corresponda.

Un `DENY` explícito prevalece sobre `ALLOW`. Los permisos temporales expiran automáticamente.

## Contexto ABAC

El motor evalúa:

- actor: usuario, roles, cargo, departamento, equipos y estado;
- sesión: MFA, dispositivo, riesgo, IP/red, ubicación aproximada y antigüedad;
- recurso: organización, cliente, proyecto, owner, equipo, clasificación y estado;
- acción: sensibilidad, transición solicitada y monto/descuento;
- ambiente: horario, producción/no producción y política aplicable.

La decisión devuelve `allow/deny`, policy version, reason code y obligaciones, por ejemplo `REQUIRE_REASON`, `REQUIRE_STEP_UP`, `MASK_FIELDS` o `REQUIRE_APPROVAL`.

## Roles iniciales

| Rol | Alcance predeterminado | Responsabilidad |
| --- | --- | --- |
| Gerente General | `ALL` | visión transversal y overrides auditados |
| Jefe RR.HH. | departamento/personas | personal, cargos, offboarding y documentación laboral |
| Jefatura de Ventas | equipo/clientes asignados | CRM, cotizaciones, pipeline, metas y handoff |
| Jefe de Clientes | clientes asignados | relación, soporte, documentos y visibilidad portal |
| Jefe de Desarrollo | proyectos/departamento | asignación, ejecución, QA y despliegues |
| Ejecutiva de Ventas | own/team configurable | leads, oportunidades, cotizaciones y seguimiento |
| Asistente de Ventas | own/team restringido | apoyo operativo sin aprobaciones elevadas |
| Programador | assigned projects | tareas, worklogs, incidencias y deployments permitidos |
| Soporte | assigned clients/tickets | tickets, incidentes y operaciones autorizadas |
| Finanzas / Contabilidad | finanzas | facturas, pagos, conciliación y reportes |
| Auditor / Lectura | recursos aprobados | lectura y exportaciones específicas, sin mutación |
| Cliente | client membership | sólo datos publicados de sus clientes |

Los nombres son datos administrables. El código depende de permisos, no de nombres de rol.

## Matriz base abreviada

| Capacidad | GG | Ventas jefe | Ventas | Desarrollo jefe | Programador | Finanzas | Auditor | Cliente |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Clientes ver | ALL | TEAM | ASSIGNED | ASSIGNED_PROJECTS | ASSIGNED_PROJECTS | ALL financiero | CUSTOM | OWN CLIENT |
| Cotización crear | Sí | Sí | Sí | No | No | No | No | No |
| Cotización aprobar | Sí | por política | por umbral | No | No | No | No | No |
| Cotización enviar | Sí | Sí | con permiso | No | No | No | No | No |
| Convertir en OT | Sí | Sí | con permiso | No | No | No | No | No |
| Asignar proyecto | Sí | No | No | Sí | No | No | No | No |
| Registrar worklog | Sí | No | No | Sí | ASSIGNED | No | No | No |
| Ver finanzas | Sí | resumen | limitado | coste proyecto | No | ALL | lectura aprobada | propias |
| Revelar secreto | step-up | No | No | por política | temporal | No | No | si compartido |
| Gestionar seguridad | Sí | No | No | No | No | No | No | No |
| Ver auditoría | Sí | dominio | propia | dominio | propia | dominio | CUSTOM | publicada |

La matriz completa se genera desde las tablas de permisos y se prueba como datos. Esta tabla expresa defaults, no valores codificados.

## Descuentos y aprobaciones

Los umbrales se modelan en `approval_policies`, por organización, tipo de servicio, moneda, porcentaje/monto y vigencia. El ejemplo 0–10/10–20/>20 no se codifica. El motor retorna quién debe aprobar y si se exige aprobación secuencial.

## Overrides

Un override requiere:

1. permiso específico `<resource>.override_workflow`;
2. motivo obligatorio no vacío;
3. step-up authentication si la política lo exige;
4. audit event con estado anterior/nuevo;
5. notificación a responsables afectados;
6. nunca omitir invariantes legales, contables o de aislamiento.

Gerente General puede saltar jerarquías empresariales, pero no controles técnicos no delegables como aislamiento de cliente, integridad de auditoría o protección de secretos.

## Algoritmo de evaluación

1. Rechazar actor, sesión o recurso inválido.
2. Resolver permisos directos y por roles vigentes.
3. Aplicar denies explícitos.
4. Filtrar grants por scope.
5. Evaluar condiciones ABAC y clasificación.
6. Evaluar máquina de estado y reglas de aprobación.
7. Emitir decisión y obligaciones.
8. Auditar acciones sensibles y todos los denies de alta severidad.

## Administración segura

- Cambiar roles críticos requiere aprobación de dos personas cuando exista más de un administrador habilitado.
- Nadie puede otorgar permisos que no posee o que no está autorizado a delegar.
- Los cambios se versionan con `effective_from/effective_to`.
- Existe vista previa: “qué podrá hacer este usuario”.
- Pruebas de regresión ejecutan una matriz allow/deny en CI.

