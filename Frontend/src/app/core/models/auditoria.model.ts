/** HU26 - Actividad de acceso y administración. */
export type CategoriaEventoAuditoria = 'ACCESO' | 'ADMINISTRACION';
export type ResultadoEventoAuditoria = 'EXITOSO' | 'FALLIDO';

export interface EventoAuditoria {
  id: number;
  categoria: CategoriaEventoAuditoria;
  tipoEvento: string;
  descripcionTipo: string;
  resultado: ResultadoEventoAuditoria;
  fechaEvento: string;
  cuentaCorreo: string | null;
  cuentaId: number | null;
  responsableCorreo: string | null;
  detalle: string | null;
}

export interface PaginaEventosAuditoria {
  contenido: EventoAuditoria[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
}

export interface TipoEventoAuditoriaOpcion {
  tipo: string;
  descripcion: string;
  categoria: CategoriaEventoAuditoria;
}

export interface FiltrosAuditoria {
  categoria?: CategoriaEventoAuditoria | null;
  tipo?: string | null;
  cuenta?: string | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  pagina: number;
  tamano: number;
}
