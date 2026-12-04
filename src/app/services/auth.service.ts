import { computed, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserRole } from '../models/user-role';

interface LoginResponse {
  token: string;
}

// Datos de la sesión que el frontend necesita para mostrar el usuario y el menú.
export interface AuthenticatedUser {
  email: string;
  name: string;
  role: UserRole;
  token: string;
}

interface JwtPayload {
  // Estos nombres coinciden con los claims creados por JWTService en el backend.
  sub?: string;
  nombre?: string;
  rol?: string;
  exp?: number;
}

const TOKEN_KEY = 'fitzone.token';
const ROLE_KEY = 'fitzone.role';

// Servicio compartido por toda la aplicación: inicia sesión, restaura la sesión y la cierra.
@Injectable({ providedIn: 'root' })
export class AuthService {
  // Una signal hace que los componentes que lean currentUser reaccionen a sus cambios.
  private readonly currentUserState = signal<AuthenticatedUser | null>(this.restoreSession());
  readonly currentUser = this.currentUserState.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserState() !== null);

  constructor(private readonly http: HttpClient) {}

  // El backend autentica email/contraseña y devuelve un JWT en la propiedad "token".
  login(email: string, password: string): Observable<void> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/usuarios/login`, { email, password })
      .pipe(
        map((response) => this.userFromToken(response.token)),
        tap((user) => {
          localStorage.setItem(TOKEN_KEY, user.token);
          localStorage.setItem(ROLE_KEY, user.role);
          this.currentUserState.set(user);
        }),
        map(() => undefined),
      );
  }

  // El logout es local: elimina las credenciales guardadas y actualiza la interfaz.
  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    this.currentUserState.set(null);
  }

  // El interceptor consulta este método antes de cada petición HTTP.
  getToken(): string | null {
    return this.currentUserState()?.token ?? null;
  }

  // Se ejecuta al crear el servicio para mantener la sesión después de recargar la página.
  private restoreSession(): AuthenticatedUser | null {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;

    try {
      const user = this.userFromToken(token);
      localStorage.setItem(ROLE_KEY, user.role);
      return user;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ROLE_KEY);
      return null;
    }
  }

  // Decodifica el contenido legible del JWT para obtener usuario y rol.
  // Esto NO valida la firma: esa comprobación y los permisos corresponden al backend.
  private userFromToken(token: string): AuthenticatedUser {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) throw new Error('El backend no devolvió un JWT válido.');

    // Los JWT usan Base64 URL-safe; atob necesita el alfabeto Base64 habitual y padding.
    const normalizedPayload = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const paddedPayload = normalizedPayload.padEnd(Math.ceil(normalizedPayload.length / 4) * 4, '=');
    const binaryPayload = atob(paddedPayload);
    const payloadBytes = Uint8Array.from(binaryPayload, (character) => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as JwtPayload;
    const validRoles: UserRole[] = ['ADMIN', 'RECEPCION', 'SOCIO'];
    const role = payload.rol;

    // No dejamos entrar a la zona privada si faltan claims necesarios o el rol es inesperado.
    if (!payload.sub || !role || !validRoles.includes(role as UserRole)) {
      throw new Error('El token no contiene un usuario o rol reconocido.');
    }
    // exp está en segundos, mientras que Date.now() devuelve milisegundos.
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      throw new Error('La sesión ha caducado. Inicia sesión de nuevo.');
    }

    return {
      email: payload.sub,
      name: payload.nombre ?? payload.sub,
      role: role as UserRole,
      token,
    };
  }
}
