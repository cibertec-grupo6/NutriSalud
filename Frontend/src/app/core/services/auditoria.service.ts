import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FiltrosAuditoria,
  PaginaEventosAuditoria,
  TipoEventoAuditoriaOpcion,
} from '../models/auditoria.model';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auditoria`;

  consultarEventos(filtros: FiltrosAuditoria): Observable<PaginaEventosAuditoria> {
    let params = new HttpParams().set('pagina', filtros.pagina).set('tamano', filtros.tamano);
    if (filtros.categoria) params = params.set('categoria', filtros.categoria);
    if (filtros.tipo) params = params.set('tipo', filtros.tipo);
    if (filtros.cuenta?.trim()) params = params.set('cuenta', filtros.cuenta.trim());
    if (filtros.fechaDesde) params = params.set('fechaDesde', filtros.fechaDesde);
    if (filtros.fechaHasta) params = params.set('fechaHasta', filtros.fechaHasta);
    return this.http.get<PaginaEventosAuditoria>(`${this.baseUrl}/eventos`, { params });
  }

  listarTipos(): Observable<TipoEventoAuditoriaOpcion[]> {
    return this.http.get<TipoEventoAuditoriaOpcion[]>(`${this.baseUrl}/tipos`);
  }
}
