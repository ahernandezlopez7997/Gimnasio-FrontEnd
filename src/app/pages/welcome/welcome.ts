import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Actividad } from '../../models/actividad';
import { Plan } from '../../models/plan';
import { GymApiService } from '../../services/gym-api.service';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PiePagina } from '../../components/pie-pagina/pie-pagina';

@Component({
  imports: [CommonModule, RouterLink, PiePagina],
  selector: 'app-welcome',
  styleUrl: './welcome.css',
  templateUrl: './welcome.html',
})
export class Welcome implements OnInit {
  protected readonly plans = signal<Plan[]>([]);
  protected readonly activities = signal<Actividad[]>([]);
  protected readonly error = signal('');
  protected readonly loading = signal(true);

  constructor(private readonly api: GymApiService) {}

  // Planes y actividades son públicos, así que se pueden consultar sin sesión.
  ngOnInit(): void {
    this.loading.set(true);
    forkJoin({ plans: this.api.getPlanes(), activities: this.api.getActividades() }).subscribe({
      next: ({ plans, activities }) => {
        this.plans.set(plans);
        this.activities.set(activities);
      },
      error: () => {
        this.error.set(
          'No se pudieron cargar los datos públicos. Comprueba que el backend esté disponible.',
        );
        this.loading.set(false);
      },
      complete: () => this.loading.set(false),
    });
  }
}
