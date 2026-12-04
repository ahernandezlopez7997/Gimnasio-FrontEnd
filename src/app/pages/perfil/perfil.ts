import { HttpErrorResponse } from '@angular/common/http';
import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Observable } from 'rxjs';
import { GymApiService } from '../../services/gym-api.service';

@Component({
  selector: 'app-perfil',
  imports: [JsonPipe, MatButtonModule, MatCardModule],
  templateUrl: './perfil.html',
})
export class Perfil {
  readonly profile = signal<Record<string, unknown> | null>(null);
  readonly fees = signal<unknown>(null);
  readonly reservations = signal<Record<string, unknown>[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private readonly api: GymApiService) {}

  load(kind: 'profile' | 'fees' | 'reservations'): void {
    this.error.set('');
    this.loading.set(true);
    if (kind === 'profile') {
      this.run(this.api.getMiPerfil(), (data) => this.profile.set(data));
    } else if (kind === 'fees') {
      this.run(this.api.getMisCuotas(), (data) => this.fees.set(data));
    } else {
      this.run(this.api.getMisReservas(), (data) => this.reservations.set(data));
    }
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
