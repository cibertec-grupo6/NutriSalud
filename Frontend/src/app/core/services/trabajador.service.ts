import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TrabajadorRequest, TrabajadorResponse } from '../models/trabajador.model';

@Injectable({ providedIn: 'root' })
export class TrabajadorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/trabajadores`;

  crear(request: TrabajadorRequest): Observable<TrabajadorResponse> {
    return this.http.post<TrabajadorResponse>(this.baseUrl, request);
  }

  listar(): Observable<TrabajadorResponse[]> {
    return this.http.get<TrabajadorResponse[]>(this.baseUrl);
  }

  obtenerPorId(id: number): Observable<TrabajadorResponse> {
    return this.http.get<TrabajadorResponse>(`${this.baseUrl}/${id}`);
  }

  actualizar(id: number, request: TrabajadorRequest): Observable<TrabajadorResponse> {
    return this.http.put<TrabajadorResponse>(`${this.baseUrl}/${id}`, request);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
