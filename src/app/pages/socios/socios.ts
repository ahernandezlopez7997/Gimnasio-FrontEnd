import { Component, OnInit, signal } from '@angular/core';
import { Paginado } from '../../models/paginado';
import { GymApiService } from '../../services/gym-api.service';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDatepickerInputEvent, MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatTableModule } from '@angular/material/table';
import { AuthService } from '../../services/auth.service';
import { UserRole } from '../../models/user-role';
import { errorMessage } from '../../utils/error-message';

@Component({
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatTableModule,
  ],
  providers: [provideNativeDateAdapter(), { provide: MAT_DATE_LOCALE, useValue: 'es-ES' }],
  selector: 'app-socios',
  styleUrl: './socios.css',
  templateUrl: './socios.html',
})
export class Socios implements OnInit {
  readonly filtroDni = signal('');
  readonly filtroNombre = signal('');
  readonly filtroIdPlan = signal<number | null>(null);
  readonly filtroFechaAlta = signal<Date | null>(null);
  readonly filtroEstado = signal('');
  readonly page = signal(0);
  readonly pageSize = signal(10);
  readonly columnasTabla = ['dni', 'nombre', 'telefono', 'matricula', 'estado', 'acciones'];
  readonly miembros = signal<Paginado<Record<string, unknown>> | null>(null);
  readonly role: UserRole | undefined;
  readonly editingId = signal<number | null>(null);
  readonly editEmail = signal('');
  readonly editPhone = signal('');
  readonly editPlate = signal('');
  readonly editPlanId = signal<number | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  constructor(
    private readonly api: GymApiService,
    auth: AuthService,
  ) {
    this.role = auth.currentUser()?.role;
  }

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
    const idPlan = this.filtroIdPlan();

    this.api
      .getSocios({
        ...(dni ? { dni } : {}),
        ...(nombre ? { nombre } : {}),
        ...(fechaAlta ? { fechaAlta } : {}),
        ...(estado !== '' ? { estado: estado === 'true' } : {}),
        ...(idPlan !== null ? { idPlan } : {}),
        page: this.page(),
        size: this.pageSize(),
      })
      .subscribe({
        next: (respuesta) => this.miembros.set(respuesta),
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(errorMessage(error, 'No se pudieron cargar los socios.'));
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
    campo: 'filtroDni' | 'filtroNombre' | 'filtroEstado',
    event: Event,
  ): void {
    this[campo].set((event.target as HTMLInputElement).value);
  }
  actualizarPlanFiltro(idPlan: number | null): void {
    this.filtroIdPlan.set(idPlan);
  }
  actualizarFechaAlta(event: MatDatepickerInputEvent<Date>): void {
    this.filtroFechaAlta.set(event.value);
  }

  editar(socio: Record<string, unknown>): void {
    const id = Number(socio['id']);
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('No se pudo identificar al socio que quieres editar.');
      return;
    }

    const planValue = socio['idPlan'] ?? socio['planId'];
    const directPlanId = Number(planValue);
    const planNombre = socio['plan'];
    const planNombreNormalizado =
      typeof planNombre === 'string'
        ? planNombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        : '';
    const planId =
      Number.isInteger(directPlanId) && directPlanId > 0
        ? directPlanId
        : planNombreNormalizado.includes('basico')
          ? 1
          : planNombreNormalizado.includes('premium')
            ? 2
            : null;
    this.editingId.set(id);
    this.editEmail.set(typeof socio['email'] === 'string' ? socio['email'] : '');
    this.editPhone.set(String(socio['telefono'] ?? ''));
    this.editPlate.set(typeof socio['matricula'] === 'string' ? socio['matricula'] : '');
    this.editPlanId.set(planId);
    this.error.set('');
    this.success.set('');
  }

  actualizarEdicion(
    campo: 'email' | 'telefono' | 'matricula',
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement).value;
    if (campo === 'email') this.editEmail.set(value);
    if (campo === 'telefono') this.editPhone.set(value);
    if (campo === 'matricula') this.editPlate.set(value);
  }

  seleccionarPlan(idPlan: number): void {
    this.editPlanId.set(idPlan);
  }

  cancelarEdicion(): void {
    this.editingId.set(null);
    this.error.set('');
  }

  guardarEdicion(): void {
    const id = this.editingId();
    const email = this.editEmail().trim();
    const telefono = Number(this.editPhone());
    const matricula = this.editPlate().trim().toUpperCase();
    const idPlan = this.editPlanId();

    if (!id) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.error.set('Introduce un correo electrónico válido.');
      return;
    }
    if (!Number.isInteger(telefono) || telefono < 100000000 || telefono > 999999999) {
      this.error.set('Introduce un teléfono de 9 cifras.');
      return;
    }
    if (matricula && !/^\d{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(matricula)) {
      this.error.set('La matrícula debe tener el formato 1234BCD.');
      return;
    }
    if (idPlan === null || !Number.isInteger(idPlan) || idPlan < 1) {
      this.error.set('Selecciona un plan.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.api.modificarSocio(id, { email, telefono, matricula: matricula || null, idPlan }).subscribe({
      next: () => this.success.set('Los datos del socio se han actualizado.'),
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(errorMessage(error, 'No se pudo actualizar el socio.'));
      },
      complete: () => {
        this.editingId.set(null);
        this.loading.set(false);
        this.cargarSocios();
      },
    });
  }

  cambiarEstado(socio: Record<string, unknown>, nuevoEstado: boolean): void {
    const id = Number(socio['id']);
    if (this.role !== 'ADMIN' || !Number.isInteger(id) || id < 1) return;

    const estadoAnterior = socio['estado'] === true;
    socio['estado'] = nuevoEstado;
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.api.cambiarEstadoSocio(id, nuevoEstado).subscribe({
      next: () =>
        this.success.set(nuevoEstado ? 'El socio se ha activado.' : 'El socio se ha desactivado.'),
      error: (error: unknown) => {
        socio['estado'] = estadoAnterior;
        this.loading.set(false);
        this.error.set(errorMessage(error, 'No se pudo cambiar el estado del socio.'));
      },
      complete: () => {
        this.loading.set(false);
        this.cargarSocios();
      },
    });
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
    this.filtroIdPlan.set(null);
    this.filtroFechaAlta.set(null);
    this.filtroEstado.set('');
    this.page.set(0);
    this.cargarSocios();
  }
}
