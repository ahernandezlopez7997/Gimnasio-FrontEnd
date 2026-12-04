import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

// Intercepta las peticiones de HttpClient para no repetir el header en cada servicio.
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const isLoginRequest = request.url.endsWith('/usuarios/login');
  const token = isLoginRequest ? null : auth.getToken();
  // El login debe poder reemplazar una sesión antigua aunque su token haya caducado.
  const authorizedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      // 401 significa que la sesión no es válida; volvemos al estado público.
      if (typeof error === 'object' && error !== null && 'status' in error && error.status === 401) {
        auth.logout();
      }
      return throwError(() => error);
    }),
  );
};
