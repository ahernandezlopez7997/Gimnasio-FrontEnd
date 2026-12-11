import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { DatePipe } from '@angular/common';
import { catchError, interval, map, of, Subscription, switchMap } from 'rxjs';
import { Actividad } from '../../models/actividad';
import {
  asRecord,
  capacityFrom,
  firstValue,
  occupancyFrom,
  recordsFrom,
  textValue,
} from '../../models/display-data';
import { UserRole } from '../../models/user-role';
import { AuthenticatedUser, AuthService } from '../../services/auth.service';
import { GymApiService } from '../../services/gym-api.service';
import { errorMessage } from '../../utils/error-message';

interface ReservedActivity {
  id: number | null;
  nombre: string;
  fechaHora: string;
  sala: string;
  estado: string;
}

@Component({
  selector: 'app-home',
  imports: [DatePipe, MatCardModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit, OnDestroy {
  readonly user: AuthenticatedUser | null;
  readonly role = signal<UserRole>('SOCIO');
  readonly aforo = signal<Record<string, unknown> | null>(null);
  readonly activities = signal<Actividad[]>([]);
  readonly reservations = signal<ReservedActivity[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly activitiesError = signal('');
  readonly reservationsLoading = signal(false);
  readonly reservationsError = signal('');

  private aforoTimer?: Subscription;

  constructor(
    private readonly api: GymApiService,
    private readonly auth: AuthService,
  ) {
    this.user = this.auth.currentUser();
    this.role.set(this.user?.role ?? 'SOCIO');
  }

  ngOnInit(): void {
    if (this.role() === 'SOCIO') {
      this.loadReservations();
      return;
    }

    this.loadAforo();
    this.loadActivities();
    this.aforoTimer = interval(30_000).subscribe(() => this.loadAforo());
  }

  ngOnDestroy(): void {
    this.aforoTimer?.unsubscribe();
  }

  occupancyCount(): number | null {
    return occupancyFrom(this.aforo());
  }

  capacityCount(): number {
    return capacityFrom(this.aforo());
  }

  availableSpots(): number | null {
    const current = this.occupancyCount();
    return current === null ? null : Math.max(0, this.capacityCount() - current);
  }

  occupancyPercent(): number {
    const current = this.occupancyCount();
    const capacity = this.capacityCount();
    return current === null || capacity <= 0
      ? 0
      : Math.min(100, Math.round((current / capacity) * 100));
  }

  todayActivities(): Actividad[] {
    const today = new Date();
    return this.activities().filter((activity) => {
      const date = new Date(activity.fechaHora);
      return !Number.isNaN(date.getTime()) && date.toDateString() === today.toDateString();
    });
  }

  todayUpcomingReservations(): ReservedActivity[] {
    const now = Date.now();
    return this.reservationsForToday()
      .filter(({ timestamp }) => timestamp >= now)
      .sort((first, second) => first.timestamp - second.timestamp)
      .map(({ reservation }) => reservation);
  }

  todayFinishedActivities(): ReservedActivity[] {
    const now = Date.now();
    return this.reservationsForToday()
      .filter(({ timestamp }) => timestamp < now)
      .sort((first, second) => first.timestamp - second.timestamp)
      .map(({ reservation }) => reservation);
  }

  private reservationsForToday(): { reservation: ReservedActivity; timestamp: number }[] {
    const today = new Date().toDateString();
    return this.reservations()
      .map((reservation) => ({ reservation, timestamp: Date.parse(reservation.fechaHora) }))
      .filter(
        ({ timestamp }) =>
          Number.isFinite(timestamp) && new Date(timestamp).toDateString() === today,
      );
  }

  private loadReservations(): void {
    this.reservationsLoading.set(true);
    this.reservationsError.set('');
    this.api.getMisReservas().pipe(
      switchMap((value) => {
        const reservations = this.reservedActivitiesFrom(value);
        const needsActivityDetails = reservations.some(
          (reservation) =>
            reservation.id !== null &&
            (!reservation.nombre || !reservation.fechaHora || !reservation.sala),
        );
        if (!needsActivityDetails) return of(reservations);

        return this.api.getActividades().pipe(
          map((activities) => this.resolveActivityDetails(reservations, activities)),
          catchError((error: unknown) => {
            this.reservationsError.set(
              errorMessage(error, 'No se pudieron cargar los nombres de las actividades.'),
            );
            return of(this.reservationsWithFallbackNames(reservations));
          }),
        );
      }),
    ).subscribe({
      next: (reservations) => this.reservations.set(reservations),
      error: (error: unknown) => {
        this.reservationsError.set(
          errorMessage(error, 'No se pudieron cargar tus actividades reservadas.'),
        );
        this.reservationsLoading.set(false);
      },
      complete: () => this.reservationsLoading.set(false),
    });
  }

  private reservedActivitiesFrom(value: unknown): ReservedActivity[] {
    const response = asRecord(value);
    const reservationList = firstValue(response, 'reservas', 'misReservas');
    const reservationSource = reservationList ?? value;
    const reservations = recordsFrom(reservationSource);
    if (
      reservations.length === 0 &&
      firstValue(
        asRecord(reservationSource),
        'actividad',
        'actividadDirigida',
        'clase',
        'nombreActividad',
        'actividadNombre',
        'fechaHoraActividad',
        'fecha_hora_actividad',
        'idActividad',
        'actividadId',
        'actividad_id',
        'id_actividad',
      ) !== undefined
    ) {
      reservations.push(asRecord(reservationSource));
    }

    return reservations.map((reservation) => {
      const rawActivity = firstValue(reservation, 'actividad', 'actividadDirigida', 'clase');
      const activity = asRecord(rawActivity);
      const rawId =
        (typeof rawActivity === 'number' ? rawActivity : undefined) ??
        firstValue(activity, 'id', 'idActividad', 'actividadId', 'id_actividad', 'actividad_id') ??
        firstValue(reservation, 'idActividad', 'actividadId', 'id_actividad', 'actividad_id');
      const id = typeof rawId === 'number' ? rawId : Number(rawId);
      const rawDate =
        firstValue(
          activity,
          'fechaHora',
          'fechaHoraInicio',
          'fecha_hora',
          'fecha_hora_inicio',
          'fecha',
        ) ??
        firstValue(
          reservation,
          'fechaHoraActividad',
          'fecha_hora_actividad',
          'fechaActividad',
          'fechaHora',
          'fecha_hora',
        );
      const rawTime =
        firstValue(activity, 'horaInicio', 'hora_inicio', 'hora') ??
        firstValue(reservation, 'horaInicio', 'hora');
      const fechaHora = this.dateTimeText(rawDate, rawTime);
      return {
        id: Number.isInteger(id) && id > 0 ? id : null,
        nombre: textValue(
          firstValue(activity, 'nombre', 'nombreActividad') ??
            (typeof rawActivity === 'string' ? rawActivity : undefined) ??
            firstValue(
              reservation,
              'nombreActividad',
              'actividadNombre',
              'nombre_actividad',
              'nombre',
            ),
          '',
        ),
        fechaHora,
        sala: textValue(firstValue(activity, 'sala') ?? firstValue(reservation, 'sala'), ''),
        estado: textValue(firstValue(reservation, 'estado', 'status'), 'Confirmada'),
      };
    });
  }

  private resolveActivityDetails(
    reservations: ReservedActivity[],
    activities: Actividad[],
  ): ReservedActivity[] {
    const activitiesById = new Map(activities.map((activity) => [activity.id, activity]));
    return this.reservationsWithFallbackNames(reservations.map((reservation) => {
      const activity = reservation.id === null ? undefined : activitiesById.get(reservation.id);
      return {
        ...reservation,
        nombre: reservation.nombre || activity?.nombre || '',
        fechaHora: reservation.fechaHora || activity?.fechaHora || '',
        sala: reservation.sala || (activity ? String(activity.sala) : ''),
      };
    }));
  }

  private reservationsWithFallbackNames(reservations: ReservedActivity[]): ReservedActivity[] {
    return reservations.map((reservation) => ({
      ...reservation,
      nombre: reservation.nombre || (reservation.id ? `Actividad #${reservation.id}` : 'Actividad reservada'),
    }));
  }

  private dateTimeText(date: unknown, time: unknown): string {
    const dateText = textValue(date, '');
    if (!dateText) return '';
    const timeText = textValue(time, '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateText) && timeText) {
      return `${dateText}T${timeText}`;
    }
    return dateText;
  }

  private loadAforo(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getAforo().subscribe({
      next: (result) => this.aforo.set(result),
      error: (error: unknown) => {
        this.error.set(errorMessage(error, 'No se pudo consultar el aforo.'));
        this.loading.set(false);
      },
      complete: () => this.loading.set(false),
    });
  }

  private loadActivities(): void {
    this.activitiesError.set('');
    this.api.getActividades(this.localDate(new Date())).subscribe({
      next: (activities) => this.activities.set(activities),
      error: (error: unknown) => {
        this.activitiesError.set(errorMessage(error, 'No se pudieron cargar las clases.'));
      },
    });
  }

  private localDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
