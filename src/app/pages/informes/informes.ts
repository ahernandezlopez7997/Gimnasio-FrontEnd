import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { asRecord, firstValue, recordsFrom, textValue } from '../../models/display-data';
import { GymApiService } from '../../services/gym-api.service';
import { errorMessage } from '../../utils/error-message';

interface IncomeMonth {
  label: string;
  amount: number;
  amountLabel: string;
  barHeight: number;
}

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
export class Informes implements OnInit {
  readonly year = signal(String(new Date().getFullYear()));
  readonly report = signal<IncomeMonth[] | null>(null);
  readonly detailRows = signal<IncomeRow[]>([]);
  readonly showDetails = signal(false);
  readonly hasIncome = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private readonly api: GymApiService) {}

  ngOnInit(): void {
    this.fetchReport(false);
  }

  setYear(event: Event): void {
    this.year.set((event.target as HTMLInputElement).value);
  }

  loadReport(): void {
    this.fetchReport(true);
  }

  private fetchReport(showDetails: boolean): void {
    const year = Number(this.year());
    if (!Number.isInteger(year) || year < 2000) {
      this.error.set('Introduce un año válido.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.api.getIngresos(year).subscribe({
      next: (report) => {
        const rows = recordsFrom(report);
        this.hasIncome.set(rows.length > 0);
        this.report.set(this.monthlyIncome(rows));
        this.detailRows.set(this.incomeRows(rows));
        this.showDetails.set(showDetails);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(errorMessage(error, 'No se pudo cargar el informe.'));
      },
      complete: () => this.loading.set(false),
    });
  }

  private monthlyIncome(rows: Record<string, unknown>[]): IncomeMonth[] {
    const totals = Array.from({ length: 12 }, () => 0);
    for (const record of rows) {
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
      const monthIndex = this.monthIndex(firstValue(record, 'mes', 'month', 'periodo', 'period'));
      if (monthIndex >= 0 && Number.isFinite(amount)) totals[monthIndex] += amount;
    }

    const maxAmount = Math.max(...totals);
    const currency = new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    });
    return totals.map((amount, index) => ({
      label: new Intl.DateTimeFormat('es-ES', { month: 'short' })
        .format(new Date(2000, index, 1))
        .replace('.', ''),
      amount,
      amountLabel: currency.format(amount),
      barHeight: maxAmount > 0 ? (amount / maxAmount) * 100 : 0,
    }));
  }

  private incomeRows(rows: Record<string, unknown>[]): IncomeRow[] {
    const currency = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
    return rows.map((record) => {
      const plan = asRecord(firstValue(record, 'plan'));
      const monthValue = firstValue(record, 'mes', 'month', 'periodo', 'period');
      const monthIndex = this.monthIndex(monthValue);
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
      return {
        period:
          monthIndex >= 0
            ? new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(
                new Date(2000, monthIndex, 1),
              )
            : textValue(monthValue),
        plan: textValue(
          firstValue(plan, 'nombre') ?? firstValue(record, 'nombrePlan', 'planNombre'),
        ),
        amount: Number.isFinite(amount) ? currency.format(amount) : '—',
      };
    });
  }

  private monthIndex(value: unknown): number {
    const month = textValue(value, '').trim().toLowerCase();
    const numericMonth = Number(month);
    if (Number.isInteger(numericMonth) && numericMonth >= 1 && numericMonth <= 12) {
      return numericMonth - 1;
    }

    const yearMonth = /^\d{4}[-/](\d{1,2})(?:[-/]\d{1,2})?$/.exec(month);
    const monthYear = /^(\d{1,2})[-/]\d{4}$/.exec(month);
    const parsedMonth = Number(yearMonth?.[1] ?? monthYear?.[1]);
    if (Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12) {
      return parsedMonth - 1;
    }

    const normalized = month.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const monthNames = [
      ['enero', 'january', 'jan'],
      ['febrero', 'february', 'feb'],
      ['marzo', 'march', 'mar'],
      ['abril', 'april', 'apr'],
      ['mayo', 'may'],
      ['junio', 'june', 'jun'],
      ['julio', 'july', 'jul'],
      ['agosto', 'august', 'aug'],
      ['septiembre', 'setiembre', 'september', 'sep'],
      ['octubre', 'october', 'oct'],
      ['noviembre', 'november', 'nov'],
      ['diciembre', 'december', 'dec'],
    ];
    return monthNames.findIndex((names) =>
      names.some((name) => normalized === name || normalized.startsWith(`${name} `)),
    );
  }
}
