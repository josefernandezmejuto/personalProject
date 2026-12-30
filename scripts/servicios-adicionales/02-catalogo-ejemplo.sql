-- Datos de ejemplo para desarrollo. No modifica registros existentes.
BEGIN;
INSERT INTO servicios_adicionales (codigo, descripcion, precio_unitario, precio_urgente, activo)
VALUES
    ('SER-001', 'Ajuste de ruedo', 5.00, 7.00, TRUE),
    ('SER-002', 'Colocación de botón', 1.50, 2.10, TRUE),
    ('SER-003', 'Cambio de cierre', 8.00, 11.20, TRUE),
    ('SER-004', 'Desmanchado especial', 4.00, 5.60, TRUE),
    ('SER-005', 'Reparación de costura', 3.00, 4.20, TRUE),
    ('SER-006', 'Ajuste de cintura', 7.00, 9.80, TRUE),
    ('SER-007', 'Ajuste de mangas', 6.00, 8.40, TRUE),
    ('SER-008', 'Reparación de bolsillo', 4.50, 6.30, TRUE),
    ('SER-009', 'Eliminación de motas', 3.00, 4.20, TRUE),
    ('SER-010', 'Tratamiento de olores', 5.00, 7.00, TRUE),
    ('SER-011', 'Restauración de color', 12.00, 16.80, TRUE),
    ('SER-012', 'Impermeabilización', 10.00, 14.00, TRUE)
ON CONFLICT (codigo) DO NOTHING;
COMMIT;
