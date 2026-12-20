import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../../environments/environment';

export interface TrazabilidadDialogData { tipo: 'imc' | 'salto'; id: number; }
type Valores = Record<string, string | number | null>;
interface Evento {
  tipoEvento: string; fechaHora: string | null; responsable: string | null;
  motivo: string | null; valoresAnteriores: Valores | null; valoresNuevos: Valores | null;
}
interface Historial { evaluacionId: number; tipoEvaluacion: string; trabajador: string; eventos: Evento[]; }

@Component({
  selector: 'app-trazabilidad-dialog', standalone: true,
  imports: [DatePipe, MatButtonModule, MatDialogModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Historial de trazabilidad</h2>
    <mat-dialog-content>
      @if (cargando()) {
        <div class="flex items-center gap-3 p-4"><mat-spinner [diameter]="24" /> Cargando historial...</div>
      } @else if (error()) {
        <p role="alert" class="text-red-700">{{ error() }}</p>
        <button mat-stroked-button (click)="cargar()">Reintentar</button>
      } @else if (historial()) {
        <p class="mb-4 text-sm text-slate-600">{{ historial()!.trabajador }} · {{ data.tipo === 'imc' ? 'IMC' : 'Salto vertical' }} #{{ historial()!.evaluacionId }}</p>
        @for (e of historial()!.eventos; track $index) {
          <article class="mb-4 rounded-xl border border-slate-200 p-4">
            <h3 class="font-semibold text-[#00365A]">{{ e.tipoEvento === 'REGISTRO_INICIAL' ? 'Registro inicial' : 'Corrección' }}</h3>
            <p class="text-sm">{{ e.fechaHora ? (e.fechaHora | date:'dd/MM/yyyy HH:mm:ss') : 'Fecha no registrada' }} · {{ e.responsable || 'Responsable no registrado' }}</p>
            @if (e.motivo) { <p class="mt-2 text-sm">Motivo: {{ e.motivo }}</p> }
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              @if (e.tipoEvento !== 'REGISTRO_INICIAL') {
                <div class="rounded-lg bg-slate-100 p-3"><strong>Valores anteriores</strong>
                  @for (v of filas(e.valoresAnteriores); track v.clave) { <p class="text-sm">{{ v.etiqueta }}: {{ v.valor }}</p> }
                  @if (!e.valoresAnteriores) { <p class="text-sm">No registrados</p> }
                </div>
              }
              <div class="rounded-lg bg-slate-100 p-3"><strong>{{ e.tipoEvento === 'REGISTRO_INICIAL' ? 'Valores iniciales' : 'Valores nuevos' }}</strong>
                @for (v of filas(e.valoresNuevos); track v.clave) { <p class="text-sm">{{ v.etiqueta }}: {{ v.valor }}</p> }
                @if (!e.valoresNuevos) { <p class="text-sm">No registrados en este evento histórico.</p> }
              </div>
            </div>
          </article>
        } @empty { <p>No hay eventos registrados.</p> }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-stroked-button mat-dialog-close>Cerrar</button></mat-dialog-actions>
  `,
})
export class TrazabilidadDialogComponent {
  readonly data = inject<TrazabilidadDialogData>(MAT_DIALOG_DATA);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly historial = signal<Historial | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  constructor() { this.cargar(); }
  cargar(): void {
    if (this.cargando()) return;
    this.cargando.set(true); this.error.set(''); this.historial.set(null);
    this.http.get<Historial>(`${environment.apiUrl}/evaluaciones/${this.data.tipo}/${this.data.id}/trazabilidad`)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: h => { this.historial.set(h); this.cargando.set(false); },
        error: (e: HttpErrorResponse) => {
          this.error.set(e.status === 403 || e.status === 401 ? 'No tienes autorización para consultar este historial.' : 'No se pudo consultar el historial.');
          this.cargando.set(false);
        },
      });
  }
  filas(valores: Valores | null) {
    const etiquetas: Record<string, string> = { pesoKg: 'Peso (kg)', tallaM: 'Talla (m)', imcCalculado: 'IMC', alcanceReposoCm: 'Alcance en reposo (cm)', alcanceSaltoCm: 'Alcance en salto (cm)', alturaSaltoCm: 'Altura de salto (cm)', clasificacion: 'Clasificación' };
    return Object.entries(valores ?? {}).map(([clave, valor]) => ({ clave, etiqueta: etiquetas[clave] ?? clave, valor: valor === null ? 'No registrado' : typeof valor === 'string' ? valor.replace(/_/g, ' ') : valor }));
  }
}
