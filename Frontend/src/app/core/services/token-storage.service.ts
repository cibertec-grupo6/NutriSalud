import { Injectable } from '@angular/core';
import { LoginResponse, normalizarRol, RolUsuario } from '../models/auth.model';

const TOKEN_KEY = 'nutrisalud_token';
const CORREO_KEY = 'nutrisalud_correo';
const ROL_KEY = 'nutrisalud_rol';

/**
 * Acceso a la sesión en localStorage.
 * Separado de AuthService para que el interceptor pueda leer el token
 * sin generar una dependencia circular con HttpClient.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  saveSession(session: LoginResponse): void {
    localStorage.setItem(TOKEN_KEY, session.token);
    localStorage.setItem(CORREO_KEY, session.correo);
    localStorage.setItem(ROL_KEY, session.rol);
  }

  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    return token && token.trim() !== '' ? token : null;
  }

  getCorreo(): string | null {
    return localStorage.getItem(CORREO_KEY);
  }

  getRol(): RolUsuario | null {
    return normalizarRol(localStorage.getItem(ROL_KEY));
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CORREO_KEY);
    localStorage.removeItem(ROL_KEY);
  }
}
