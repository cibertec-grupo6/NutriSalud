import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EvaluacionIMCResponse, EvaluacionSaltoResponse } from '../models/evaluacion.model';

export interface FiltrosDashboard {
  empresaId: number;
  trabajadorId?: number | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  tipo?: 'IMC' | 'SALTO' | null;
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
}