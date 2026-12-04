import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { interval, Subscription } from 'rxjs';
import { Actividad } from '../../models/actividad';
import { capacityFrom, occupancyFrom } from '../../models/display-data';
import { UserRole } from '../../models/user-role';
import { AuthenticatedUser, AuthService } from '../../services/auth.service';
import { GymApiService } from '../../services/gym-api.service';

@Component({
  selector: 'app-home',
  imports: [DatePipe, RouterLink, MatButtonModule, MatCardModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit, OnDestroy {
  readonly user: AuthenticatedUser | null;
  readonly role = signal<UserRole>('SOCIO');
  readonly aforo = signal<Record<string, unknown> | null>(null);
  readonly activities = signal<Actividad[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly activitiesError = signal('');

  private aforoTimer?: Subscription;

  constructor(
    private readonly api: GymApiService,
    private readonly auth: AuthService,
  ) {
    this.user = this.auth.currentUser();
    this.role.set(this.user?.role ?? 'SOCIO');
  }

  ngOnInit(): void {
    if (this.role() === 'SOCIO') return;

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

  private loadAforo(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getAforo().subscribe({
      next: (result) => this.aforo.set(result),
      error: (error: unknown) => {
        this.error.set(
          error instanceof HttpErrorResponse
            ? `No se pudo consultar el aforo (${error.status}).`
            : 'No se pudo consultar el aforo.',
        );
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
        this.activitiesError.set(
          error instanceof HttpErrorResponse
            ? `No se pudieron cargar las clases (${error.status}).`
          : 'No se pudieron cargar las clases.',
        );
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
