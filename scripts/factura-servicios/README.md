# Persistencia de servicios especiales por detalle de factura

Base: factura_ajuste_servicio_urgente + factura_ajuste_servicios_especiales.
El catálogo servicios_adicionales debe estar instalado. El esquema se crea mediante Hibernate ddl-auto=update; validar tabla y claves foráneas antes de habilitar el frontend.

- Nueva entidad factura_detalle_servicios: relación con factura_detalles y servicios_adicionales, copia histórica del código, descripción, cantidad, precio aplicado y subtotal.
- Una factura y sus servicios se guardan en una transacción; las líneas sin servicios mantienen el contrato anterior.
- El backend determina la tarifa; rechaza un servicio inexistente, inactivo, cantidad inválida, tarifa inválida o precio enviado que ya no coincide con el catálogo. En caso de cambio de catálogo, recargar y volver a construir la factura con los precios vigentes.
- Servicios sin descuento individual; se incluyen en subtotal bruto, pronto pago e IVA. El subtotal de cada detalle de prenda sigue siendo exclusivamente el importe de la prenda después de su descuento.
- El historial permite desplegar el detalle, incluidos servicios, sin recalcular valores históricos. Anular conserva los servicios; únicamente revierte el inventario de artículos, igual que antes. Se normaliza ANULADA y se evita la anulación secuencial repetida.
- No ejecutar down -v. Realizar copia de código y pg_dump antes de instalar. Detener frontend durante instalación; reconstruir backend, validar esquema y luego arrancar frontend.

Validación: ejecutar validar.sql con psql. Probar dos líneas del mismo artículo con servicios diferentes, normal/urgente, descuentos/pronto pago, factura sin servicios y consulta tras recrear contenedores conservando volumen. La compilación integral y prueba real JPA/PostgreSQL quedan pendientes en el entorno del proyecto.
