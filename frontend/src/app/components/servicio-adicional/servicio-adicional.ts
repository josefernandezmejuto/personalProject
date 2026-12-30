import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ServicioAdicional } from '../../models/servicio-adicional.model';
import { ServicioAdicionalService } from '../../services/servicio-adicional.service';

@Component({
  selector: 'app-servicio-adicional',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './servicio-adicional.html',
  styleUrl: './servicio-adicional.css'
})
export class ServicioAdicionalComponent implements OnInit, AfterViewInit {
  // Lista completa (también se utiliza para validar códigos duplicados).
  listaServiciosAdicionales: ServicioAdicional[] = [];
  serviciosAdicionalesFiltrados: ServicioAdicional[] = [];
  busquedaServicioAdicional = '';
  servicioAdicionalForm!: FormGroup;
  editandoId: number | null = null;

  @ViewChild('campoFocus') campoFocusInput!: ElementRef<HTMLInputElement | HTMLSelectElement>;

  constructor(
    private servicioAdicionalService: ServicioAdicionalService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.inicializarFormulario();
    this.cargarServiciosAdicionales();
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.campoFocusInput?.nativeElement?.focus(), 100);
  }

  private resetearFormulario(): void {
    this.editandoId = null;
    this.servicioAdicionalForm.reset({
      codigo: '',
      descripcion: '',
      precioUnitario: 0,
      precioUrgente: 0,
      activo: true
    });
    this.campoFocusInput?.nativeElement?.focus();
    this.cdr.markForCheck();
  }

  inicializarFormulario(): void {
    this.servicioAdicionalForm = this.fb.group({
      codigo: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9\-]+$/), Validators.maxLength(30)]],
      descripcion: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]],
      precioUnitario: [0, [Validators.required, Validators.min(0.01), Validators.max(9999999999.99), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
      precioUrgente: [0, [Validators.required, Validators.min(0.01), Validators.max(9999999999.99), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
      activo: [true]
    });
  }

  cargarServiciosAdicionales(): void {
    this.servicioAdicionalService.getServiciosAdicionales().subscribe({
      next: (serviciosAdicionales) => {
        // Orden natural por código: SER-2 precede a SER-10.
        this.listaServiciosAdicionales = [...serviciosAdicionales].sort((a, b) =>
          a.codigo.localeCompare(b.codigo, 'es', {
            numeric: true,
            sensitivity: 'base'
          })
        );
        this.filtrarServiciosAdicionales();
      },
      error: (err: any) => console.error('❌ Error al cargar catálogo:', err)
    });
  }

  // Búsqueda progresiva por código o descripción, sin distinguir tildes ni mayúsculas.
  alBuscarServicioAdicional(event: Event): void {
    this.busquedaServicioAdicional = (event.target as HTMLInputElement).value;
    this.filtrarServiciosAdicionales();
  }

  limpiarBusquedaServicioAdicional(): void {
    this.busquedaServicioAdicional = '';
    this.filtrarServiciosAdicionales();
  }

  private normalizarBusqueda(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  private filtrarServiciosAdicionales(): void {
    const busqueda = this.normalizarBusqueda(this.busquedaServicioAdicional);

    this.serviciosAdicionalesFiltrados = busqueda
      ? this.listaServiciosAdicionales.filter(servicio =>
          this.normalizarBusqueda(servicio.codigo).includes(busqueda) ||
          this.normalizarBusqueda(servicio.descripcion).includes(busqueda)
        )
      : [...this.listaServiciosAdicionales];

    this.cdr.markForCheck();
  }

  guardarServicioAdicional(): void {
    if (this.servicioAdicionalForm.invalid) {
      this.servicioAdicionalForm.markAllAsTouched();
      alert('Por favor, rellena todos los campos obligatorios o corrige los errores.');
      return;
    }

    const datos: ServicioAdicional = {
      ...this.servicioAdicionalForm.value,
      codigo: this.servicioAdicionalForm.value.codigo.trim().toUpperCase(),
      descripcion: this.servicioAdicionalForm.value.descripcion.trim()
    };
    if (datos.descripcion.length < 3) {
      alert('La descripción debe tener al menos 3 caracteres.');
      return;
    }
    const codigoIngresado = datos.codigo.trim().toUpperCase();

    // 🟢 VALIDACIÓN DE CÓDIGO ÚNICO
    const codigoExiste = this.listaServiciosAdicionales.some((servicio) => {
      const mismoCodigo = servicio.codigo.trim().toUpperCase() === codigoIngresado;
      if (this.editandoId !== null) {
        // En edición, se ignora el servicio adicional que se está editando actualmente
        return mismoCodigo && servicio.id !== this.editandoId;
      }
      return mismoCodigo;
    });

    if (codigoExiste) {
      alert(`El código de servicio adicional "${codigoIngresado}" ya se encuentra registrado. Por favor ingrese uno diferente.`);
      return;
    }

    if (this.editandoId !== null) {
      // Editar / Actualizar (PUT)
      this.servicioAdicionalService.updateServicioAdicional(this.editandoId, datos).subscribe({
        next: (servicioActualizado) => {
          console.log('✅ Servicio adicional actualizado:', servicioActualizado);
          this.cargarServiciosAdicionales();
          this.resetearFormulario();
        },
        error: (err: any) => {
          console.error('❌ Error al actualizar servicio adicional:', err);
          alert(err.status === 409 ? 'El código ya se encuentra registrado.' : 'No se pudo actualizar el servicio adicional. Revise los datos o la conexión.');
        }
      });
    } else {
      // Crear nuevo (POST)
      this.servicioAdicionalService.addServicioAdicional(datos).subscribe({
        next: (nuevoServicio) => {
          console.log('✅ Servicio adicional guardado en la base de datos:', nuevoServicio);
          this.cargarServiciosAdicionales();
          this.resetearFormulario();
        },
        error: (err: any) => {
          console.error('❌ Error al guardar servicio adicional:', err);
          alert(err.status === 409 ? 'El código ya se encuentra registrado.' : 'No se pudo guardar el servicio adicional. Revise los datos o la conexión.');
        }
      });
    }
  }

  limpiarFormulario(): void {
    this.resetearFormulario();
  }

  prepararEditar(servicioAdicional: ServicioAdicional): void {
    this.editandoId = servicioAdicional.id!;
    this.servicioAdicionalForm.patchValue(servicioAdicional);
    this.cdr.markForCheck();
    this.campoFocusInput?.nativeElement?.focus();
  }

  eliminarServicioAdicional(id: number): void {
    if (confirm('¿Estás seguro de que deseas eliminar este servicio adicional?')) {
      this.servicioAdicionalService.deleteServicioAdicional(id).subscribe({
        next: () => {
          console.log('✅ Servicio adicional eliminado correctamente');
          this.cargarServiciosAdicionales();
          this.resetearFormulario();
        },
        error: (err: any) => {
          console.error('❌ Error al eliminar servicio adicional:', err);
          alert(err.status === 409 ? 'El código ya se encuentra registrado.' : 'No se pudo eliminar el servicio adicional. Revise los datos o la conexión.');
        }
      });
    }
  }
}
