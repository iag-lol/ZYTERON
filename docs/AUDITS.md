# Auditorías periódicas y remediación

## Modelo

- `audit_templates`: nombre, versión, alcance, periodicidad y clasificación.
- `audit_template_items`: control, evidencia requerida, severidad y guía.
- `audits`: cliente/proyecto/sitio, ventana, responsable y estado.
- `audit_findings`: condición, riesgo, severidad, recomendación y owner.
- `audit_evidence`: metadata de Blob y relación con control/hallazgo.
- `remediation_actions`: tarea/proyecto, fecha objetivo y verificación.

Una auditoría siempre referencia la versión de plantilla utilizada. Editar la plantilla no cambia resultados históricos.

## Checklist web base

- disponibilidad y comportamiento HTTP;
- TLS/SSL y dominio;
- frontend y errores visibles;
- formularios y entregabilidad;
- SEO técnico;
- performance y Core Web Vitals;
- controles de seguridad observables/autorizados;
- backups y restaurabilidad declarada;
- integraciones críticas.

No ejecutar pruebas intrusivas sin autorización escrita, alcance y ventana.

## Flujo

```mermaid
stateDiagram-v2
  [*] --> SCHEDULED
  SCHEDULED --> IN_PROGRESS
  IN_PROGRESS --> REVIEW
  REVIEW --> COMPLETED
  REVIEW --> IN_PROGRESS: correcciones
  COMPLETED --> PUBLISHED
  SCHEDULED --> CANCELLED
```

1. Programar desde contrato/política.
2. Congelar template version.
3. Recopilar evidencia segura.
4. Revisar hallazgos y severidad.
5. Crear tareas de remediación.
6. Generar informe versionado.
7. Publicar al cliente sólo contenido aprobado.
8. Verificar cierre y mantener trazabilidad.

## Evidencia

- Blob privado con hash, MIME, tamaño, uploader, timestamp y retención.
- Sin secretos, tokens o credenciales visibles.
- Capturas se tratan como confidenciales y se redactan.
- Evidencia automática identifica herramienta y versión.
- Toda sustitución crea versión; no sobreescribe evidencia aprobada.

## Hallazgos

Severidad se calcula con impacto, probabilidad, exposición y criticidad del activo, manteniendo posibilidad de ajuste justificado. Estados: `OPEN`, `ACCEPTED_RISK`, `IN_REMEDIATION`, `READY_FOR_RETEST`, `RESOLVED`, `CLOSED`.

Aceptar riesgo exige autoridad según severidad, motivo, compensaciones y fecha de revisión.

## Informe

El motor documental produce resumen ejecutivo, alcance, metodología, resultados, evidencia permitida, plan de remediación y limitaciones. La versión publicada conserva hash y no cambia; una corrección genera versión nueva.

