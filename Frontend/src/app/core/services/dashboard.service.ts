import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EvolucionTrabajador,
  EstadisticasIMCEmpresa,
  EstadisticasSaltoEmpresa,
  ResumenDashboard,
  TendenciaEstadistica,
  TipoEvaluacionFiltro,
} from '../models/dashboard.model';
import { EmpresaResponse } from '../models/empresa.model';
import { EvaluacionIMCResponse, EvaluacionSaltoResponse } from '../models/evaluacion.model';
import { TrabajadorResponse } from '../models/trabajador.model';

export interface FiltrosDashboard {
  empresaId: number;
  trabajadorId?: number | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  tipo?: 'IMC' | 'SALTO' | null;
}

export interface FiltrosPeriodo {
  fechaDesde?: string | null;
  fechaHasta?: string | null;
}

export interface EvaluacionesFiltradasResponse {
  evaluacionesIMC: EvaluacionIMCResponse[];
  evaluacionesSalto: EvaluacionSaltoResponse[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dashboard`;

  obtenerEvaluacionesFiltradas(filtros: FiltrosDashboard): Observable<EvaluacionesFiltradasResponse> {
    let params = new HttpParams().set('empresaId', filtros.empresaId);
    if (filtros.trabajadorId) params = params.set('trabajadorId', filtros.trabajadorId);
    if (filtros.fechaDesde) params = params.set('fechaDesde', filtros.fechaDesde);
    if (filtros.fechaHasta) params = params.set('fechaHasta', filtros.fechaHasta);
    if (filtros.tipo) params = params.set('tipo', filtros.tipo);

    return this.http.get<EvaluacionesFiltradasResponse>(`${this.baseUrl}/evaluaciones`, { params });
  }

  /** GET /api/dashboard/empresas */
  listarEmpresasAutorizadas(): Observable<EmpresaResponse[]> {
    return this.http.get<EmpresaResponse[]>(`${this.baseUrl}/empresas`);
  }

  /** GET /api/dashboard/trabajadores?empresaId= */
  listarTrabajadoresAutorizados(empresaId?: number | null): Observable<TrabajadorResponse[]> {
    let params = new HttpParams();
    if (empresaId) params = params.set('empresaId', empresaId);
    return this.http.get<TrabajadorResponse[]>(`${this.baseUrl}/trabajadores`, { params });
  }

  /** GET /api/dashboard/resumen?fechaDesde=&fechaHasta= */
  obtenerResumen(filtros: FiltrosPeriodo = {}): Observable<ResumenDashboard> {
    return this.http.get<ResumenDashboard>(`${this.baseUrl}/resumen`, {
      params: this.construirParams(filtros),
    });
  }

  /** GET /api/dashboard/estadisticas/imc?empresaId=&fechaDesde=&fechaHasta= */
  obtenerEstadisticasIMC(empresaId: number, filtros: FiltrosPeriodo = {}): Observable<EstadisticasIMCEmpresa> {
    const params = this.construirParams(filtros).set('empresaId', empresaId);
    return this.http.get<EstadisticasIMCEmpresa>(`${this.baseUrl}/estadisticas/imc`, { params });
  }

  /** GET /api/dashboard/estadisticas/salto?empresaId=&fechaDesde=&fechaHasta= */
  obtenerEstadisticasSalto(empresaId: number, filtros: FiltrosPeriodo = {}): Observable<EstadisticasSaltoEmpresa> {
    const params = this.construirParams(filtros).set('empresaId', empresaId);
    return this.http.get<EstadisticasSaltoEmpresa>(`${this.baseUrl}/estadisticas/salto`, { params });
  }

  /** GET /api/dashboard/estadisticas/tendencia?empresaId=&tipo=&fechaDesde=&fechaHasta= */
  obtenerTendencia(
    empresaId: number,
    tipo: TipoEvaluacionFiltro,
    filtros: FiltrosPeriodo = {},
  ): Observable<TendenciaEstadistica> {
    const params = this.construirParams(filtros).set('empresaId', empresaId).set('tipo', tipo);
    return this.http.get<TendenciaEstadistica>(`${this.baseUrl}/estadisticas/tendencia`, { params });
  }

  /** GET /api/dashboard/trabajadores/{id}/evolucion */
  obtenerEvolucion(trabajadorId: number): Observable<EvolucionTrabajador> {
    return this.http.get<EvolucionTrabajador>(`${this.baseUrl}/trabajadores/${trabajadorId}/evolucion`);
  }

  private construirParams(filtros: FiltrosPeriodo): HttpParams {
    let params = new HttpParams();
    if (filtros.fechaDesde) params = params.set('fechaDesde', filtros.fechaDesde);
    if (filtros.fechaHasta) params = params.set('fechaHasta', filtros.fechaHasta);
    return params;
  }
}
