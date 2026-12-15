export type EstadoProtocoloVersion = 'BORRADOR' | 'APROBADO';

export interface ProtocoloMedicionRequest {
  codigo: string;
  nombre: string;
  unidad: string;
  tipoDato: string;
  obligatoria: boolean;
  orden: number;
}

export interface ProtocoloFormulaRequest {
  codigoIndicador: string;
  nombre: string;
  expresion: string;
  unidadResultado: string;
  orden: number;
}

export interface ProtocoloVersionRequest {
  mediciones: ProtocoloMedicionRequest[];
  formulas: ProtocoloFormulaRequest[];
}

export interface ProtocoloRequest {
  nombre: string;
  descripcion?: string;
}

export interface ProtocoloMedicionResponse extends ProtocoloMedicionRequest { id: number; }
export interface ProtocoloFormulaResponse extends ProtocoloFormulaRequest { id: number; }

export interface ProtocoloVersionResponse {
  id: number;
  protocoloId: number;
  nombreProtocolo: string;
  numeroVersion: number;
  estado: EstadoProtocoloVersion;
  fechaCreacion: string;
  fechaAprobacion?: string;
  nombreAprobador?: string;
  mediciones: ProtocoloMedicionResponse[];
  formulas: ProtocoloFormulaResponse[];
}

export interface ProtocoloResponse {
  id: number;
  nombre: string;
  descripcion?: string;
  activo: boolean;
  fechaCreacion: string;
  versiones: ProtocoloVersionResponse[];
}