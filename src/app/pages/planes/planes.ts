import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { Plan } from '../../models/plan';
import { GymApiService } from '../../services/gym-api.service';
import { errorMessage } from '../../utils/error-message';

@Component({
  imports: [CurrencyPipe, MatCardModule],
  selector: 'app-planes',
  styleUrl: './planes.css',
  templateUrl: './planes.html',
})
export class Planes implements OnInit {
  readonly plans = signal<Plan[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(private readonly api: GymApiService) {}

  ngOnInit(): void {
    this.loading.set(true);
    this.api.getPlanes().subscribe({
      next: (plans) => this.plans.set(plans),
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(errorMessage(error, 'No se pudieron cargar los planes.'));
      },
      complete: () => this.loading.set(false),
    });
  }
}
