import { HttpErrorResponse } from '@angular/common/http';
import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable } from 'rxjs';
import { GymApiService } from '../../services/gym-api.service';

@Component({
  selector: 'app-perfil',
  imports: [
    JsonPipe,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './perfil.html',
})
export class Perfil {
  readonly memberId = signal('');
  readonly profile = signal<Record<string, unknown> | null>(null);
  readonly fees = signal<unknown>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private readonly api: GymApiService) {}

  setMemberId(event: Event): void {
    this.memberId.set((event.target as HTMLInputElement).value);
  }

  load(kind: 'profile' | 'fees'): void {
    const id = Number(this.memberId());
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('Introduce tu identificador de socio.');
      return;
    }
    this.error.set('');
    this.loading.set(true);
    if (kind === 'profile') {
      this.run(this.api.getSocio(id), (data) => this.profile.set(data));
    } else {
      this.run(this.api.getCuotasSocio(id), (data) => this.fees.set(data));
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
