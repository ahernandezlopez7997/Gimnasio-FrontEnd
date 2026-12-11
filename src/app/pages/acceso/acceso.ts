import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { capacityFrom, occupancyFrom } from '../../models/display-data';
import { GymApiService } from '../../services/gym-api.service';
import { errorMessage } from '../../utils/error-message';

type EntryDecision = {
  state: 'allowed' | 'denied' | 'unknown';
  message: string;
};

const denialMessages: Record<string, string> = {
  AFORO_COMPLETO: 'No se permite la entrada: el aforo está completo.',
  CUOTA_PENDIENTE: 'No se permite la entrada: el socio tiene una cuota pendiente.',
  INACTIVO: 'No se permite la entrada: el socio está inactivo.',
  SOCIO_INACTIVO: 'No se permite la entrada: el socio está inactivo.',
  YA_DENTRO: 'No se permite la entrada: el socio ya está dentro del gimnasio.',
};

@Component({
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  selector: 'app-acceso',
  styleUrl: './acceso.css',
  templateUrl: './acceso.html',
})
export class Acceso implements OnInit {
  readonly dni = signal('');
  readonly aforo = signal<Record<string, unknown> | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly entryDecision = signal<EntryDecision | null>(null);

  occupancyCount(): number | null {
    return occupancyFrom(this.aforo());
  }

  capacityCount(): number {
    return capacityFrom(this.aforo());
  }

  occupancyPercent(): number {
    const current = this.occupancyCount();
    const capacity = this.capacityCount();
    return current === null || capacity <= 0
      ? 0
      : Math.min(100, Math.round((current / capacity) * 100));
  }

  constructor(private readonly api: GymApiService) {}

  ngOnInit(): void {
    this.loadAforo();
  }

  setDni(event: Event): void {
    this.dni.set((event.target as HTMLInputElement).value);
    this.entryDecision.set(null);
    this.error.set('');
    this.success.set('');
  }

  loadAforo(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getAforo().subscribe({
      next: (value) => this.aforo.set(value),
      error: (error: unknown) => this.fail(error),
      complete: () => this.loading.set(false),
    });
  }

  register(direction: 'entrada' | 'salida'): void {
    const dni = this.dni().trim();
    this.entryDecision.set(null);
    this.error.set('');
    this.success.set('');
    if (!dni) {
      this.error.set('Introduce el DNI del socio.');
      return;
    }
    this.loading.set(true);
    const request =
      direction === 'entrada' ? this.api.registrarEntrada(dni) : this.api.registrarSalida(dni);
    request.subscribe({
      next: (response) => {
        if (direction === 'entrada') {
          this.entryDecision.set(this.decisionFrom(response));
        } else {
          this.success.set('Se ha registrado la salida correctamente.');
        }
      },
      error: (error: unknown) => {
        if (direction === 'entrada' && this.showDeniedResponse(error)) return;
        this.fail(error);
      },
      complete: () => {
        this.loading.set(false);
        this.loadAforo();
      },
    });
  }

  private decisionFrom(response: Record<string, unknown>): EntryDecision {
    const rawDecision =
      response['resultado'] ??
      response['resultadoAcceso'] ??
      response['estadoAcceso'] ??
      response['estado'] ??
      response['permitido'] ??
      response['accesoPermitido'] ??
      response['permiso'];
    const decision = typeof rawDecision === 'string' ? rawDecision.trim().toUpperCase() : rawDecision;
    const rawReason =
      response['motivo'] ??
      response['motivoDenegacion'] ??
      response['razon'] ??
      response['reason'] ??
      response['detail'] ??
      response['mensaje'];
    const message = this.reasonMessage(rawReason);

    if (decision === true || decision === 'PERMITIDO' || decision === 'AUTORIZADO') {
      return { state: 'allowed', message: message || 'El socio puede entrar.' };
    }
    if (decision === false || decision === 'DENEGADO' || decision === 'DENEGADA') {
      return {
        state: 'denied',
        message: message || 'El acceso ha sido denegado; el servidor no indicó el motivo.',
      };
    }
    const denialMessage = this.knownDenialMessage(decision);
    if (denialMessage) {
      return { state: 'denied', message: denialMessage };
    }
    return {
      state: 'unknown',
      message: message || 'El servidor no devolvió si el acceso está permitido o denegado.',
    };
  }

  private showDeniedResponse(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse)) return false;
    const body =
      typeof error.error === 'object' && error.error !== null
        ? (error.error as Record<string, unknown>)
        : {};
    const reason =
      body['motivo'] ??
      body['motivoDenegacion'] ??
      body['razon'] ??
      body['reason'] ??
      body['detail'] ??
      body['mensaje'] ??
      error.error;
    const message = this.knownDenialMessage(reason);
    if (!message && error.status !== 422) return false;

    this.entryDecision.set({
      state: 'denied',
      message: message || this.reasonMessage(reason) || errorMessage(error, 'Acceso denegado.'),
    });
    this.loading.set(false);
    return true;
  }

  private reasonMessage(reason: unknown): string {
    if (typeof reason !== 'string') return '';
    const value = reason.trim();
    if (!value) return '';
    return this.knownDenialMessage(value) || value;
  }

  private knownDenialMessage(reason: unknown): string {
    if (typeof reason !== 'string') return '';
    const code = reason.trim().toUpperCase();
    const matchingCode = Object.keys(denialMessages).find((key) => code.includes(key));
    return matchingCode ? denialMessages[matchingCode] : '';
  }

  private fail(error: unknown): void {
    this.loading.set(false);
    this.error.set(errorMessage(error, 'No se pudo completar la operación.'));
  }
}
