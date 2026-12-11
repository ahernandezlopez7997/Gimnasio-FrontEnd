import { Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { asRecord, firstValue, recordsFrom, textValue } from '../../models/display-data';
import { Observable } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { GymApiService } from '../../services/gym-api.service';
import { UserRole } from '../../models/user-role';
import { errorMessage } from '../../utils/error-message';

interface FeeRow {
  id: string;
  member: string;
  period: string;
  amount: string;
  status: string;
}

@Component({
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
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
  readonly data = signal<FeeRow[] | null>(null);
  readonly historyPage = signal(0);
  readonly historyTotalPages = signal(0);
  readonly showingHistory = signal(false);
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
    if (period) {
      this.showingHistory.set(false);
      this.run(this.api.getCuotasPendientes(period.month, period.year));
    }
  }

  generate(): void {
    const period = this.selectedPeriod();
    if (period) {
      this.showingHistory.set(false);
      this.run(
        this.api.generarCuotas(period.month, period.year),
        'Generación de cuotas completada.',
      );
    }
  }

  pay(): void {
    const id = Number(this.feeId());
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('Introduce un identificador de cuota válido.');
      return;
    }
    this.showingHistory.set(false);
    this.run(this.api.pagarCuota(id), 'Pago registrado correctamente.');
  }

  history(): void {
    const id = Number(this.memberId());
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('Introduce un identificador de socio válido.');
      return;
    }
    this.historyPage.set(0);
    this.showingHistory.set(true);
    this.loadHistory(id, 0);
  }

  changeHistoryPage(direction: -1 | 1): void {
    const id = Number(this.memberId());
    const nextPage = this.historyPage() + direction;
    if (!Number.isInteger(id) || id < 1 || nextPage < 0 || nextPage >= this.historyTotalPages()) {
      return;
    }
    this.loadHistory(id, nextPage);
  }

  private loadHistory(id: number, page: number): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.api.getCuotasSocio(id, page).subscribe({
      next: (result) => {
        this.data.set(this.feeRows(result));
        this.historyPage.set(result.number);
        this.historyTotalPages.set(result.totalPages);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(errorMessage(error, 'No se pudo cargar el historial del socio.'));
      },
      complete: () => this.loading.set(false),
    });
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
    this.data.set(null);
    request.subscribe({
      next: (data) => {
        if (message) this.success.set(message);
        else this.data.set(this.feeRows(data));
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(errorMessage(error, 'No se pudo completar la petición.'));
      },
      complete: () => this.loading.set(false),
    });
  }

  private feeRows(value: unknown): FeeRow[] {
    return recordsFrom(value).map((record) => {
      const member = asRecord(firstValue(record, 'socio', 'member'));
      const socioName = [
        textValue(firstValue(member, 'nombre'), ''),
        textValue(firstValue(member, 'apellidos'), ''),
      ]
        .filter(Boolean)
        .join(' ');
      const month = textValue(firstValue(record, 'mes', 'month'), '');
      const year = textValue(firstValue(record, 'anio', 'año', 'year'), '');
      const amountValue = firstValue(record, 'importe', 'monto', 'total', 'precio');
      const amount =
        typeof amountValue === 'number' || typeof amountValue === 'string'
          ? Number(amountValue)
          : NaN;
      return {
        id: textValue(firstValue(record, 'idCuota', 'id')),
        member: socioName || textValue(firstValue(record, 'nombreSocio', 'dniSocio', 'idSocio')),
        period:
          month && year
            ? `${month}/${year}`
            : textValue(firstValue(record, 'fecha', 'fechaPago', 'periodo', 'period'), '—'),
        amount: Number.isFinite(amount)
          ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount)
          : '—',
        status: textValue(firstValue(record, 'estado', 'pagada', 'pagado', 'status')),
      };
    });
  }
}
