import { HttpErrorResponse } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../services/auth.service';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  // Formulario reactivo: Angular guarda y valida los valores de email y contraseña.
  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  protected readonly notice = signal('');
  protected readonly isSubmitting = signal(false);

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  // Comprueba los campos y delega la autenticación al servicio.
  protected async submit(): Promise<void> {
    this.notice.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notice.set('Introduce un correo válido y tu contraseña.');
      return;
    }

    this.isSubmitting.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      await firstValueFrom(this.auth.login(email, password));
      await this.router.navigateByUrl('/app');
    } catch (error: unknown) {
      this.notice.set(this.errorMessage(error));
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected showResetMessage(): void {
    this.notice.set('La recuperación de contraseña todavía no está disponible.');
  }

  private errorMessage(error: unknown): string {
    // Los errores del servidor pueden tener diferentes formatos; se muestra el texto más útil.
    if (error instanceof Error && !(error instanceof HttpErrorResponse)) return error.message;
    if (error instanceof HttpErrorResponse) {
      const body = error.error as
        { mensaje?: string; message?: string; error?: string } | string | null;
      if (typeof body === 'string' && body) return body;
      if (body && typeof body === 'object') {
        return body.mensaje ?? body.message ?? body.error ?? 'No se pudo iniciar sesión.';
      }
      return error.status === 0
        ? 'No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.'
        : 'Credenciales incorrectas o error al iniciar sesión.';
    }
    return 'No se pudo iniciar sesión.';
  }
}
