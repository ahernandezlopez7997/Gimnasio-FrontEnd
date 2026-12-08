import { HttpErrorResponse } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { asRecord, firstValue, recordsFrom, textValue } from '../../models/display-data';
import { GymApiService } from '../../services/gym-api.service';

interface IncomeRow {
  period: string;
  plan: string;
  amount: string;
}

@Component({
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  selector: 'app-informes',
  styleUrl: './informes.css',
  templateUrl: './informes.html',
})
export class Informes {
  readonly year = signal(String(new Date().getFullYear()));
  readonly report = signal<IncomeRow[] | null>(null);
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
      next: (report) => this.report.set(this.incomeRows(report)),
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

  private incomeRows(value: unknown): IncomeRow[] {
    return recordsFrom(value).map((record) => {
      const plan = asRecord(firstValue(record, 'plan'));
      const amountValue = firstValue(
        record,
        'ingresos',
        'totalIngresos',
        'importe',
        'monto',
        'total',
      );
      const amount =
        typeof amountValue === 'number' || typeof amountValue === 'string'
          ? Number(amountValue)
          : NaN;
      const monthValue = firstValue(record, 'mes', 'month');
      const periodValue = firstValue(record, 'periodo', 'period');
      const month = textValue(monthValue ?? periodValue, '');
      const monthNumber = Number(month);
      const isNumericMonth =
        Number.isInteger(monthNumber) && monthNumber >= 1 && monthNumber <= 12;
      const monthLabel = isNumericMonth
        ? new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(
            new Date(2000, monthNumber - 1, 1),
          )
        : month;
      const monthLabelCapitalized = monthLabel.charAt(0).toUpperCase() +
        monthLabel.slice(1);
      return {
        period:
          month
            ? monthValue !== undefined || isNumericMonth
              ? monthLabelCapitalized
              : month
            : '—',
        plan: textValue(
          firstValue(plan, 'nombre') ?? firstValue(record, 'nombrePlan', 'planNombre'),
        ),
        amount: Number.isFinite(amount)
          ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount)
          : '—',
      };
    });
  }
}
