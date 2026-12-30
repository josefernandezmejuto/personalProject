
import {
  Component,
  OnInit,
  AfterViewInit,
  ViewChild,
  ElementRef,
  ChangeDetectorRef
} from '@angular/core';

import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  FormsModule
} from '@angular/forms';

import { CommonModule } from '@angular/common';

import { Factura, DetalleFactura } from '../../models/factura.model';
import { Persona } from '../../models/persona.model';
import { Articulo } from '../../models/articulo.model';
import { ServicioAdicional } from '../../models/servicio-adicional.model';

import { FacturaService } from '../../services/factura.service';
import { PersonaService } from '../../services/persona.service';
import { ArticuloService } from '../../services/articulo.service';
import { ServicioAdicionalService } from '../../services/servicio-adicional.service';

// Detalles de trabajo: se transforman al contrato REST al emitir la factura.
interface ServicioEspecialTemporal {
  servicio: ServicioAdicional;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

interface DetalleFacturaTemporal extends DetalleFactura {
  lineaId: number;
  serviciosEspeciales: ServicioEspecialTemporal[];
}

@Component({
  selector: 'app-factura',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule
  ],
  templateUrl: './factura.html',
  styleUrl: './factura.css'
})
export class FacturaComponent implements OnInit, AfterViewInit {

  // ==========================================================
  // REFERENCIAS A ELEMENTOS DEL DOM
  // ==========================================================

  @ViewChild('campoFocus')
  campoFocusInput!: ElementRef<HTMLInputElement | HTMLSelectElement>;

  @ViewChild('articuloSelect')
  articuloSelectInput!: ElementRef<HTMLInputElement | HTMLSelectElement>;

  @ViewChild('cantidadInput')
  cantidadInput!: ElementRef<HTMLInputElement>;


  // ==========================================================
  // LISTAS GENERALES
  // ==========================================================

  listaFacturas: Factura[] = [];
  facturaDetalleId: number | null = null;
  guardandoFactura: boolean = false;
  listaClientes: Persona[] = [];
  clientesFiltrados: Persona[] = [];
  listaArticulos: Articulo[] = [];
  articulosFiltrados: Articulo[] = [];


  // ==========================================================
  // CAMPOS DE BUSQUEDA
  // ==========================================================

  textoBusquedaCliente: string = '';
  textoBusquedaArticulo: string = '';

  facturaForm!: FormGroup;


  // ==========================================================
  // DETALLES TEMPORALES DE LA FACTURA
  // ==========================================================

  detallesActuales: DetalleFacturaTemporal[] = [];

  // ==========================================================
  // SERVICIOS ESPECIALES POR LINEA
  // ==========================================================

  listaServiciosEspeciales: ServicioAdicional[] = [];
  cargandoServicios: boolean = false;
  errorServicios: boolean = false;
  lineaServiciosId: number | null = null;
  servicioSeleccionadoId: number | null = null;
  cantidadServicio: number | null = 1;
  subtotalServicios: number = 0;
  private siguienteLineaId: number = 1;

  articuloSeleccionadoId: number | null = null;

  descripcionLinea: string = '';
  cantidadArticulo: number = 1;
  descuentoLinea: number = 0;


  // ==========================================================
  // CONFIGURACION DE SERVICIO URGENTE
  // ==========================================================

  servicioUrgente: boolean = false;


  // ==========================================================
  // CONFIGURACION DE PRONTO PAGO
  // ==========================================================

  aplicaProntoPago: boolean = false;
  porcentajeProntoPago: number = 5;
  montoProntoPago: number = 0;


  // ==========================================================
  // CALCULOS GLOBALES
  // ==========================================================

  porcentajeIva: number = 16;

  subtotal: number = 0;
  montoDescuentoTotal: number = 0;
  montoIva: number = 0;
  total: number = 0;


  // ==========================================================
  // CONSTRUCTOR
  // ==========================================================

  constructor(
    private fb: FormBuilder,
    private facturaService: FacturaService,
    private personaService: PersonaService,
    private articuloService: ArticuloService,
    private servicioAdicionalService: ServicioAdicionalService,
    private cdr: ChangeDetectorRef
  ) { }


  // ==========================================================
  // CICLO DE VIDA DEL COMPONENTE
  // ==========================================================

  ngOnInit(): void {

    this.inicializarFormulario();
    this.cargarCatalogos();
    this.cargarServiciosEspeciales();

  }

  ngAfterViewInit(): void {

    setTimeout(() => {
      this.campoFocusInput?.nativeElement?.focus();
    }, 100);

  }


  // ==========================================================
  // INICIALIZACION DEL FORMULARIO
  // ==========================================================

  inicializarFormulario(): void {

    this.facturaForm = this.fb.group({

      numeroFactura: [
        {
          value: this.facturaService.generarNumeroFactura(),
          disabled: true
        }
      ],

      clienteId: ['', [Validators.required]]

    });

  }


  // ==========================================================
  // CARGA DE CATALOGOS
  // ==========================================================

  cargarCatalogos(): void {

    // 1. Suscripcion reactiva al listado de facturas.

    this.facturaService.facturas$.subscribe({

      next: (facturas: Factura[]) => {

        this.listaFacturas = [...facturas];

        this.cdr.markForCheck();

      },

      error: (err: any) =>
        console.error('Error al escuchar facturas:', err)

    });


    // 2. Peticion inicial de facturas al backend.

    this.facturaService.cargarFacturas().subscribe({

      error: (err: any) =>
        console.error('Error al cargar historial de facturas:', err)

    });


    // 3. Suscripcion al listado de personas y clientes.

    this.personaService.personas$.subscribe({

      next: (personas: Persona[]) => {

        this.listaClientes = personas.filter(
          (p: Persona) => p.activo
        );

        this.clientesFiltrados = [...this.listaClientes];

        this.cdr.markForCheck();

      },

      error: (err: any) =>
        console.error('Error al escuchar personas en Factura:', err)

    });


    // 4. Solicitar las personas al backend.

    this.personaService.cargarPersonas().subscribe({

      error: (err: any) =>
        console.error('Error al solicitar personas desde Factura:', err)

    });


    // 5. Cargar articulos activos.

    this.articuloService.getArticulos().subscribe({

      next: (articulos: Articulo[]) => {

        this.listaArticulos = articulos.filter(
          (a: Articulo) => a.activo
        );

        this.articulosFiltrados = [...this.listaArticulos];

        this.cdr.markForCheck();

      },

      error: (err: any) =>
        console.error('Error al cargar artículos en Factura:', err)

    });

  }


  // ==========================================================
  // BUSQUEDA DINAMICA DE CLIENTES
  // ==========================================================

  alBuscarCliente(event: Event): void {

    const input = event.target as HTMLInputElement;

    const valor = input.value.trim().toUpperCase();

    this.textoBusquedaCliente = input.value;


    // Reiniciar la busqueda.

    if (!valor) {

      this.clientesFiltrados = [...this.listaClientes];

      this.facturaForm.patchValue({
        clienteId: ''
      });

      this.cdr.markForCheck();

      return;

    }


    // Filtrar por cedula o nombre.

    this.clientesFiltrados = this.listaClientes.filter((c) => {

      const cedulaSinPrefijo = c.cedula
        .replace(/^(V|E|J)-/i, '')
        .toUpperCase();

      const cedulaCompleta = c.cedula.toUpperCase();

      const nombreCompleto =
        `${c.nombre} ${c.apellidos}`.toUpperCase();

      return (

        cedulaSinPrefijo.startsWith(valor) ||
        cedulaCompleta.includes(valor) ||
        nombreCompleto.includes(valor)

      );

    });


    // Identificar el cliente seleccionado.

    const clienteEncontrado = this.listaClientes.find((c) => {

      const etiquetaOpcion =
        `${c.cedula} - ${c.nombre} ${c.apellidos}`.toUpperCase();

      return (

        etiquetaOpcion === valor ||

        c.cedula.toUpperCase() === valor ||

        c.cedula
          .replace(/^(V|E|J)-/i, '')
          .toUpperCase() === valor

      );

    });


    // Actualizar el formulario.

    if (clienteEncontrado) {

      this.facturaForm.patchValue({
        clienteId: clienteEncontrado.id
      });

    } else {

      this.facturaForm.patchValue({
        clienteId: ''
      });

    }

    this.cdr.markForCheck();

  }


  // ==========================================================
  // BUSQUEDA DINAMICA DE ARTICULOS
  // ==========================================================

  alBuscarArticulo(event: Event): void {

    const input = event.target as HTMLInputElement;

    const valor = input.value.trim().toUpperCase();

    this.textoBusquedaArticulo = input.value;


    // 1. Reiniciar la busqueda si el campo esta vacio.

    if (!valor) {

      this.articulosFiltrados = [...this.listaArticulos];

      this.articuloSeleccionadoId = null;
      this.descripcionLinea = '';

      this.cdr.markForCheck();

      return;

    }


    // 2. Identificar el articulo mediante su codigo.
    // No dependemos del formato del precio mostrado en el HTML.

    const codigoSeleccionado = valor.split(' - ')[0].trim();

    const articuloEncontrado = this.listaArticulos.find(

      a => a.codigo.toUpperCase() === codigoSeleccionado

    );


    // 3. Procesar la seleccion del articulo.

    if (articuloEncontrado && articuloEncontrado.id != null) {

      this.articuloSeleccionadoId =
        Number(articuloEncontrado.id);

      this.descripcionLinea =
        articuloEncontrado.descripcion;

      this.cdr.markForCheck();


      // Desplazar el cursor al campo cantidad.

      setTimeout(() => {

        this.cantidadInput?.nativeElement?.focus();

        this.cantidadInput?.nativeElement?.select();

      }, 50);

      return;

    }


    // 4. Si no existe coincidencia exacta, filtrar opciones.

    this.articulosFiltrados = this.listaArticulos.filter(

      a =>
        a.codigo.toUpperCase().includes(valor) ||
        a.descripcion.toUpperCase().includes(valor)

    );

    this.articuloSeleccionadoId = null;
    this.descripcionLinea = '';

    this.cdr.markForCheck();

  }


  // ==========================================================
  // SELECCION DE TARIFA Y SERVICIO URGENTE
  // ==========================================================

  obtenerPrecioArticulo(
    articulo: Articulo,
    urgente: boolean = this.servicioUrgente
  ): number | null {

    const valor = urgente
      ? articulo.precioUrgente
      : articulo.precioUnitario;

    if (valor == null) {
      return null;
    }

    const precio = Number(valor);

    return Number.isFinite(precio) && precio >= 0 ? precio : null;

  }

  alCambiarServicioUrgente(event: Event): void {

    const input = event.target as HTMLInputElement;
    this.cambiarServicioUrgente(input.checked);

    // Restaurar el checkbox si no fue posible cambiar la tarifa.
    input.checked = this.servicioUrgente;

  }

  cambiarServicioUrgente(urgente: boolean): void {

    // Validar todas las líneas antes de cambiar la modalidad.
    const precios = this.detallesActuales.map(item =>
      this.obtenerPrecioArticulo(item.articulo, urgente)
    );

    const indiceInvalido = precios.findIndex(precio => precio === null);

    if (indiceInvalido !== -1) {

      alert(`El artículo ${this.detallesActuales[indiceInvalido].articulo.codigo} ` +
        `no tiene un precio ${urgente ? 'urgente' : 'normal'} válido.`);
      this.cdr.markForCheck();
      return;

    }

    const servicioInvalido = this.detallesActuales
      .flatMap(item => item.serviciosEspeciales)
      .find(item => this.obtenerPrecioServicio(item.servicio, urgente) === null);

    if (servicioInvalido) {
      alert(`El servicio ${servicioInvalido.servicio.codigo} no tiene una tarifa válida.`);
      this.cdr.markForCheck();
      return;
    }

    this.servicioUrgente = urgente;

    // Conservar ambas tarifas del catálogo en item.articulo.
    // Solo se modifica el precio aplicado a la línea.
    this.detallesActuales = this.detallesActuales.map((item, indice) => {

      const precioUnitario = precios[indice]!;

      return {
        ...item,
        precioUnitario,
        subtotal: precioUnitario * item.cantidad * (1 - item.descuento / 100),
        serviciosEspeciales: item.serviciosEspeciales.map(servicio => {
          const precio = this.obtenerPrecioServicio(servicio.servicio, urgente)!;
          return {
            ...servicio,
            precioUnitario: precio,
            subtotal: precio * servicio.cantidad
          };
        })
      };

    });

    // Actualizar el precio visible si hay un artículo seleccionado.
    const seleccionado = this.listaArticulos.find(a =>
      this.articuloSeleccionadoId !== null &&
      Number(a.id) === this.articuloSeleccionadoId
    );

    if (seleccionado) {
      const precio = this.obtenerPrecioArticulo(seleccionado);
      this.textoBusquedaArticulo =
        `${seleccionado.codigo} - ${seleccionado.descripcion}` +
        (precio === null ? ' (Sin tarifa)' : ` ($${precio.toFixed(2)})`);
    }

    this.recalcularTotales();

  }


  // ==========================================================
  // AGREGAR ARTICULO A LA FACTURA
  // ==========================================================

  agregarArticulo(): void {

    // 1. Validar que se haya seleccionado un articulo.

    if (this.articuloSeleccionadoId === null) {

      alert('Seleccione un artículo válido de la lista.');

      return;

    }


    // 2. Validar cantidad.

    const cantidad = Number(this.cantidadArticulo);

    if (!Number.isInteger(cantidad) || cantidad <= 0) {

      alert('La cantidad debe ser un número entero mayor a 0.');

      return;

    }


    // 3. Validar descuento.

    const descuento = Number(this.descuentoLinea ?? 0);

    if (
      !Number.isFinite(descuento) ||
      descuento < 0 ||
      descuento > 100
    ) {

      alert('El descuento debe estar entre 0 y 100.');

      return;

    }


    // 4. Recuperar el articulo seleccionado.

    const articuloOriginal = this.listaArticulos.find(

      a => Number(a.id) === Number(this.articuloSeleccionadoId)

    );

    if (!articuloOriginal) {

      console.error('Artículo seleccionado no encontrado.');

      alert('No se pudo recuperar el artículo seleccionado.');

      return;

    }


    // 5. Validar el precio unitario.

    const precioUnitario = this.obtenerPrecioArticulo(articuloOriginal);

    if (precioUnitario === null) {

      alert(`El artículo no tiene un precio ${this.servicioUrgente ? 'urgente' : 'normal'} válido.`);

      return;

    }


    // 6. Preparar el articulo.

    const articuloAjustado: Articulo = {

      ...articuloOriginal,

      descripcion:
        this.descripcionLinea.trim() !== ''
          ? this.descripcionLinea.trim()
          : articuloOriginal.descripcion

    };


    // 7. Calcular subtotal de la linea.

    const subtotalLinea =
      precioUnitario *
      cantidad *
      (1 - descuento / 100);


    // 8. Crear el detalle de la factura.

    const nuevoDetalle: DetalleFacturaTemporal = {

      lineaId: this.siguienteLineaId++,

      serviciosEspeciales: [],

      articulo: articuloAjustado,

      cantidad: cantidad,

      precioUnitario: precioUnitario,

      descuento: descuento,

      subtotal: subtotalLinea

    };


    // 9. Actualizar la lista mediante una nueva referencia.
    // Evitamos modificar directamente el array con push().

    this.detallesActuales = [

      ...this.detallesActuales,

      nuevoDetalle

    ];


    // 10. Limpiar los campos de captura.

    this.articuloSeleccionadoId = null;

    this.textoBusquedaArticulo = '';

    this.articulosFiltrados = [...this.listaArticulos];

    this.descripcionLinea = '';

    this.cantidadArticulo = 1;

    this.descuentoLinea = 0;


    // 11. Recalcular los importes.

    this.recalcularTotales();


    // 12. Notificar a Angular que el estado ha cambiado.

    this.cdr.markForCheck();


    // 13. Informacion para diagnostico.

    console.log(
      'Artículo agregado correctamente. Total de ítems:',
      this.detallesActuales.length
    );


    // 14. Regresar el cursor al campo articulo.

    setTimeout(() => {

      this.articuloSelectInput?.nativeElement?.focus();

    }, 50);

  }


  // ==========================================================
  // ELIMINAR DETALLE DE LA FACTURA
  // ==========================================================

  eliminarDetalle(index: number): void {

    if (this.detallesActuales[index]?.lineaId === this.lineaServiciosId) {
      this.cerrarServiciosEspeciales();
    }

    // Generar una nueva referencia sin el articulo eliminado.

    this.detallesActuales = this.detallesActuales.filter(

      (_, i) => i !== index

    );

    this.recalcularTotales();

    this.cdr.markForCheck();

    console.log(
      'Artículo eliminado. Total de ítems:',
      this.detallesActuales.length
    );

  }


  // ==========================================================
  // SERVICIOS ESPECIALES ASOCIADOS AL DETALLE TEMPORAL
  // ==========================================================

  cargarServiciosEspeciales(): void {
    if (this.cargandoServicios) return;

    this.cargandoServicios = true;
    this.errorServicios = false;
    this.servicioAdicionalService.getServiciosAdicionales(true).subscribe({
      next: (servicios: ServicioAdicional[]) => {
        this.listaServiciosEspeciales = servicios
          .filter(s => s.activo && s.id != null)
          .sort((a, b) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true }));
        this.cargandoServicios = false;
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        console.error('Error al cargar servicios especiales:', err);
        this.listaServiciosEspeciales = [];
        this.cargandoServicios = false;
        this.errorServicios = true;
        this.cdr.markForCheck();
      }
    });
  }

  obtenerPrecioServicio(
    servicio: ServicioAdicional,
    urgente: boolean = this.servicioUrgente
  ): number | null {
    const valor = urgente ? servicio.precioUrgente : servicio.precioUnitario;
    if (valor == null) return null;
    const precio = Number(valor);
    return Number.isFinite(precio) && precio > 0 ? precio : null;
  }

  abrirServiciosEspeciales(lineaId: number): void {
    if (this.lineaServiciosId === lineaId) {
      this.cerrarServiciosEspeciales();
      return;
    }
    this.lineaServiciosId = lineaId;
    this.servicioSeleccionadoId = null;
    this.cantidadServicio = 1;
    this.cdr.markForCheck();
  }

  cerrarServiciosEspeciales(): void {
    this.lineaServiciosId = null;
    this.servicioSeleccionadoId = null;
    this.cantidadServicio = 1;
    this.cdr.markForCheck();
  }

  agregarServicioEspecial(lineaId: number): void {
    if (lineaId !== this.lineaServiciosId) return;
    if (this.servicioSeleccionadoId === null) {
      alert('Seleccione un servicio especial.');
      return;
    }
    const servicio = this.listaServiciosEspeciales.find(s =>
      Number(s.id) === Number(this.servicioSeleccionadoId) && s.activo
    );
    const cantidad = Number(this.cantidadServicio);
    if (!servicio || !Number.isSafeInteger(cantidad) || cantidad <= 0) {
      alert('Seleccione un servicio válido y una cantidad entera mayor a cero.');
      return;
    }
    const precioUnitario = this.obtenerPrecioServicio(servicio);
    if (precioUnitario === null) {
      alert('El servicio no tiene una tarifa válida para la modalidad seleccionada.');
      return;
    }
    // La asociación se realiza con la línea, no con el código del artículo.
    this.detallesActuales = this.detallesActuales.map(item => item.lineaId !== lineaId
      ? item : {
        ...item,
        serviciosEspeciales: [...item.serviciosEspeciales, {
          servicio: { ...servicio }, cantidad, precioUnitario,
          subtotal: precioUnitario * cantidad
        }]
      });
    this.servicioSeleccionadoId = null;
    this.cantidadServicio = 1;
    this.recalcularTotales();
  }

  eliminarServicioEspecial(lineaId: number, indice: number): void {
    this.detallesActuales = this.detallesActuales.map(item => item.lineaId !== lineaId
      ? item : {
        ...item,
        serviciosEspeciales: item.serviciosEspeciales.filter((_, i) => i !== indice)
      });
    this.recalcularTotales();
  }

  identificarLinea(_: number, item: DetalleFacturaTemporal): number {
    return item.lineaId;
  }

  get tieneServiciosEspeciales(): boolean {
    return this.detallesActuales.some(item => item.serviciosEspeciales.length > 0);
  }


  // ==========================================================
  // RECALCULAR IMPORTES DE LA FACTURA
  // ==========================================================

  private redondearImporte(valor: number): number {

    // Mismo orden de redondeo a dos decimales que en Spring Boot.
    return Math.round((valor + Number.EPSILON * Math.max(1, Math.abs(valor))) * 100) / 100;

  }

  recalcularTotales(): void {

    // 1. Subtotal bruto.

    this.subtotal = this.detallesActuales.reduce(

      (sum: number, item: DetalleFactura) =>

        sum + (item.precioUnitario * item.cantidad),

      0

    );


    // Servicios especiales: importes adicionales de la línea.
    // No heredan el descuento individual del artículo.
    this.subtotalServicios = this.detallesActuales.reduce((sum, item) =>
      sum + item.serviciosEspeciales.reduce((total, servicio) => total + servicio.subtotal, 0), 0);
    this.subtotal += this.subtotalServicios;

    // 2. Descuentos individuales.

    this.montoDescuentoTotal = this.detallesActuales.reduce(

      (sum: number, item: DetalleFactura) => {

        const descUnitario =
          item.precioUnitario * (item.descuento / 100);

        return sum + (descUnitario * item.cantidad);

      },

      0

    );


    // 3. Base despues de descuentos individuales.

    const baseParcial =
      this.subtotal - this.montoDescuentoTotal;


    // 4. Descuento por pronto pago.

    if (this.aplicaProntoPago) {

      this.montoProntoPago =
        baseParcial * (this.porcentajeProntoPago / 100);

    } else {

      this.montoProntoPago = 0;

    }


    // 5. Base imponible.

    const baseImponible =
      baseParcial - this.montoProntoPago;


    // 6. Calcular IVA.

    this.montoIva = this.redondearImporte(
      baseImponible * (this.porcentajeIva / 100)
    );


    // 7. Calcular total.

    this.total = this.redondearImporte(
      baseImponible + this.montoIva
    );


    // 8. Actualizar la interfaz.

    this.cdr.markForCheck();

  }


  // ==========================================================
  // GUARDAR FACTURA
  // ==========================================================

  guardarFactura(): void {

    // Evitar una doble emisión mientras la solicitud esté en curso.
    if (this.guardandoFactura) return;

    // 1. Validar formulario.

    if (this.facturaForm.invalid) {

      this.facturaForm.markAllAsTouched();

      alert('Por favor seleccione un cliente válido de la lista.');

      return;

    }


    // 2. Validar que existan articulos.

    if (this.detallesActuales.length === 0) {

      alert('Debe agregar al menos un artículo a la factura.');

      return;

    }


    // 3. Recuperar cliente.

    const clienteIdSeleccionado =
      Number(this.facturaForm.value.clienteId);

    const cliente = this.listaClientes.find(

      (c: Persona) => Number(c.id) === clienteIdSeleccionado

    );

    if (!cliente) {

      alert('No se pudo recuperar el cliente seleccionado.');

      return;

    }


    // 4. Recalcular importes antes de guardar.

    this.recalcularTotales();


    // 5. Determinar estado de la factura.

    const estadoFactura = this.aplicaProntoPago

      ? ('PAGADA' as const)

      : ('PENDIENTE' as const);


    // 6. Construir la estructura para FacturaDTO.

    const nuevaFactura = {

      numeroFactura:
        this.facturaService.generarNumeroFactura(),

      fechaEmision: new Date(),

      clienteId: clienteIdSeleccionado,

      cliente,

      detalles: this.detallesActuales.map(item => ({

        articuloId: item.articulo.id,

        descripcionPersonalizada: item.articulo.descripcion,

        cantidad: item.cantidad,

        precioUnitario: item.precioUnitario,

        descuento: item.descuento,

        subtotal: item.subtotal,

        serviciosEspeciales: item.serviciosEspeciales.map(servicio => ({
          servicioAdicionalId: servicio.servicio.id!,
          cantidad: servicio.cantidad,
          precioUnitario: servicio.precioUnitario
        }))

      })),

      subtotal: this.subtotal,

      montoDescuentoTotal: this.montoDescuentoTotal,

      servicioUrgente: this.servicioUrgente,

      aplicaProntoPago: Boolean(this.aplicaProntoPago),

      porcentajeProntoPago:
        this.aplicaProntoPago
          ? this.porcentajeProntoPago
          : 0,

      montoProntoPago:
        this.aplicaProntoPago
          ? this.montoProntoPago
          : 0,

      montoIva: this.montoIva,

      total: this.total,

      estado: estadoFactura

    };


    // 7. Guardar la factura en el backend.

    this.guardandoFactura = true;
    this.cdr.markForCheck();
    this.facturaService.addFactura(nuevaFactura as any).subscribe({

      next: () => {

        this.guardandoFactura = false;
        alert('✅ Factura guardada en la base de datos exitosamente.');

        this.limpiarFormulario();

        this.cdr.markForCheck();

      },

      error: (err: any) => {

        this.guardandoFactura = false;
        this.cdr.markForCheck();
        console.error('Error al guardar factura:', err);

        if (err.status === 409) {
          alert('La tarifa de un servicio ha cambiado. Consulte el catálogo actualizado antes de emitir la factura.');
        } else {
          alert(
            `Error al guardar factura: ${err.error?.message || err.error?.detail || err.message}`
          );
        }

      }

    });

  }


  // ==========================================================
  // LIMPIAR FORMULARIO
  // ==========================================================

  limpiarFormulario(): void {

    // 1. Reiniciar cabecera.

    this.facturaForm.reset({

      numeroFactura:
        this.facturaService.generarNumeroFactura(),

      clienteId: ''

    });


    // 2. Reiniciar clientes.

    this.textoBusquedaCliente = '';

    this.clientesFiltrados = [...this.listaClientes];


    // 3. Reiniciar articulos.

    this.textoBusquedaArticulo = '';

    this.articulosFiltrados = [...this.listaArticulos];

    this.detallesActuales = [];
    this.cerrarServiciosEspeciales();

    this.articuloSeleccionadoId = null;

    this.descripcionLinea = '';

    this.cantidadArticulo = 1;

    this.descuentoLinea = 0;


    // 4. Reiniciar modalidad de servicio y pronto pago.

    this.servicioUrgente = false;

    this.aplicaProntoPago = false;

    this.montoProntoPago = 0;


    // 5. Recalcular importes.

    this.recalcularTotales();


    // 6. Actualizar interfaz.

    this.cdr.markForCheck();


    // 7. Regresar al campo cliente.

    this.campoFocusInput?.nativeElement?.focus();

  }


  // ==========================================================
  // ANULAR FACTURA
  // ==========================================================

  alternarDetalleFactura(id: number): void {
    this.facturaDetalleId = this.facturaDetalleId === id ? null : id;
    this.cdr.markForCheck();
  }

  anularFactura(id: number): void {

    if (confirm('¿Desea anular esta factura?')) {

      this.facturaService.anularFactura(id).subscribe({

        next: () => {

          console.log('✅ Factura anulada correctamente');

          this.cdr.markForCheck();

        },

        error: (err: any) => {

          console.error('Error al anular factura:', err);

          alert(
            `Error al anular la factura: ${err.error?.message || err.message}`
          );

        }

      });

    }

  }

}

