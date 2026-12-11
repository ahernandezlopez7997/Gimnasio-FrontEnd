import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { GymApiService } from '../../services/gym-api.service';
import { errorMessage } from '../../utils/error-message';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  selector: 'app-registro-personal',
  styleUrl: './registro.css',
  templateUrl: './registro-personal.html',
})
export class RegistroPersonal {
  private readonly api = inject(GymApiService);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  readonly form = this.formBuilder.group({
    nombre: ['', Validators.required],
    apellidos: ['', Validators.required],
    username: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    confirmPassword: ['', Validators.required],
    rol: this.formBuilder.control<'' | 'ADMIN' | 'RECEPCION'>('', Validators.required),
  });
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  createStaff(formDirective: FormGroupDirective): void {
    if (this.loading()) return;

    this.error.set('');
    this.success.set('');
    const form = this.form.getRawValue();
    const nombre = form.nombre.trim();
    const apellidos = form.apellidos.trim();
    const username = form.username.trim();
    if (this.form.invalid || !nombre || !apellidos || !username || !form.password.trim() ||
        (form.rol !== 'ADMIN' && form.rol !== 'RECEPCION')) {
      this.error.set('Completa todos los campos e introduce un correo electrónico válido.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.loading.set(true);
    this.form.disable();
    this.api.crearUsuarioPersonal({ ...form, nombre, apellidos, username, rol: form.rol })
      .pipe(finalize(() => {
        this.form.enable();
        this.loading.set(false);
      }))
      .subscribe({
        next: () => {
          formDirective.resetForm();
          this.success.set('Cuenta creada correctamente.');
        },
        error: (error: unknown) => {
          this.error.set(errorMessage(error, 'No se pudo crear la cuenta.'));
        },
      });
  }
}
