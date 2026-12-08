import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';
import { Paginado } from '../../models/paginado';
import { AuthService } from '../../services/auth.service';
import { GymApiService } from '../../services/gym-api.service';
import { UserRole } from '../../models/user-role';

interface CreateMemberForm {
  dni: string;
  telefono: string;
  matricula: string;
  estado: boolean;
  nombre: string;
  apellidos: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  idPlan: string;
}

interface UpdateMemberForm {
  email: string;
  telefono: string;
  matricula: string;
  idPlan: string;
}

@Component({
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  selector: 'app-registro',
  styleUrl: './registro.css',
  templateUrl: './registro.html',
})
export class Registro implements OnInit {
  readonly role: UserRole | undefined;
  readonly dniFilter = signal('');
  readonly memberId = signal('');
  readonly state = signal(true);
  readonly page = signal(0);
  readonly pageSize = 10;
  readonly members = signal<Paginado<Record<string, unknown>> | null>(null);
  readonly createForm = signal<CreateMemberForm>({
    dni: '',
    telefono: '',
    matricula: '',
    estado: true,
    nombre: '',
    apellidos: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    idPlan: '',
  });
  readonly updateForm = signal<UpdateMemberForm>({
    email: '',
    telefono: '',
    matricula: '',
    idPlan: '',
  });
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  constructor(
    private readonly api: GymApiService,
    auth: AuthService,
  ) {
    this.role = auth.currentUser()?.role;
  }

  ngOnInit(): void {
    this.loadMembers();
  }

  updateText(field: 'dniFilter' | 'memberId', event: Event): void {
    this[field].set((event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }

  updateCreateForm(field: keyof CreateMemberForm, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.createForm.update((form) => ({ ...form, [field]: value }));
  }

  updateCreateState(state: boolean): void {
    this.createForm.update((form) => ({ ...form, estado: state }));
  }

  updateUpdateForm(field: keyof UpdateMemberForm, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.updateForm.update((form) => ({ ...form, [field]: value }));
  }

  loadMembers(): void {
    this.loading.set(true);
    this.error.set('');
    const dni = this.dniFilter().trim();
    this.api
      .getSocios({ ...(dni ? { dni } : {}), page: this.page(), size: this.pageSize })
      .subscribe({
        next: (data) => this.members.set(data),
        error: (error: unknown) => this.fail(error),
        complete: () => this.loading.set(false),
      });
  }

  changePage(direction: -1 | 1): void {
    const totalPages = this.members()?.totalPages ?? 0;
    const nextPage = this.page() + direction;
    if (nextPage < 0 || nextPage >= totalPages) return;
    this.page.set(nextPage);
    this.loadMembers();
  }

  createMember(): void {
    const form = this.createForm();
    if (form.password !== form.confirmPassword) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }
    const body = {
      dni: form.dni.trim(),
      telefono: Number(form.telefono),
      matricula: form.matricula.trim() || null,
      estado: form.estado,
      usuario: {
        nombre: form.nombre.trim(),
        apellidos: form.apellidos.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      },
      idPlan: Number(form.idPlan),
    };
    this.runAction(this.api.crearSocio(body), 'Socio creado correctamente.');
  }

  updateMember(): void {
    const id = this.validMemberId();
    if (id === null) return;
    const form = this.updateForm();
    const body = {
      ...(form.email.trim() ? { email: form.email.trim() } : {}),
      ...(form.telefono.trim() ? { telefono: Number(form.telefono) } : {}),
      ...(form.matricula.trim() ? { matricula: form.matricula.trim() } : {}),
      ...(form.idPlan.trim() ? { idPlan: Number(form.idPlan) } : {}),
    };
    if (Object.keys(body).length === 0) {
      this.error.set('Introduce al menos un dato para actualizar.');
      return;
    }
    this.runAction(this.api.modificarSocio(id, body), 'Socio actualizado correctamente.');
  }

  changeMemberState(): void {
    const id = this.validMemberId();
    if (id === null) return;
    this.runAction(this.api.cambiarEstadoSocio(id, this.state()), 'Estado del socio actualizado.');
  }

  private validMemberId(): number | null {
    const id = Number(this.memberId());
    if (Number.isInteger(id) && id > 0) return id;
    this.error.set('Introduce un identificador de socio válido.');
    return null;
  }

  private runAction(request: Observable<unknown>, message: string): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    request.subscribe({
      next: () => {
        this.success.set(message);
      },
      error: (error: unknown) => this.fail(error),
      complete: () => {
        this.loading.set(false);
        this.loadMembers();
      },
    });
  }

  private fail(error: unknown): void {
    this.loading.set(false);
    this.error.set(
      error instanceof HttpErrorResponse
        ? `Error del servidor (${error.status}).`
        : 'No se pudo completar la operación.',
    );
  }
}
