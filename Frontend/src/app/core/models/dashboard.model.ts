import { ClasificacionIMC, ClasificacionSalto, EstadoEvaluacion } from './evaluacion.model';

/** Tipo de evaluación tal como lo expone el backend. */
export type TipoEvaluacionBackend = 'IMC' | 'SALTO_VERTICAL';

/** Valores aceptados por el parámetro `tipo` de los endpoints del dashboard. */
export type TipoEvaluacionFiltro = 'IMC' | 'SALTO';

/** GET /api/dashboard/resumen */
export interface ResumenDashboard {
  totalTrabajadores: number;
  trabajadoresEvaluados: number;
  totalEmpresas: number;
  evaluacionesPendientes: number;
  evaluacionesAprobadas: number;
  evaluacionesEnviadas: number;
  evaluacionesHoy: number;
  tamanoMuestra: number;
  periodoInicio: string | null;
  periodoFin: string | null;
}

/** Punto de la serie de evolución individual (HU16). */
export interface PuntoEvolucion {
  evaluacionId: number;
  fecha: string;
  valor: number;
  clasificacion: string;
  estado: EstadoEvaluacion | null;
  protocolo: string;
  unidadResultado: string;
  comparable: boolean;
}

/** Metadatos canónicos y validación de comparabilidad por tipo (HU16 CA02/CA03). */
export interface MetadatosEvaluacion {
  tipo: TipoEvaluacionBackend;
  protocolo: string;
  formula: string;
  unidadResultado: string;
  comparable: boolean;
  advertenciaCompatibilidad: string | null;
  suficientesDatos: boolean;
  mensajeInsuficiente: string | null;
  tamanoMuestra: number;
}

/** GET /api/dashboard/trabajadores/{id}/evolucion */
export interface EvolucionTrabajador {
  trabajadorId: number;
  nombreTrabajador: string;
  documentoIdentidad: string;
  empresaId: number;
  nombreEmpresa: string;
  totalEvaluacionesIMC: number;
  imcPromedio: number;
  imcActual: number | null;
  clasificacionActual: ClasificacionIMC | null;
  totalEvaluacionesSalto: number;
  alturaSaltoPromedioCm: number;
  alturaSaltoActualCm: number | null;
  clasificacionSaltoActual: ClasificacionSalto | null;
  evolucionIMC: PuntoEvolucion[];
  evolucionSalto: PuntoEvolucion[];
  alertas: string[];
  metadatosIMC: MetadatosEvaluacion;
  metadatosSalto: MetadatosEvaluacion;
}

/** GET /api/dashboard/estadisticas/imc */
export interface EstadisticasIMCEmpresa {
  empresaId: number;
  nombreEmpresa: string;
  totalEvaluaciones: number;
  imcPromedio: number;
  imcMinimo: number;
  imcMaximo: number;
  distribucionClasificacion: Record<ClasificacionIMC, number>;
  tamanoMuestra: number;
  periodoInicio: string | null;
  periodoFin: string | null;
  totalTrabajadores: number;
  trabajadoresEvaluados: number;
  protocolo: string;
  formula: string;
  unidadResultado: string;
}

/** GET /api/dashboard/estadisticas/salto */
export interface EstadisticasSaltoEmpresa {
  empresaId: number;
  nombreEmpresa: string;
  totalEvaluaciones: number;
  alturaPromedioCm: number;
  alturaMinimaCm: number;
  alturaMaximaCm: number;
  distribucionRendimiento: Record<ClasificacionSalto, number>;
  tamanoMuestra: number;
  periodoInicio: string | null;
  periodoFin: string | null;
  totalTrabajadores: number;
  trabajadoresEvaluados: number;
  protocolo: string;
  formula: string;
  unidadResultado: string;
}

/** Punto mensual de la tendencia (HU18). */
export interface PuntoTendencia {
  periodo: string;
  tamanoMuestra: number;
  promedio: number;
  minimo: number;
  maximo: number;
  distribucion: Record<string, number>;
}

/** GET /api/dashboard/estadisticas/tendencia */
export interface TendenciaEstadistica {
  empresaId: number;
  nombreEmpresa: string;
  tipo: TipoEvaluacionBackend;
  protocolo: string;
  formula: string;
  unidadResultado: string;
  fechaDesde: string | null;
  fechaHasta: string | null;
  tamanoMuestra: number;
  totalTrabajadores: number;
  trabajadoresEvaluados: number;
  mensaje: string | null;
  puntos: PuntoTendencia[];
}
