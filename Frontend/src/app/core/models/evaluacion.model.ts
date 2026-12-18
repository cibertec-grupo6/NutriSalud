export type EstadoEvaluacion = 'PENDIENTE' | 'APROBADO' | 'ENVIADO';

export type ClasificacionIMC = 'BAJO_PESO' | 'NORMAL' | 'SOBREPESO' | 'OBESIDAD';

export type ClasificacionSalto =
  | 'DEFICIENTE'
  | 'REGULAR'
  | 'BUENO'
  | 'MUY_BUENO'
  | 'EXCELENTE';

export interface EvaluacionIMCRequest {
  trabajadorId: number;
  pesoKg: number;
  tallaM: number;
  motivo?: string;
}

export interface EvaluacionIMCResponse {
  id: number;
  trabajadorId: number;
  nombreTrabajador: string;
  pesoKg: number;
  tallaM: number;
  imcCalculado: number;
  clasificacion: ClasificacionIMC;
  fechaEvaluacion: string;
  fechaRegistro?: string;
  estado: EstadoEvaluacion;
  tipoEvaluacion: string;
  nombreEvaluador: string;
  cargoEvaluador: string;
  documentoTrabajador: string;
  razonSocialEmpresa: string;
}

export interface EvaluacionSaltoRequest {
  trabajadorId: number;
  alcanceReposoCm: number;
  alcanceSaltoCm: number;
  protocoloVersionId?: number | null;
  motivo?: string;
}

export interface EvaluacionSaltoResponse {
  id: number;
  trabajadorId: number;
  nombreTrabajador: string;
  alcanceReposoCm: number;
  alcanceSaltoCm: number;
  alturaSaltoCm: number;
  clasificacionRendimiento: ClasificacionSalto;
  fechaEvaluacion: string;
  fechaRegistro?: string;
  estado: EstadoEvaluacion;
  tipoEvaluacion: string;
  
  //le indicamos a Angular que la respuesta del Backend contiene un campo adicional de tipo texto, cuyo contenido podremos mostrar en pantalla.
  protocolo: string;
  
  nombreEvaluador: string;
  cargoEvaluador: string;
  documentoTrabajador: string;
  razonSocialEmpresa: string;

  protocoloVersionId?: number | null;
  nombreProtocolo?: string;
  numeroVersionProtocolo?: number;
}

const ETIQUETAS_IMC: Record<ClasificacionIMC, string> = {
  BAJO_PESO: 'Bajo peso',
  NORMAL: 'Normal',
  SOBREPESO: 'Sobrepeso',
  OBESIDAD: 'Obesidad',
};

const ETIQUETAS_SALTO: Record<ClasificacionSalto, string> = {
  DEFICIENTE: 'Deficiente',
  REGULAR: 'Regular',
  BUENO: 'Bueno',
  MUY_BUENO: 'Muy bueno',
  EXCELENTE: 'Excelente',
};

export function etiquetaClasificacionIMC(clasificacion: ClasificacionIMC): string {
  return ETIQUETAS_IMC[clasificacion];
}

export function etiquetaClasificacionSalto(clasificacion: ClasificacionSalto): string {
  return ETIQUETAS_SALTO[clasificacion];
}

/** Espejo de IMCCalculator del backend (redondeo previo a 2 decimales). */
export function calcularIMC(pesoKg: number, tallaM: number): number {
  return Math.round((pesoKg / (tallaM * tallaM)) * 100) / 100;
}

export function calcularClasificacionIMC(imc: number): ClasificacionIMC {
  if (imc < 18.5) {
    return 'BAJO_PESO';
  }
  if (imc < 25) {
    return 'NORMAL';
  }
  if (imc < 30) {
    return 'SOBREPESO';
  }
  return 'OBESIDAD';
}

/** Espejo de SaltoVerticalCalculator del backend. */
export function calcularAlturaSalto(alcanceSaltoCm: number, alcanceReposoCm: number): number {
  return Math.round((alcanceSaltoCm - alcanceReposoCm) * 100) / 100;
}

export function calcularClasificacionSalto(alturaSaltoCm: number): ClasificacionSalto {
  if (alturaSaltoCm < 30) {
    return 'DEFICIENTE';
  }
  if (alturaSaltoCm < 40) {
    return 'REGULAR';
  }
  if (alturaSaltoCm < 50) {
    return 'BUENO';
  }
  if (alturaSaltoCm < 60) {
    return 'MUY_BUENO';
  }
  return 'EXCELENTE';
}

/** "2026-11-27" -> "27/11/2026". */
export function formatearFechaEvaluacion(fecha: string): string {
  const partes = fecha.split('-');
  if (partes.length !== 3) {
    return fecha;
  }
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

/** "2026-11-27T18:05:12" -> "27/11/2026 · 18:05". */
export function formatearFechaRegistro(fecha?: string): string {
  if (!fecha) {
    return '';
  }
  const [fechaParte, horaParte] = fecha.split('T');
  const fechaFormateada = formatearFechaEvaluacion(fechaParte ?? fecha);
  if (!horaParte) {
    return fechaFormateada;
  }
  const [hora, minuto] = horaParte.split(':');
  if (!hora || !minuto) {
    return fechaFormateada;
  }
  return `${fechaFormateada} · ${hora}:${minuto}`;
}

/** "2026-11-27T18:05:12" -> "18:05". */
export function formatearHoraRegistro(fecha?: string): string {
  if (!fecha) {
    return '';
  }
  const [, horaParte] = fecha.split('T');
  if (!horaParte) {
    return '';
  }
  const [hora, minuto] = horaParte.split(':');
  return hora && minuto ? `${hora}:${minuto}` : '';
}

export function fechaHoy(): string {
  const hoy = new Date();
  const dia = String(hoy.getDate()).padStart(2, '0');
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${hoy.getFullYear()}`;
}

export function codigoEvaluacion(tipo: 'IMC' | 'SV', id: number): string {
  return `Evaluación ${tipo}-${String(id).padStart(3, '0')}`;
}

export function claseClasificacionIMC(clasificacion: ClasificacionIMC): string {
  switch (clasificacion) {
    case 'BAJO_PESO':
      return 'bg-sky-50 text-sky-700 ring-sky-200';
    case 'NORMAL':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'SOBREPESO':
      return 'bg-amber-50 text-amber-700 ring-amber-200';
    case 'OBESIDAD':
      return 'bg-red-50 text-[#C8102E] ring-red-200';
  }
}

export function claseClasificacionSalto(clasificacion: ClasificacionSalto): string {
  switch (clasificacion) {
    case 'DEFICIENTE':
      return 'bg-red-50 text-[#C8102E] ring-red-200';
    case 'REGULAR':
      return 'bg-amber-50 text-amber-700 ring-amber-200';
    case 'BUENO':
      return 'bg-sky-50 text-sky-700 ring-sky-200';
    case 'MUY_BUENO':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'EXCELENTE':
      return 'bg-[#00365A] text-white ring-[#00365A]';
  }
}

export function claseEstadoEvaluacion(estado: EstadoEvaluacion): string {
  switch (estado) {
    case 'PENDIENTE':
      return 'bg-amber-50 text-amber-700 ring-amber-200';
    case 'APROBADO':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'ENVIADO':
      return 'bg-sky-50 text-sky-700 ring-sky-200';
  }
}
