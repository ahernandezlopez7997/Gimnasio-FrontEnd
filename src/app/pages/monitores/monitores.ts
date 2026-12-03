import { HttpErrorResponse } from '@angular/common/http';
import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { GymApiService } from '../../services/gym-api.service';

@Component({
  imports: [
    JsonPipe,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  selector: 'app-monitores',
  styleUrl: './monitores.css',
  templateUrl: './monitores.html',
})
export class Monitores {
  readonly year = signal(String(new Date().getFullYear()));
  readonly report = signal<Record<string, unknown>[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private readonly api: GymApiService) {}

  setYear(event: Event): void {
    this.year.set((event.target as HTMLInputElement).value);
  }

  loadReport(): void {
    const year = Number(this.year());
    if (!Number.isInteger(year) || year < 2000) {
      this.error.set('Introduce un año válido.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.api.getIngresos(year).subscribe({
      next: (report) => this.report.set(report),
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(
          error instanceof HttpErrorResponse
            ? `No se pudo cargar el informe (${error.status}).`
            : 'No se pudo cargar el informe.',
        );
      },
      complete: () => this.loading.set(false),
    });
  }
}
