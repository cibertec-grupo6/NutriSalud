import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ProtocoloRequest, ProtocoloResponse,
  ProtocoloVersionRequest, ProtocoloVersionResponse,
} from '../models/protocolo.model';

@Injectable({ providedIn: 'root' })
export class ProtocoloService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/protocolos`;

  listar(): Observable<ProtocoloResponse[]> {
    return this.http.get<ProtocoloResponse[]>(this.baseUrl);
  }

  crearProtocolo(request: ProtocoloRequest): Observable<ProtocoloResponse> {
    return this.http.post<ProtocoloResponse>(this.baseUrl, request);
  }

  crearVersion(protocoloId: number, request: ProtocoloVersionRequest): Observable<ProtocoloVersionResponse> {
    return this.http.post<ProtocoloVersionResponse>(`${this.baseUrl}/${protocoloId}/versiones`, request);
  }

  aprobarVersion(versionId: number): Observable<ProtocoloVersionResponse> {
    return this.http.put<ProtocoloVersionResponse>(`${this.baseUrl}/versiones/${versionId}/aprobar`, {});
  }

  listarVersionesAprobadas(): Observable<ProtocoloVersionResponse[]> {
    return this.http.get<ProtocoloVersionResponse[]>(`${this.baseUrl}/versiones/aprobadas`);
  }
}