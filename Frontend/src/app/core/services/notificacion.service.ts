import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GestionNotificacion } from '../models/notificacion.model';

@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly http = inject(HttpClient);

  consultar(auditoria: boolean): Observable<GestionNotificacion[]> {
    const recurso = auditoria ? 'auditoria' : 'evaluaciones';
    return this.http.get<GestionNotificacion[]>(`${environment.apiUrl}/notificaciones/${recurso}`);
  }

  ejecutar(evaluacion: GestionNotificacion, accion: 'aprobar' | 'enviar'): Observable<unknown> {
    const tipo = evaluacion.tipo === 'IMC' ? 'imc' : 'salto';
    return this.http.put(
      `${environment.apiUrl}/evaluaciones/${tipo}/${evaluacion.evaluacionId}/${accion}`,
      {},
    );
  }
}
