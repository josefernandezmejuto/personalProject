-- Últimas facturas que tienen servicios especiales, con su prenda asociada.
SELECT f.numero_factura, f.servicio_urgente,
       d.id AS detalle_id, a.codigo AS articulo,
       d.descripcion_personalizada AS prenda,
       s.codigo AS servicio, s.descripcion, s.cantidad,
       s.precio_unitario, s.subtotal, f.total AS total_factura
FROM factura_detalle_servicios s
JOIN factura_detalles d ON d.id = s.detalle_factura_id
JOIN facturas f ON f.id = d.factura_id
JOIN articulos a ON a.id = d.articulo_id
ORDER BY f.id DESC, d.id, s.id
LIMIT 50;
