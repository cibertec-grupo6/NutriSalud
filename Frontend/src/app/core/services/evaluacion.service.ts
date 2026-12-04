
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EvaluacionIMCRequest,
  EvaluacionIMCResponse,
  EvaluacionSaltoRequest,
  EvaluacionSaltoResponse,
} from '../models/evaluacion.model';

export type ConsultaSaltoResponse = Omit<
  EvaluacionSaltoResponse,
  'documentoTrabajador' | 'razonSocialEmpresa'
> & { protocolo: string };

@Injectable({ providedIn: 'root' })
export class EvaluacionService {
  private readonly http = inject(HttpClient);
  private readonly imcUrl = `${environment.apiUrl}/evaluaciones/imc`;
  private readonly saltoUrl = `${environment.apiUrl}/evaluaciones/salto`;

  listarIMC(): Observable<EvaluacionIMCResponse[]> {
    return this.http.get<EvaluacionIMCResponse[]>(this.imcUrl);
  }

  obtenerIMC(id: number): Observable<EvaluacionIMCResponse> {
    return this.http.get<EvaluacionIMCResponse>(`${this.imcUrl}/${id}`);
  }

  registrarIMC(request: EvaluacionIMCRequest): Observable<EvaluacionIMCResponse> {
    return this.http.post<EvaluacionIMCResponse>(this.imcUrl, request);
  }

  actualizarIMC(id: number, request: EvaluacionIMCRequest): Observable<EvaluacionIMCResponse> {
    return this.http.put<EvaluacionIMCResponse>(`${this.imcUrl}/${id}`, request);
  }

  listarSalto(): Observable<EvaluacionSaltoResponse[]> {
    return this.http.get<EvaluacionSaltoResponse[]>(this.saltoUrl);
  }

  obtenerSalto(id: number): Observable<EvaluacionSaltoResponse> {
    return this.http.get<EvaluacionSaltoResponse>(`${this.saltoUrl}/${id}`);
  }

  // HU13 - Consultar historial de salto del trabajador
  listarSaltoPorTrabajador(trabajadorId: number): Observable<{
    historialSalto: ConsultaSaltoResponse[];
  }> {
    return this.http.get<{
      historialSalto: ConsultaSaltoResponse[];
    }>(
      `${environment.apiUrl}/dashboard/trabajadores/${trabajadorId}/historial`
    );
  }

  // HU13 - Consultar una evaluación específica
  consultarSalto(
    id: number,
    trabajadorId: number
  ): Observable<ConsultaSaltoResponse> {
    return this.http.get<ConsultaSaltoResponse>(
      `${this.saltoUrl}/${id}`,
      { params: { trabajadorId } }
    );
  }

  registrarSalto(request: EvaluacionSaltoRequest): Observable<EvaluacionSaltoResponse> {
    return this.http.post<EvaluacionSaltoResponse>(this.saltoUrl, request);
  }

  actualizarSalto(id: number, request: EvaluacionSaltoRequest): Observable<EvaluacionSaltoResponse> {
    return this.http.put<EvaluacionSaltoResponse>(`${this.saltoUrl}/${id}`, request);
  }
}
