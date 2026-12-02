import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CargoRequest, CargoResponse } from '../models/cargo.model';

@Injectable({ providedIn: 'root' })
export class CargoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/cargos`;

  crear(request: CargoRequest): Observable<CargoResponse> {
    return this.http.post<CargoResponse>(this.baseUrl, request);
  }

  listar(): Observable<CargoResponse[]> {
    return this.http.get<CargoResponse[]>(this.baseUrl);
  }
}
