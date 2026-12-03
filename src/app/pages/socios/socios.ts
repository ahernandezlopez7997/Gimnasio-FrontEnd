import { Component, OnInit, signal } from '@angular/core';
import { Paginado } from '../../models/paginado';
import { GymApiService } from '../../services/gym-api.service';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerInputEvent, MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';

@Component({
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
  ],
  providers: [provideNativeDateAdapter(), { provide: MAT_DATE_LOCALE, useValue: 'es-ES' }],
  selector: 'app-socios',
  styleUrl: './socios.css',
  templateUrl: './socios.html',
})
export class Socios implements OnInit {
  readonly filtroDni = signal('');
  readonly filtroNombre = signal('');
  readonly filtroIdPlan = signal('');
  readonly filtroFechaAlta = signal<Date | null>(null);
  readonly filtroEstado = signal('');
  readonly page = signal(0);
  readonly pageSize = signal(10);
  readonly miembros = signal<Paginado<Record<string, unknown>> | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private readonly api: GymApiService) {}
  ngOnInit(): void {
    this.cargarSocios();
  }

  cargarSocios(): void {
    this.loading.set(true);
    this.error.set('');

    const dni = this.filtroDni().trim();
    const nombre = this.filtroNombre().trim();
    const fechaSeleccionada = this.filtroFechaAlta();
    const fechaAlta = fechaSeleccionada
      ? [
          fechaSeleccionada.getFullYear(),
          String(fechaSeleccionada.getMonth() + 1).padStart(2, '0'),
          String(fechaSeleccionada.getDate()).padStart(2, '0'),
        ].join('-')
      : '';
    const estado = this.filtroEstado();
    const idPlan = this.filtroIdPlan().trim();

    this.api
      .getSocios({
        ...(dni ? { dni } : {}),
        ...(nombre ? { nombre } : {}),
        ...(fechaAlta ? { fechaAlta } : {}),
        ...(estado !== '' ? { estado: estado === 'true' } : {}),
        ...(idPlan ? { idPlan: Number(idPlan) } : {}),
        page: this.page(),
        size: this.pageSize(),
      })
      .subscribe({
        next: (respuesta) => this.miembros.set(respuesta),
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(
            error instanceof HttpErrorResponse
              ? `No se pudieron cargar los socios (${error.status})`
              : 'No se pudieron cargar los socios',
          );
        },
        complete: () => this.loading.set(false),
      });
  }
  cambiarPagina(direccion: -1 | 1): void {
    const totalPaginas = this.miembros()?.totalPages ?? 0;
    const paginaSiguiente = this.page() + direccion;

    if (paginaSiguiente < 0 || paginaSiguiente >= totalPaginas) {
      return;
    }

    this.page.set(paginaSiguiente);
    this.cargarSocios();
  }
  actualizarFiltro(
    campo: 'filtroDni' | 'filtroNombre' | 'filtroIdPlan' | 'filtroEstado',
    event: Event,
  ): void {
    this[campo].set((event.target as HTMLInputElement).value);
  }
  actualizarFechaAlta(event: MatDatepickerInputEvent<Date>): void {
    this.filtroFechaAlta.set(event.value);
  }
  nombreCompleto(socio: Record<string, unknown>): string {
    const usuario = socio['usuario'];
    const datosUsuario: Record<string, unknown> =
      typeof usuario === 'object' && usuario !== null
        ? (usuario as Record<string, unknown>)
        : {};

    const nombreValor = socio['nombre'] ?? datosUsuario['nombre'];
    const apellidosValor = socio['apellidos'] ?? datosUsuario['apellidos'];
    const nombre = typeof nombreValor === 'string'
      ? nombreValor.trim()
      : '';
    const apellidos = typeof apellidosValor === 'string'
      ? apellidosValor.trim()
      : '';

    return [nombre, apellidos].filter(Boolean).join(' ') || '—';
  }
  aplicarFiltros(): void {
    this.page.set(0);
    this.cargarSocios();
  }
  reiniciarFiltros(): void {
    this.filtroDni.set('');
    this.filtroNombre.set('');
    this.filtroIdPlan.set('');
    this.filtroFechaAlta.set(null);
    this.filtroEstado.set('');
    this.page.set(0);
    this.cargarSocios();
  }
}
