import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  claseEstadoEvaluacion,
  codigoEvaluacion,
  EvaluacionSaltoResponse,
  etiquetaClasificacionSalto,
  formatearFechaEvaluacion,
  formatearFechaRegistro,
} from '../../../core/models/evaluacion.model';
import { EvaluacionService } from '../../../core/services/evaluacion.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { ClasificacionSaltoDialogComponent } from './clasificacion-salto-dialog.component';

@Component({
  selector: 'app-evaluaciones-salto-list',
  standalone: true,
  imports: [DecimalPipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      <header>
        <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">Evaluaciones de Salto Vertical</h1>
        <p class="mt-1 text-sm text-slate-500">
          Consulta las evaluaciones registradas o abre el formulario de una nueva evaluación.
        </p>
      </header>

      <div class="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Evaluaciones registradas
            </p>
            <p class="mt-1 text-3xl font-bold text-[#00365A]">{{ evaluaciones().length }}</p>
          </div>
          <div class="flex flex-wrap gap-3">
            <button mat-stroked-button type="button" (click)="abrirTabla()">
              <mat-icon class="!text-[18px]">table_chart</mat-icon>
              Tabla de clasificación
            </button>
            <button mat-flat-button type="button" class="ns-primary-button" routerLink="nuevo">
              <mat-icon class="!text-[18px]">add</mat-icon>
              Registrar evaluación
            </button>
          </div>
        </div>
      </div>

      @if (cargando()) {
        <div class="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" />
          Cargando evaluaciones...
        </div>
      } @else if (error()) {
        <div class="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-[#C8102E]">
          No se pudieron cargar las evaluaciones.
          <button mat-button type="button" (click)="cargar()">Reintentar</button>
        </div>
      } @else if (evaluaciones().length === 0) {
        <div class="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <mat-icon class="!h-10 !w-10 !text-[40px] text-slate-300">fitness_center</mat-icon>
          <p class="mt-3 text-sm text-slate-500">Aún no hay evaluaciones de salto vertical registradas.</p>
        </div>
      } @else {
        <div class="mt-5 space-y-3">
          @for (evaluacion of evaluaciones(); track evaluacion.id) {
            <article class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <span class="text-sm font-medium text-slate-500">
                    {{
                      evaluacion.fechaRegistro
                        ? formatearFechaRegistro(evaluacion.fechaRegistro)
                        : formatearFechaEvaluacion(evaluacion.fechaEvaluacion)
                    }}
                  </span>
                  <span class="font-semibold text-[#00365A]">{{ evaluacion.nombreTrabajador }}</span>
                  <span class="text-sm text-slate-700">
                    {{ evaluacion.alturaSaltoCm | number: '1.1-1' }} cm ·
                    {{ etiquetaClasificacionSalto(evaluacion.clasificacionRendimiento) }}
                  </span>
                  <span
                    class="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset"
                    [class]="claseEstadoEvaluacion(evaluacion.estado)"
                  >
                    {{ evaluacion.estado }}
                  </span>
                </div>
                <button mat-stroked-button type="button" class="shrink-0" [routerLink]="[evaluacion.id]">
                  Ver ficha
                </button>
              </div>
              <p class="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                DNI {{ evaluacion.documentoTrabajador }} · {{ evaluacion.razonSocialEmpresa }} ·
                {{ codigoEvaluacion('SV', evaluacion.id) }}
              </p>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class EvaluacionesSaltoListComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly evaluacionService = inject(EvaluacionService);

  readonly evaluaciones = signal<EvaluacionSaltoResponse[]>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);

  protected readonly formatearFechaEvaluacion = formatearFechaEvaluacion;
  protected readonly formatearFechaRegistro = formatearFechaRegistro;
  protected readonly etiquetaClasificacionSalto = etiquetaClasificacionSalto;
  protected readonly claseEstadoEvaluacion = claseEstadoEvaluacion;
  protected readonly codigoEvaluacion = codigoEvaluacion;

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.evaluacionService
      .listarSalto()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (evaluaciones) => this.evaluaciones.set(evaluaciones),
        error: (error: HttpErrorResponse) => {
          this.error.set(true);
          mostrarErrorHttp(error, this.snackBar);
        },
      });
  }

  abrirTabla(): void {
    this.dialog.open(ClasificacionSaltoDialogComponent, {
      width: '100%',
      maxWidth: '680px',
      autoFocus: false,
    });
  }
}
