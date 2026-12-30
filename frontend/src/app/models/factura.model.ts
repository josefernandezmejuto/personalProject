import { Persona } from './persona.model';
import { Articulo } from './articulo.model';

export interface DetalleFacturaServicio {
  id?: number;
  servicioAdicionalId: number;
  codigo: string;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface DetalleFactura {
  articulo: Articulo;
  cantidad: number;
  precioUnitario: number;
  descuento: number; // Porcentaje aplicado
  subtotal: number;
}

// Contrato que devuelve Spring Boot para las facturas emitidas.
export interface DetalleFacturaEmitida {
  id?: number;
  articuloId: number;
  codigoArticulo?: string;
  descripcionPersonalizada?: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
  serviciosEspeciales?: DetalleFacturaServicio[];
}

export interface Factura {
  id?: number;
  numeroFactura: string;
  fechaEmision: Date;
  cliente: Persona;
  detalles: DetalleFacturaEmitida[];
  subtotal: number;
  montoDescuentoTotal: number;
  servicioUrgente?: boolean;       // Modalidad aplicada al emitir la factura
  aplicaProntoPago: boolean;       // 🆕 Indica si se aplicó pronto pago
  montoProntoPago: number;         // 🆕 Monto descontado por pronto pago
  montoIva: number;
  total: number;
  estado: 'PENDIENTE' | 'PAGADA' | 'ANULADA';
}
