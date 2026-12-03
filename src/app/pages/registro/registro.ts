import { HttpErrorResponse } from '@angular/common/http';
import { JsonPipe } from '@angular/common';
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

@Component({
  imports: [
    JsonPipe,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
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
  readonly result = signal<unknown>(null);
  readonly createBody = signal(
    JSON.stringify(
      {
        dni: '',
        telefono: 600000000,
        matricula: '',
        estado: true,
        usuario: {
          nombre: '',
          apellidos: '',
          username: '',
          email: '',
          password: '',
          confirmPassword: '',
        },
        idPlan: 1,
      },
      null,
      2,
    ),
  );
  readonly updateBody = signal(
    JSON.stringify({ email: '', telefono: 600000000, matricula: '', idPlan: 1 }, null, 2),
  );
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  constructor(private readonly api: GymApiService, auth: AuthService) {
    this.role = auth.currentUser()?.role;
  }

  ngOnInit(): void {
    this.loadMembers();
  }

  updateText(field: 'dniFilter' | 'memberId' | 'createBody' | 'updateBody', event: Event): void {
    this[field].set((event.target as HTMLInputElement | HTMLTextAreaElement).value);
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
    this.sendJson(
      this.createBody(),
      (body) => this.api.crearSocio(body),
      'Socio creado correctamente.',
    );
  }

  updateMember(): void {
    const id = this.validMemberId();
    if (id === null) return;
    this.sendJson(
      this.updateBody(),
      (body) => this.api.modificarSocio(id, body),
      'Socio actualizado correctamente.',
    );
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

  private sendJson(
    json: string,
    request: (body: unknown) => Observable<unknown>,
    message: string,
  ): void {
    try {
      this.runAction(request(JSON.parse(json) as unknown), message);
    } catch (error: unknown) {
      this.error.set(
        error instanceof SyntaxError
          ? 'El JSON no tiene un formato válido.'
          : 'No se pudo preparar la petición.',
      );
    }
  }

  private runAction(request: Observable<unknown>, message: string): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    request.subscribe({
      next: (result) => {
        this.result.set(result ?? { mensaje: message });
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
