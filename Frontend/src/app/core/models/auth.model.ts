export type RolUsuario = 'ADMIN' | 'ENFERMERA' | 'MEDICO';

export interface LoginRequest {
  correo: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  correo: string;
  rol: RolUsuario;
}

export interface ApiError {
  message: string;
  status?: number;
}

export function isRolUsuario(value: string | null): value is RolUsuario {
  return value === 'ADMIN' || value === 'ENFERMERA' || value === 'MEDICO';
}

/** Normaliza roles con o sin prefijo `ROLE_` y en cualquier capitalización. */
export function normalizarRol(value: string | null): RolUsuario | null {
  const rol = value?.trim().replace(/^ROLE_/i, '').toUpperCase() ?? null;
  return isRolUsuario(rol) ? rol : null;
}

/** Ruta inicial permitida para cada rol. */
export function rutaInicioPorRol(rol: RolUsuario | null): string {
  if (rol === 'ADMIN') {
    return '/admin';
  }
  if (rol === 'ENFERMERA') {
    return '/enfermera';
  }
  if (rol === 'MEDICO') {
    return '/medico';
  }
  return '/acceso-denegado';
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof (value as { message: unknown }).message === 'string'
  );
}
