# Portal de clientes

## Alcance

El portal futuro `clientes.zyteron.cl` usará Microsoft Entra External ID en un tenant externo independiente del directorio del personal. No reutiliza passwords ni sesiones del portal legado.

## Contrato de datos

El portal sólo expone DTOs específicos:

- resumen del cliente;
- proyectos y avance publicado;
- tareas/comentarios visibles;
- timeline cliente;
- informes y documentos publicados;
- cotizaciones y versión enviada;
- órdenes de trabajo visibles;
- facturas, pagos y saldos autorizados;
- tickets y mensajes;
- mantenciones, uptime e incidentes publicados;
- credenciales explícitamente compartidas mediante acceso temporal;
- notificaciones del cliente.

No se reutilizan DTO internos ni se filtra después de serializar. La consulta ya nace limitada.

## Identidad y membresía

```mermaid
flowchart LR
  Identity[External ID subject] --> User[users]
  User --> Membership[client_memberships]
  Membership --> Client[clients]
  Client --> Resources[quotes/projects/documents/invoices/tickets]
```

Una identidad puede pertenecer a varios clientes con capacidades distintas. Invitaciones, altas y retiros modifican membresías; no cambian ownership histórico.

## Aislamiento

- `client_id` se deriva de membresía autorizada, no se confía en el parámetro del navegador.
- Cada endpoint prueba acceso con dos clientes distintos.
- IDs opacos no son un control de seguridad.
- Búsquedas, exports, blobs, SignalR y jobs aplican el mismo contexto.
- Los grupos SignalR del cliente los asigna el backend.
- URLs Blob temporales duran lo mínimo y quedan vinculadas al recurso autorizado.
- Cachés privadas varían por identidad/cliente; contenido sensible usa `no-store`.

## Publicación

El default de todo recurso interno es no visible. Publicar requiere permiso, clasificación permitida y audit event. Retirar visibilidad no elimina la evidencia de que estuvo publicada.

## Timeline

La timeline cliente es una proyección de eventos permitidos, con texto diseñado para clientes. No se exponen audit events internos, nombres de seguridad, causas sensibles ni comentarios privados.

## Credenciales compartidas

El portal nunca descarga el inventario completo de Vault. Una credencial compartida exige policy, step-up, plazo corto y auditoría según `KEY-VAULT.md`.

## Fases

1. Tenant externo, app registration e invitación cerrada.
2. Resumen, proyectos, documentos y tickets.
3. Cotizaciones, aceptación, facturas y pagos.
4. Monitoreo, incidentes e informes.
5. Credenciales temporales y autoservicio cuidadosamente limitado.

