import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';
import { Plan } from '../../models/plan';
import { GymApiService } from '../../services/gym-api.service';
import { errorMessage } from '../../utils/error-message';

interface CreateMemberForm {
  dni: string;
  telefono: string;
  matricula: string;
  nombre: string;
  apellidos: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  idPlan: number | null;
}

@Component({
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  selector: 'app-registro',
  styleUrl: './registro.css',
  templateUrl: './registro.html',
})
export class Registro implements OnInit {
  readonly plans = signal<Plan[]>([]);
  readonly createForm = signal<CreateMemberForm>({
    dni: '',
    telefono: '',
    matricula: '',
    nombre: '',
    apellidos: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    idPlan: null,
  });
  readonly loading = signal(false);
  readonly loadingPlans = signal(false);
  readonly plansLoadFailed = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  constructor(private readonly api: GymApiService) {}

  ngOnInit(): void {
    this.loadPlans();
  }

  updateCreateForm(
    field: Exclude<keyof CreateMemberForm, 'idPlan'>,
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement).value;
    this.createForm.update((form) => ({ ...form, [field]: value }));
  }

  updateCreatePlan(idPlan: unknown): void {
    this.createForm.update((form) => ({
      ...form,
      idPlan: typeof idPlan === 'number' && Number.isInteger(idPlan) ? idPlan : null,
    }));
  }

  createMember(): void {
    const form = this.createForm();
    if (form.password !== form.confirmPassword) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }
    if (form.idPlan === null || form.idPlan < 1) {
      this.error.set('Selecciona un plan.');
      return;
    }

    const body = {
      dni: form.dni.trim(),
      telefono: Number(form.telefono),
      matricula: form.matricula.trim() || null,
      estado: true,
      usuario: {
        nombre: form.nombre.trim(),
        apellidos: form.apellidos.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      },
      idPlan: form.idPlan,
    };
    this.runAction(this.api.crearSocio(body), 'Socio creado correctamente.');
  }

  private loadPlans(): void {
    this.loadingPlans.set(true);
    this.plansLoadFailed.set(false);
    this.error.set('');
    this.api.getPlanes().subscribe({
      next: (plans) => this.plans.set(plans),
      error: (error: unknown) => {
        this.loadingPlans.set(false);
        this.plansLoadFailed.set(true);
        this.error.set(errorMessage(error, 'No se pudieron cargar los planes.'));
      },
      complete: () => this.loadingPlans.set(false),
    });
  }

  private runAction(request: Observable<unknown>, message: string): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    request.subscribe({
      next: () => this.success.set(message),
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(errorMessage(error, 'No se pudo completar la operación.'));
      },
      complete: () => this.loading.set(false),
    });
  }
}
