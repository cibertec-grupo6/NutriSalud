export type TipoNotificacion = 'IMC' | 'SALTO_VERTICAL';

export interface IntentoNotificacion {
  id: number;
  destinatario: string;
  fechaIntento: string;
  estado: 'ENVIADO' | 'FALLIDO' | 'ACEPTADO_SMTP' | 'EN_PROCESO' | 'INDETERMINADO';
  error: string | null;
  nombreSolicitante: string;
}

export interface GestionNotificacion {
  evaluacionId: number;
  tipo: TipoNotificacion;
  trabajador: string;
  documento: string;
  empresa: string;
  correo: string | null;
  fechaEvaluacion: string;
  estado: 'PENDIENTE' | 'APROBADO' | 'ENVIADO';
  aprobador: string | null;
  fechaAprobacion: string | null;
  mediciones: Record<string, string>;
  intentos: IntentoNotificacion[];
}
