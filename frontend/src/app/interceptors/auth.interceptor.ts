
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Identificar las peticiones de autenticación.
  const isLoginRequest = req.url
    .split('?')[0]
    .endsWith('/api/auth/login');

  // 2. El login no requiere un JWT previo.
  // El componente Login gestiona sus propias respuestas.
  if (isLoginRequest) {
    return next(req);
  }

  // 3. Recuperar el token de la sesión.
  const token = authService.obtenerToken();

  let authReq = req;

  // 4. Inyectar el JWT en las peticiones restantes.
  if (token) {
    authReq = req.clone({
      headers: req.headers.set(
        'Authorization',
        `Bearer ${token}`
      )
    });
  }

  // 5. Gestionar errores de autenticación y autorización.
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {

      if (error.status === 401 || error.status === 403) {

        console.warn(
          `⚠️ Acceso no autorizado. HTTP ${error.status}`
        );

        authService.logout();
        router.navigate(['/login']);
      }

      return throwError(() => error);
    })
  );
};
