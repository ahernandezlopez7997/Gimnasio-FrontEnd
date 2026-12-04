import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Actividad } from '../../models/actividad';
import { AuthService } from '../../services/auth.service';
import { GymApiService } from '../../services/gym-api.service';
import { UserRole } from '../../models/user-role';

@Component({
  imports: [DatePipe, MatButtonModule, MatCardModule],
  selector: 'app-actividades',
  styleUrl: './actividades.css',
  templateUrl: './actividades.html',
})
export class Actividades implements OnInit {
  readonly activities = signal<Actividad[]>([]);
  readonly role: UserRole | undefined;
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
    this.loadActivities();
  }

  loadActivities(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getActividades().subscribe({
      next: (activities) => this.activities.set(activities),
      error: (error: unknown) => this.fail(error),
      complete: () => this.loading.set(false),
    });
  }

  reserve(activity: Actividad): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.api.reservarActividad(activity.id).subscribe({
      next: () => this.success.set('Reserva realizada correctamente.'),
      error: (error: unknown) => this.fail(error),
      complete: () => {
        this.loading.set(false);
        this.loadActivities();
      },
    });
  }

  private fail(error: unknown): void {
    this.loading.set(false);
    this.error.set(
      error instanceof HttpErrorResponse
        ? `No se pudo completar la operación (${error.status}).`
        : 'No se pudo completar la operación.',
    );
  }
}
