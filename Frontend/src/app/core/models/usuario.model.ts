import { RolUsuario } from './auth.model';

/** Roles asignables desde el panel de administración. */
export type RolPersonal = Exclude<RolUsuario, 'ADMIN'>;

export interface UsuarioRequest {
  nombres: string;
  apellidos: string;
  correo: string;
  rol: RolPersonal;
  cargoId: number | null;
  password: string;
}

export interface UsuarioResponse {
  id: number;
  nombres: string;
  apellidos: string;
  correo: string;
  rol: string;
  activo: boolean;
  fechaCreacion: string;
  nombreCargo: string | null;
}

export interface ResetPasswordRequest {
  nuevaPassword: string;
}

export interface CambiarPasswordRequest {
  passwordActual: string;
  passwordNueva: string;
}

/** Datos del usuario autenticado devueltos por GET /usuarios/perfil. */
export interface PerfilUsuarioResponse {
  id: number;
  nombres: string;
  apellidos: string;
  correo: string;
  rol: string;
  nombreCargo: string | null;
  activo: boolean;
  fechaCreacion: string;
}
