import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, Observable, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiError, LoginRequest, LoginResponse, RolUsuario } from '../models/auth.model';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(TokenStorageService);

  /** Estado reactivo de la sesión, sincronizado con localStorage. */
  readonly authState = signal<boolean>(this.storage.isAuthenticated());

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(
        tap((response) => {
          this.storage.saveSession(response);
          this.authState.set(true);
        }),
        catchError((error: HttpErrorResponse) => this.toApiError(error)),
      );
  }

  logout(): void {
    this.storage.clear();
    this.authState.set(false);
  }

  getToken(): string | null {
    return this.storage.getToken();
  }

  getCorreo(): string | null {
    return this.storage.getCorreo();
  }

  getRol(): RolUsuario | null {
    return this.storage.getRol();
  }

  isAuthenticated(): boolean {
    const authenticated = this.storage.isAuthenticated();
    if (authenticated !== this.authState()) {
      this.authState.set(authenticated);
    }
    return authenticated;
  }

  private toApiError(error: HttpErrorResponse): Observable<never> {
    const body = error.error as { message?: unknown } | null;
    const backendMessage = body && typeof body.message === 'string' ? body.message.trim() : '';

    const apiError: ApiError = {
      message: backendMessage || this.fallbackMessage(error.status),
      status: error.status,
    };

    return throwError(() => apiError);
  }

  private fallbackMessage(status: number): string {
    if (status === 0) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.';
    }
    if (status === 401) {
      return 'Correo o contraseña incorrectos.';
    }
    if (status === 403) {
      return 'No tienes permisos para acceder al sistema.';
    }
    if (status === 400) {
      return 'Revisa los datos ingresados e inténtalo de nuevo.';
    }
    return 'Ocurrió un error al iniciar sesión. Inténtalo de nuevo más tarde.';
  }
}
