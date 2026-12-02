import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ErrorResponseDTO } from '../models/error-response.model';

const DURACION = 6000;
const ACCION = 'Cerrar';
const MENSAJE_GENERICO = 'Ocurrió un error inesperado. Inténtalo nuevamente.';

function esErrorResponseDTO(value: unknown): value is ErrorResponseDTO {
  return typeof value === 'object' && value !== null && 'message' in value;
}

function formatearDetails(details: ErrorResponseDTO['details']): string {
  if (Array.isArray(details)) {
    return details
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .join(' ');
  }

  if (details && typeof details === 'object') {
    return Object.values(details)
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .join(' ');
  }

  return '';
}

/** Extrae el mensaje del backend (JSON o texto plano) con fallback por status. */
export function obtenerMensajeError(error: HttpErrorResponse): string {
  const body: unknown = error.error;

  if (typeof body === 'string' && body.trim() !== '') {
    return body.trim();
  }

  if (esErrorResponseDTO(body)) {
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const details = formatearDetails(body.details ?? null);

    if (message && details) {
      return `${message} ${details}`;
    }
    if (message || details) {
      return message || details;
    }
  }

  switch (error.status) {
    case 0:
      return 'No se pudo conectar con el servidor.';
    case 400:
      return 'Los datos enviados no son válidos.';
    case 401:
      return 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
    case 403:
      return 'No tienes permisos para realizar esta acción.';
    case 404:
      return 'No se encontró el recurso solicitado.';
    case 409:
      return 'El registro ya existe o está en uso.';
    case 500:
      return 'Error interno del servidor. Inténtalo más tarde.';
    default:
      return MENSAJE_GENERICO;
  }
}

/** Muestra el error en un MatSnackBar. El snackbar se inyecta en el llamador. */
export function mostrarErrorHttp(
  error: HttpErrorResponse,
  snackBar: MatSnackBar,
  duracion: number = DURACION,
): void {
  snackBar.open(obtenerMensajeError(error), ACCION, {
    duration: duracion,
    horizontalPosition: 'center',
    verticalPosition: 'top',
    panelClass: ['ns-error-snackbar'],
  });
}
