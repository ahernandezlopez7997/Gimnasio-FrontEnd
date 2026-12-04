import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { capacityFrom, occupancyFrom } from '../../models/display-data';
import { GymApiService } from '../../services/gym-api.service';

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
    if (!dni) {
      this.error.set('Introduce el DNI del socio.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    const request =
      direction === 'entrada' ? this.api.registrarEntrada(dni) : this.api.registrarSalida(dni);
    request.subscribe({
      next: () => this.success.set(`Se ha registrado la ${direction} correctamente.`),
      error: (error: unknown) => this.fail(error),
      complete: () => {
        this.loading.set(false);
        this.loadAforo();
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
