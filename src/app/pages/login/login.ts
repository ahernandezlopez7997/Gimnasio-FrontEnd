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
  protected readonly noticeTone = signal<'error' | 'info'>('error');
  protected readonly isSubmitting = signal(false);

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  // Comprueba los campos y delega la autenticación al servicio.
  protected async submit(): Promise<void> {
    this.notice.set('');
    this.noticeTone.set('error');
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
    this.noticeTone.set('info');
    this.notice.set('La recuperación de contraseña todavía no está disponible.');
  }

  private errorMessage(error: unknown): string {
    if (error instanceof Error && !(error instanceof HttpErrorResponse)) return error.message;
    if (error instanceof HttpErrorResponse) {
      const message = this.serverMessage(error.error);
      if (message) return message;
      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Comprueba que el backend esté iniciado.';
      }

      switch (error.status) {
        case 400:
          return 'Los datos enviados no son válidos. Revisa el correo y la contraseña.';
        case 401:
          return 'El correo o la contraseña no son correctos.';
        case 403:
          return 'No tienes permiso para acceder con esta cuenta.';
        case 404:
          return 'No se encontró el servicio de inicio de sesión.';
        case 429:
          return 'Has realizado demasiados intentos. Espera un momento y vuelve a probar.';
        default:
          return error.status >= 500
            ? `El servidor no pudo completar el inicio de sesión (error ${error.status}).`
            : `No se pudo iniciar sesión (error ${error.status}).`;
      }
    }
    return 'No se pudo iniciar sesión.';
  }

  private serverMessage(value: unknown, depth = 0): string | null {
    if (depth > 3) return null;
    if (typeof value === 'string') {
      const message = value.trim();
      const genericHttpMessages = [
        'unauthorized',
        'forbidden',
        'bad request',
        'internal server error',
        'not found',
        'too many requests',
      ];
      return message && !genericHttpMessages.includes(message.toLowerCase()) ? message : null;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const message = this.serverMessage(item, depth + 1);
        if (message) return message;
      }
      return null;
    }
    if (typeof value !== 'object' || value === null) return null;

    const body = value as Record<string, unknown>;
    for (const key of [
      'mensaje',
      'message',
      'detail',
      'error_description',
      'errors',
      'error',
      'title',
    ]) {
      const message = this.serverMessage(body[key], depth + 1);
      if (message) return message;
    }
    return null;
  }
}
