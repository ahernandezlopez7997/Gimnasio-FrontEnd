import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { Actividad } from '../../models/actividad';
import { asRecord, firstValue, recordsFrom, textValue } from '../../models/display-data';
import { Paginado } from '../../models/paginado';
import { GymApiService } from '../../services/gym-api.service';
import { errorMessage } from '../../utils/error-message';

interface DisplayField {
  label: string;
  value: string;
}

interface DisplayRow {
  title: string;
  detail: string;
  paymentDate?: string;
  status: string;
  finished?: boolean;
}

@Component({
  selector: 'app-perfil',
  imports: [MatButtonModule, MatCardModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class Perfil implements OnInit {
  readonly profile = signal<DisplayField[] | null>(null);
  readonly fees = signal<DisplayRow[] | null>(null);
  readonly feePage = signal(0);
  readonly feeTotalPages = signal(0);
  readonly reservations = signal<DisplayRow[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  private pendingRequests = 0;

  constructor(private readonly api: GymApiService) {}

  ngOnInit(): void {
    this.error.set('');
    this.run(this.api.getMiPerfil(), (data) => this.profile.set(this.profileFields(data)));
    this.loadMyFees(0);
    this.run(
      this.api.getMisReservas().pipe(
        switchMap((data) => {
          if (!this.reservationsNeedActivityLookup(data)) {
            return of(this.reservationRows(data));
          }
          return this.api.getActividades().pipe(
            map((activities) => this.reservationRows(data, activities)),
            catchError((error: unknown) => {
              this.error.set(
                errorMessage(error, 'No se pudieron cargar las fechas de las actividades.'),
              );
              return of(this.reservationRows(data));
            }),
          );
        }),
      ),
      (data) => this.reservations.set(data),
    );
  }

  changeFeePage(direction: -1 | 1): void {
    const nextPage = this.feePage() + direction;
    if (nextPage < 0 || nextPage >= this.feeTotalPages()) return;
    this.loadMyFees(nextPage);
  }

  private loadMyFees(page: number): void {
    this.run(this.api.getMisCuotas(page), (data: Paginado<Record<string, unknown>>) => {
      this.fees.set(this.feeRows(data));
      this.feePage.set(data.number);
      this.feeTotalPages.set(data.totalPages);
    });
  }

  private profileFields(value: unknown): DisplayField[] {
    const record = asRecord(value);
    const user = asRecord(firstValue(record, 'usuario', 'user'));
    const plan = asRecord(firstValue(record, 'plan'));
    const name = [
      textValue(firstValue(record, 'nombre') ?? firstValue(user, 'nombre'), ''),
      textValue(firstValue(record, 'apellidos') ?? firstValue(user, 'apellidos'), ''),
    ]
      .filter(Boolean)
      .join(' ');
    const fields: DisplayField[] = [
      { label: 'Nombre', value: name || textValue(firstValue(user, 'username', 'email')) },
      { label: 'DNI', value: textValue(firstValue(record, 'dni')) },
      {
        label: 'Correo electrónico',
        value: textValue(firstValue(user, 'email') ?? firstValue(record, 'email')),
      },
      { label: 'Teléfono', value: textValue(firstValue(record, 'telefono', 'phone')) },
      { label: 'Matrícula', value: textValue(firstValue(record, 'matricula')) },
      {
        label: 'Plan',
        value: textValue(
          firstValue(plan, 'nombre') ??
            firstValue(record, 'plan', 'nombrePlan', 'planNombre'),
        ),
      },
      {
        label: 'Estado',
        value: this.activeStatus(firstValue(record, 'estado', 'activo')),
      },
    ];
    return fields.filter((field) => field.value !== '—');
  }

  private feeRows(value: unknown): DisplayRow[] {
    return recordsFrom(value).map((record) => {
      const paymentDate = firstValue(record, 'fechaPago');
      const status = firstValue(record, 'estado', 'pagada', 'pagado', 'status');
      return {
        title:
          this.formatDate(firstValue(record, 'fecha')) || this.period(record),
        detail:
          this.money(firstValue(record, 'importe', 'monto', 'total', 'precio')) ||
          'Cuota del socio',
        paymentDate: paymentDate ? `Dia de pago: ${this.formatDate(paymentDate)}` : '',
        status:
          typeof status === 'boolean' ? (status ? 'Pagada' : 'Pendiente') : textValue(status),
      };
    });
  }

  private reservationRows(value: unknown, activities: Actividad[] = []): DisplayRow[] {
    const activitiesById = new Map(activities.map((activity) => [activity.id, activity]));
    return recordsFrom(value).map((record) => {
      const rawActivity = firstValue(record, 'actividad', 'actividadDirigida', 'clase');
      const activity = asRecord(rawActivity);
      const idValue =
        firstValue(activity, 'id', 'idActividad', 'actividadId', 'id_actividad', 'actividad_id') ??
        firstValue(record, 'idActividad', 'actividadId', 'id_actividad', 'actividad_id');
      const id = typeof idValue === 'number' ? idValue : Number(idValue);
      const activityDetails =
        Number.isInteger(id) && id > 0 ? activitiesById.get(id) : undefined;
      const activityDate =
        firstValue(
          activity,
          'fechaHora',
          'fechaHoraInicio',
          'fecha_hora',
          'fecha_hora_inicio',
          'fecha',
        ) ??
        firstValue(
          record,
          'fechaHoraActividad',
          'fecha_hora_actividad',
          'fechaActividad',
          'fechaHora',
          'fecha_hora',
        ) ??
        activityDetails?.fechaHora;
      const timestamp = Date.parse(textValue(activityDate, ''));
      const finished = Number.isFinite(timestamp) && timestamp < Date.now();
      return {
        title: textValue(
          firstValue(activity, 'nombre') ??
            firstValue(record, 'nombreActividad', 'actividadNombre') ??
            activityDetails?.nombre ??
            (typeof rawActivity === 'string' ? rawActivity : undefined),
          'Actividad reservada',
        ),
        detail: textValue(activityDate),
        status: finished ? 'Finalizada' : textValue(firstValue(record, 'estado', 'status'), 'Confirmada'),
        finished,
      };
    });
  }

  private reservationsNeedActivityLookup(value: unknown): boolean {
    return recordsFrom(value).some((record) => {
      const activity = asRecord(firstValue(record, 'actividad', 'actividadDirigida', 'clase'));
      const id =
        firstValue(activity, 'id', 'idActividad', 'actividadId', 'id_actividad', 'actividad_id') ??
        firstValue(record, 'idActividad', 'actividadId', 'id_actividad', 'actividad_id');
      const activityDate =
        firstValue(
          activity,
          'fechaHora',
          'fechaHoraInicio',
          'fecha_hora',
          'fecha_hora_inicio',
          'fecha',
        ) ??
        firstValue(
          record,
          'fechaHoraActividad',
          'fecha_hora_actividad',
          'fechaActividad',
          'fechaHora',
          'fecha_hora',
        );
      return id !== undefined && !textValue(activityDate, '');
    });
  }

  private period(record: Record<string, unknown>): string {
    const month = textValue(firstValue(record, 'mes', 'month'), '');
    const year = textValue(firstValue(record, 'anio', 'año', 'year'), '');
    if (month && year) return `${month}/${year}`;
    return textValue(firstValue(record, 'periodo', 'period'), 'Cuota');
  }

  private formatDate(value: unknown): string {
    const raw = textValue(value, '');
    const dateParts = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
    if (dateParts) return `${dateParts[3]}/${dateParts[2]}/${dateParts[1]}`;

    const date = new Date(raw);
    return raw && !Number.isNaN(date.getTime())
      ? new Intl.DateTimeFormat('es-ES').format(date)
      : raw;
  }

  private activeStatus(value: unknown): string {
    if (typeof value === 'boolean') return value ? 'Activo' : 'Inactivo';
    return textValue(value);
  }

  private money(value: unknown): string {
    const amount =
      typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
    return Number.isFinite(amount)
      ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount)
      : '';
  }

  private run<T>(request: Observable<T>, onSuccess: (data: T) => void): void {
    this.pendingRequests += 1;
    this.loading.set(true);
    request.subscribe({
      next: onSuccess,
      error: (error: unknown) => {
        this.error.set(errorMessage(error, 'No se pudieron cargar tus datos.'));
        this.finishRequest();
      },
      complete: () => this.finishRequest(),
    });
  }

  private finishRequest(): void {
    this.pendingRequests -= 1;
    this.loading.set(this.pendingRequests > 0);
  }
}
