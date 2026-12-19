import { TokenStorageService } from '../../../core/services/token-storage.service';
import { TrazabilidadDialogComponent } from '../../shared/evaluaciones/trazabilidad-dialog.component';
import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  claseClasificacionSalto,
  claseEstadoEvaluacion,
  codigoEvaluacion,
  EvaluacionSaltoResponse,
  etiquetaClasificacionSalto,
  formatearFechaEvaluacion,
  formatearHoraRegistro,
} from '../../../core/models/evaluacion.model';
import { EvaluacionService } from '../../../core/services/evaluacion.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { ClasificacionSaltoDialogComponent } from './clasificacion-salto-dialog.component';

@Component({
  selector: 'app-evaluacion-salto-detalle',
  standalone: true,
  imports: [DecimalPipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      @if (cargando()) {
        <div class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" />
          Cargando la evaluación...
        </div>
      } @else {
        @if (evaluacion(); as evaluacion) {
        <header>
          <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">
            Detalle de evaluación de salto vertical
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ codigoEvaluacion('SV', evaluacion.id) }} · {{ evaluacion.nombreTrabajador }} ·
            {{ evaluacion.documentoTrabajador }} · {{ evaluacion.razonSocialEmpresa }}
          </p>
        </header>

		<div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
		<div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
		  <h2 class="!text-base !font-semibold !leading-6 text-[#00365A]">Mediciones registradas</h2>

		  <dl class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

		    <div class="rounded-lg bg-[#F4F7FA] p-3">
		      <dt class="text-xs font-medium text-slate-500">Fecha de evaluación</dt>
		      <dd class="mt-1 text-sm font-semibold text-slate-800">
		        {{ formatearFechaEvaluacion(evaluacion.fechaEvaluacion) }}
		      </dd>
		    </div>

		    <!-- HU13: Protocolo utilizado en la prueba de salto. -->
		    <div class="rounded-lg bg-[#F4F7FA] p-3">
		      <dt class="text-xs font-medium text-slate-500">Protocolo utilizado</dt>
		      <dd class="mt-1 text-sm font-semibold text-slate-800">
		        {{ evaluacion.protocolo }}
		      </dd>
		    </div>

		    <div class="rounded-lg bg-[#F4F7FA] p-3">
		      <dt class="text-xs font-medium text-slate-500">Alcance en reposo (cm)</dt>
		      <dd class="mt-1 text-sm font-semibold text-slate-800">
		        {{ evaluacion.alcanceReposoCm | number: '1.1-1' }}
		      </dd>
		    </div>

		    <div class="rounded-lg bg-[#F4F7FA] p-3">
		      <dt class="text-xs font-medium text-slate-500">Alcance en salto (cm)</dt>
		      <dd class="mt-1 text-sm font-semibold text-slate-800">
		        {{ evaluacion.alcanceSaltoCm | number: '1.1-1' }}
		      </dd>
		    </div>
              <div class="rounded-lg bg-[#F4F7FA] p-3">
                <dt class="text-xs font-medium text-slate-500">Evaluador</dt>
                <dd class="mt-1 text-sm font-semibold text-slate-800">
                  {{ evaluacion.nombreEvaluador }} · {{ evaluacion.cargoEvaluador }}
                </dd>
              </div>
              <div class="rounded-lg bg-[#F4F7FA] p-3">
                <dt class="text-xs font-medium text-slate-500">Estado</dt>
                <dd class="mt-1">
                  <span
                    class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset"
                    [class]="claseEstadoEvaluacion(evaluacion.estado)"
                  >
                    {{ evaluacion.estado }}
                  </span>
                </dd>
              </div>
              <div class="rounded-lg bg-[#F4F7FA] p-3">
                <dt class="text-xs font-medium text-slate-500">Hora de registro</dt>
                <dd class="mt-1 text-sm font-semibold text-slate-800">
                  {{ formatearHoraRegistro(evaluacion.fechaRegistro) || '—' }}
                </dd>
              </div>
            </dl>
			<div class="mt-5 flex flex-wrap gap-3">
			  @if (permitirEdicion && evaluacion.estado === 'PENDIENTE') {
			    <button mat-flat-button type="button" class="ns-primary-button" [routerLink]="['editar']">
			      <mat-icon class="!text-[18px]">edit</mat-icon>
			      Corregir medición
			    </button>
			  }
			  @if (puedeConsultarTrazabilidad) {
                <button mat-stroked-button type="button" (click)="abrirTrazabilidad(evaluacion.id)">
                  <mat-icon>history</mat-icon> Ver trazabilidad
                </button>
              }
              <button mat-stroked-button type="button" [routerLink]="volverUrl">
			    Volver al listado
			  </button>
			</div>
			</div>

			<aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
			  <h2 class="!text-base !font-semibold !leading-6 text-[#00365A]">Resultado</h2>
			  <p class="mt-4 text-4xl font-bold text-[#00365A]">
			    {{ evaluacion.alturaSaltoCm | number: '1.1-1' }} cm
			  </p>
			  <span
			    class="mt-3 inline-flex rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset"
			    [class]="claseClasificacionSalto(evaluacion.clasificacionRendimiento)"
			  >
			    {{ etiquetaClasificacionSalto(evaluacion.clasificacionRendimiento) }}
			  </span>
			  <p class="mt-4 text-sm font-medium text-slate-700">
			    Altura de salto = alcance en salto − alcance en reposo
			  </p>
			  <button mat-stroked-button type="button" class="mt-4" (click)="abrirTabla()">
			    <mat-icon class="!text-[18px]">table_chart</mat-icon>
			    Ver tabla de referencia
			  </button>
			</aside>
			</div>
			} @else {
			  <div class="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-[#C8102E]">
			    No se encontró la evaluación solicitada.
			    <button mat-button type="button" [routerLink]="volverUrl">Volver al listado</button>
			  </div>
			}
			}
			</section>
			`,
			})
export class EvaluacionSaltoDetalleComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);
  
  
  
  private readonly evaluacionService = inject(EvaluacionService);

  // Determina si la pantalla permite corregir mediciones.
  readonly permitirEdicion =
    this.route.snapshot.data['permitirEdicion'] !== false;

  // Define la ruta de regreso según el perfil.
  readonly volverUrl =
    this.route.snapshot.data['volverUrl'] ??
    '/enfermera/salto-vertical';

  
  
  
  readonly evaluacion = signal<EvaluacionSaltoResponse | null>(null);
  readonly cargando = signal(true);

  protected readonly formatearFechaEvaluacion = formatearFechaEvaluacion;
  protected readonly formatearHoraRegistro = formatearHoraRegistro;
  protected readonly etiquetaClasificacionSalto = etiquetaClasificacionSalto;
  protected readonly claseClasificacionSalto = claseClasificacionSalto;
  protected readonly claseEstadoEvaluacion = claseEstadoEvaluacion;
  protected readonly codigoEvaluacion = codigoEvaluacion;

  
  
  
  
  
  
  
  constructor() {
    // Obtiene el identificador de la evaluación.
    const id = Number(this.route.snapshot.paramMap.get('id'));

    // Obtiene el identificador del trabajador.
    const trabajadorId = Number(
      this.route.snapshot.paramMap.get('trabajadorId')
    );

    // Enfermería conserva su consulta original.
    // El médico utiliza la consulta de la HU13.
    const consulta$ = this.permitirEdicion
      ? this.evaluacionService.obtenerSalto(id)
      : this.evaluacionService.consultarSalto(id, trabajadorId);

    consulta$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (evaluacion) => this.evaluacion.set(evaluacion),
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  readonly puedeConsultarTrazabilidad = this.route.snapshot.data['permitirEdicion'] === false && inject(TokenStorageService).getRol() === 'MEDICO';

  abrirTrazabilidad(id: number): void {
    if (!this.puedeConsultarTrazabilidad) return;
    this.dialog.open(TrazabilidadDialogComponent, {
      data: { tipo: 'salto', id }, width: '760px', maxWidth: '95vw', maxHeight: '90vh',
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
