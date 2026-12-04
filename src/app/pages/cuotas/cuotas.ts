import { HttpErrorResponse } from '@angular/common/http';
import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { GymApiService } from '../../services/gym-api.service';
import { UserRole } from '../../models/user-role';
import { MatButtonToggle } from '@angular/material/button-toggle';

@Component({
  imports: [
    JsonPipe,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonToggle,
  ],
  selector: 'app-cuotas',
  styleUrl: './cuotas.css',
  templateUrl: './cuotas.html',
})
export class Cuotas {
  readonly role: UserRole | undefined;
  readonly month = signal(String(new Date().getMonth() + 1));
  readonly year = signal(String(new Date().getFullYear()));
  readonly memberId = signal('');
  readonly feeId = signal('');
  readonly data = signal<unknown>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  constructor(
    private readonly api: GymApiService,
    auth: AuthService,
  ) {
    this.role = auth.currentUser()?.role;
  }

  update(field: 'month' | 'year' | 'memberId' | 'feeId', event: Event): void {
    this[field].set((event.target as HTMLInputElement).value);
  }

  loadPending(): void {
    const period = this.selectedPeriod();
    if (period) this.run(this.api.getCuotasPendientes(period.month, period.year));
  }

  generate(): void {
    const period = this.selectedPeriod();
    if (period)
      this.run(
        this.api.generarCuotas(period.month, period.year),
        'Generación de cuotas completada.',
      );
  }

  pay(): void {
    const id = Number(this.feeId());
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('Introduce un identificador de cuota válido.');
      return;
    }
    this.run(this.api.pagarCuota(id), 'Pago registrado correctamente.');
  }

  history(): void {
    const id = Number(this.memberId());
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('Introduce un identificador de socio válido.');
      return;
    }
    this.run(this.api.getCuotasSocio(id));
  }

  private selectedPeriod(): { month: number; year: number } | null {
    const month = Number(this.month());
    const year = Number(this.year());
    if (
      Number.isInteger(month) &&
      month >= 1 &&
      month <= 12 &&
      Number.isInteger(year) &&
      year >= 2000
    ) {
      return { month, year };
    }
    this.error.set('Indica un mes entre 1 y 12 y un año válido.');
    return null;
  }

  private run(request: Observable<unknown>, message = ''): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    request.subscribe({
      next: (data) => {
        this.data.set(data);
        if (message) this.success.set(message);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(
          error instanceof HttpErrorResponse
            ? `Error del servidor (${error.status}).`
            : 'No se pudo completar la petición.',
        );
      },
      complete: () => this.loading.set(false),
    });
  }
}
