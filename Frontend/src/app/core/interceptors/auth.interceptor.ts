import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from '../services/token-storage.service';

/** Añade el JWT a las peticiones de la API, excluyendo /auth/login. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(TokenStorageService).getToken();

  const isOurApi = request.url.startsWith(environment.apiUrl);
  const isLoginRequest = request.url.includes('/auth/login');

  if (!token || !isOurApi || isLoginRequest) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
