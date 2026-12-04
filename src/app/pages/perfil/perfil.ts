import { HttpErrorResponse } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Observable } from 'rxjs';
import { asRecord, firstValue, recordsFrom, textValue } from '../../models/display-data';
import { GymApiService } from '../../services/gym-api.service';

interface DisplayField {
  label: string;
  value: string;
}

interface DisplayRow {
  title: string;
  detail: string;
  status: string;
}

@Component({
  selector: 'app-perfil',
  imports: [MatButtonModule, MatCardModule],
  templateUrl: './perfil.html',
})
export class Perfil {
  readonly profile = signal<DisplayField[] | null>(null);
  readonly fees = signal<DisplayRow[] | null>(null);
  readonly reservations = signal<DisplayRow[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private readonly api: GymApiService) {}

  load(kind: 'profile' | 'fees' | 'reservations'): void {
    this.error.set('');
    this.loading.set(true);
    if (kind === 'profile') {
      this.run(this.api.getMiPerfil(), (data) => this.profile.set(this.profileFields(data)));
    } else if (kind === 'fees') {
      this.run(this.api.getMisCuotas(), (data) => this.fees.set(this.feeRows(data)));
    } else {
      this.run(this.api.getMisReservas(), (data) =>
        this.reservations.set(this.reservationRows(data)),
      );
    }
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
          firstValue(plan, 'nombre') ?? firstValue(record, 'nombrePlan', 'planNombre'),
        ),
      },
      { label: 'Estado', value: textValue(firstValue(record, 'estado', 'activo')) },
    ];
    return fields.filter((field) => field.value !== '—');
  }

  private feeRows(value: unknown): DisplayRow[] {
    return recordsFrom(value).map((record) => ({
      title: this.period(record),
      detail:
        [
          this.money(firstValue(record, 'importe', 'monto', 'total', 'precio')),
          textValue(firstValue(record, 'fechaVencimiento', 'fecha', 'fechaPago'), ''),
        ]
          .filter(Boolean)
          .join(' · ') || 'Cuota del socio',
      status: textValue(firstValue(record, 'estado', 'pagada', 'pagado', 'status')),
    }));
  }

  private reservationRows(value: unknown): DisplayRow[] {
    return recordsFrom(value).map((record) => {
      const activity = asRecord(firstValue(record, 'actividad'));
      return {
        title: textValue(
          firstValue(activity, 'nombre') ??
            firstValue(record, 'nombreActividad', 'actividadNombre'),
          'Actividad reservada',
        ),
        detail: textValue(
          firstValue(record, 'fechaHora', 'fecha', 'fechaReserva') ??
            firstValue(activity, 'fechaHora'),
        ),
        status: textValue(firstValue(record, 'estado', 'status'), 'Confirmada'),
      };
    });
  }

  private period(record: Record<string, unknown>): string {
    const month = textValue(firstValue(record, 'mes', 'month'), '');
    const year = textValue(firstValue(record, 'anio', 'año', 'year'), '');
    if (month && year) return `${month}/${year}`;
    return textValue(firstValue(record, 'periodo', 'period'), 'Cuota');
  }

  private money(value: unknown): string {
    const amount =
      typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
    return Number.isFinite(amount)
      ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount)
      : '';
  }

  private run<T>(request: Observable<T>, onSuccess: (data: T) => void): void {
    request.subscribe({
      next: onSuccess,
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(
          error instanceof HttpErrorResponse
            ? `No se pudieron cargar tus datos (${error.status}).`
            : 'No se pudieron cargar tus datos.',
        );
      },
      complete: () => this.loading.set(false),
    });
  }
}
