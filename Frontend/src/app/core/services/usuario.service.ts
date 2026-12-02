import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, finalize, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CambiarPasswordRequest,
  PerfilUsuarioResponse,
  ResetPasswordRequest,
  UsuarioRequest,
  UsuarioResponse,
} from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/usuarios`;

  private readonly perfilCache = signal<PerfilUsuarioResponse | null>(null);
  private perfilEnCurso: Observable<PerfilUsuarioResponse> | null = null;
  private versionPerfil = 0;

  /** Perfil del usuario autenticado, compartido entre layout y Mi perfil. */
  readonly perfil = this.perfilCache.asReadonly();

  crear(request: UsuarioRequest): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(this.baseUrl, request);
  }

  listar(): Observable<UsuarioResponse[]> {
    return this.http.get<UsuarioResponse[]>(this.baseUrl);
  }

  /**
   * Devuelve el perfil autenticado. La primera suscripción hace la petición
   * HTTP; las siguientes reutilizan el valor en caché o la petición en curso.
   */
  obtenerMiPerfil(): Observable<PerfilUsuarioResponse> {
    const perfil = this.perfilCache();
    if (perfil) {
      return of(perfil);
    }

    if (!this.perfilEnCurso) {
      const version = this.versionPerfil;
      this.perfilEnCurso = this.http.get<PerfilUsuarioResponse>(`${this.baseUrl}/perfil`).pipe(
        tap((respuesta) => {
          if (version === this.versionPerfil) {
            this.perfilCache.set(respuesta);
          }
        }),
        finalize(() => {
          if (version === this.versionPerfil) {
            this.perfilEnCurso = null;
          }
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.perfilEnCurso;
  }

  /** Invalida el perfil en caché al cerrar sesión. */
  limpiarPerfil(): void {
    this.versionPerfil += 1;
    this.perfilCache.set(null);
    this.perfilEnCurso = null;
  }

  cambiarEstado(id: number, activo: boolean): Observable<UsuarioResponse> {
    return this.http.patch<UsuarioResponse>(`${this.baseUrl}/${id}/estado`, null, {
      params: { activo: String(activo) },
    });
  }

  resetPassword(id: number, request: ResetPasswordRequest): Observable<string> {
    return this.http.put(`${this.baseUrl}/${id}/reset-password`, request, {
      responseType: 'text',
    });
  }

  cambiarMiPassword(request: CambiarPasswordRequest): Observable<string> {
    return this.http.put(`${this.baseUrl}/mi-password`, request, {
      responseType: 'text',
    });
  }
}
