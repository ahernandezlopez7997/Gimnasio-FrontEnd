import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Actividad, GymApiService, Plan } from '../../services/gym-api.service';
import { Login } from '../login/login';

@Component({
  imports: [CommonModule, Login],
  selector: 'app-welcome',
  styleUrl: './welcome.css',
  templateUrl: './welcome.html',
})
export class Welcome implements OnInit {
  // Estado de la página pública: alterna entre bienvenida y formulario de acceso.
  protected readonly showingLogin = signal(false);
  protected readonly plans = signal<Plan[]>([]);
  protected readonly activities = signal<Actividad[]>([]);
  protected readonly error = signal('');

  constructor(private readonly api: GymApiService) {}

  // Planes y actividades son públicos, así que se pueden consultar sin sesión.
  ngOnInit(): void {
    this.api.getPlanes().subscribe({
      next: (plans) => this.plans.set(plans),
      error: () => this.error.set('No se pudieron cargar los planes. Comprueba que el backend esté disponible.'),
    });
    this.api.getActividades().subscribe({
      next: (activities) => this.activities.set(activities),
      error: () => this.error.set('No se pudieron cargar las actividades. Comprueba que el backend esté disponible.'),
    });
  }
}
