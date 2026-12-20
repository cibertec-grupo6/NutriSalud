import { TrazabilidadDialogComponent } from './trazabilidad-dialog.component';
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
  claseClasificacionIMC,
  claseEstadoEvaluacion,
  codigoEvaluacion,
  EvaluacionIMCResponse,
  etiquetaClasificacionIMC,
  formatearFechaEvaluacion,
  formatearHoraRegistro,
} from '../../../core/models/evaluacion.model';
import { EvaluacionService } from '../../../core/services/evaluacion.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { ClasificacionIMCDialogComponent } from './clasificacion-imc-dialog.component';


import { TokenStorageService } from '../../../core/services/token-storage.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EMPTY, switchMap } from 'rxjs';


@Component({
  selector: 'app-evaluacion-imc-detalle',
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
          <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">Detalle de evaluación IMC</h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ codigoEvaluacion('IMC', evaluacion.id) }} · {{ evaluacion.nombreTrabajador }} ·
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
              <div class="rounded-lg bg-[#F4F7FA] p-3">
                <dt class="text-xs font-medium text-slate-500">Peso (kg)</dt>
                <dd class="mt-1 text-sm font-semibold text-slate-800">
                  {{ evaluacion.pesoKg | number: '1.1-1' }}
                </dd>
              </div>
              <div class="rounded-lg bg-[#F4F7FA] p-3">
                <dt class="text-xs font-medium text-slate-500">Talla (m)</dt>
                <dd class="mt-1 text-sm font-semibold text-slate-800">
                  {{ evaluacion.tallaM | number: '1.2-2' }}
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
              @if (evaluacion.estado === 'PENDIENTE' && permitirEdicion()) {
                <button mat-flat-button type="button" class="ns-primary-button" [routerLink]="['editar']">
                  <mat-icon class="!text-[18px]">edit</mat-icon>
                  Corregir medición
                </button>
              }
              
			  
			  @if (puedeComunicar) {

			    @if (evaluacion.estado === 'PENDIENTE') {
			      <button mat-flat-button type="button"
			        class="ns-primary-button"
			        [disabled]="procesando()"
			        (click)="aprobarResultado()">
			        <mat-icon>check_circle</mat-icon>
			        Aprobar evaluación
			      </button>
			    }

			    @if (evaluacion.estado === 'APROBADO') {
			      <button mat-flat-button type="button"
			        class="ns-primary-button"
			        [disabled]="procesando()"
			        (click)="enviarResultado()">
			        <mat-icon>mail</mat-icon>
			        Enviar resultado por correo
			      </button>
			    }

			    @if (evaluacion.estado === 'ENVIADO') {
			      <span class="flex items-center gap-2 text-sm font-semibold text-green-700">
			        <mat-icon>mark_email_read</mat-icon>
			        Resultado enviado
			      </span>
			    }

			    @if (procesando()) {
			      <mat-spinner [diameter]="22" />
			    }
			  }
			  
			  
			  @if (puedeConsultarTrazabilidad) {
                <button mat-stroked-button type="button" (click)="abrirTrazabilidad(evaluacion.id)">
                  <mat-icon>history</mat-icon> Ver trazabilidad
                </button>
              }
              <button mat-stroked-button type="button" [routerLink]="volverUrl()">Volver al listado</button>
            </div>
          </div>

          <aside class="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 class="!text-base !font-semibold !leading-6 text-[#00365A]">Resultado</h2>
            <p class="mt-4 text-4xl font-bold text-[#00365A]">
              {{ evaluacion.imcCalculado | number: '1.1-1' }} kg/m²
            </p>
            <span
              class="mt-3 inline-flex rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset"
              [class]="claseClasificacionIMC(evaluacion.clasificacion)"
            >
              {{ etiquetaClasificacionIMC(evaluacion.clasificacion) }}
            </span>
            <p class="mt-4 text-sm font-medium text-slate-700">IMC = peso ÷ (talla × talla)</p>
            <button mat-stroked-button type="button" class="mt-4" (click)="abrirTabla()">
              <mat-icon class="!text-[18px]">table_chart</mat-icon>
              Ver tabla de referencia
            </button>
          </aside>
        </div>
        } @else {
          <div class="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-[#C8102E]">
            No se encontró la evaluación solicitada.
            <button mat-button type="button" routerLink="../">Volver al listado</button>
          </div>
        }
      }
    </section>
  `,
})
export class EvaluacionIMCDetalleComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);
  private readonly evaluacionService = inject(EvaluacionService);

  readonly evaluacion = signal<EvaluacionIMCResponse | null>(null);
  readonly cargando = signal(true);
  readonly permitirEdicion = signal(true);
  readonly volverUrl = signal('/enfermera/imc');

  
  readonly procesando = signal(false);
  readonly puedeComunicar =
    this.route.snapshot.data['permitirEdicion'] === false &&
    inject(TokenStorageService).getRol() === 'MEDICO';
  
  protected readonly formatearFechaEvaluacion = formatearFechaEvaluacion;
  protected readonly formatearHoraRegistro = formatearHoraRegistro;
  protected readonly etiquetaClasificacionIMC = etiquetaClasificacionIMC;
  protected readonly claseClasificacionIMC = claseClasificacionIMC;
  protected readonly claseEstadoEvaluacion = claseEstadoEvaluacion;
  protected readonly codigoEvaluacion = codigoEvaluacion;

  constructor() {
    this.permitirEdicion.set(this.route.snapshot.data['permitirEdicion'] ?? true);
    this.volverUrl.set(this.route.snapshot.data['volverUrl'] ?? '/enfermera/imc');
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.evaluacionService
      .obtenerIMC(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (evaluacion) => this.evaluacion.set(evaluacion),
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  
  aprobarResultado(): void {
    this.ejecutarComunicacion('aprobar');
  }

  enviarResultado(): void {
    this.ejecutarComunicacion('enviar');
  }

  private ejecutarComunicacion(accion: 'aprobar' | 'enviar'): void {
    const evaluacion = this.evaluacion();

    if (!evaluacion || !this.puedeComunicar || this.procesando()) {
      return;
    }

    const aprobando = accion === 'aprobar';

    if (
      evaluacion.estado !== (aprobando ? 'PENDIENTE' : 'APROBADO')
    ) {
      return;
    }

    this.procesando.set(true);

    const confirmacion = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: aprobando ? 'Aprobar evaluación' : 'Enviar resultado',
        mensaje: aprobando
          ? `¿Deseas aprobar la evaluación IMC de ${evaluacion.nombreTrabajador}?`
          : `¿Deseas enviar el resultado IMC al correo registrado de ${evaluacion.nombreTrabajador}?`,
        confirmarTexto: aprobando ? 'Aprobar' : 'Enviar',
        cancelarTexto: 'Cancelar',
      },
      width: '100%',
      maxWidth: '440px',
    });

    confirmacion.afterClosed()
      .pipe(
        switchMap((confirmado) => {
          if (!confirmado) {
            return EMPTY;
          }

          return aprobando
            ? this.evaluacionService.aprobarIMC(evaluacion.id)
            : this.evaluacionService.enviarIMC(evaluacion.id);
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesando.set(false)),
      )
      .subscribe({
        next: (resultado) => {
          this.evaluacion.set(resultado);

          this.snackBar.open(
            aprobando
              ? 'Evaluación aprobada correctamente.'
              : 'Correo aceptado por el servidor de envío.',
            'Cerrar',
            { duration: 5000 },
          );
        },
        error: (error: HttpErrorResponse) =>
          mostrarErrorHttp(error, this.snackBar),
      });
  }
  
  
  readonly puedeConsultarTrazabilidad = this.route.snapshot.data['permitirEdicion'] === false && inject(TokenStorageService).getRol() === 'MEDICO';

  abrirTrazabilidad(id: number): void {
    if (!this.puedeConsultarTrazabilidad) return;
    this.dialog.open(TrazabilidadDialogComponent, {
      data: { tipo: 'imc', id }, width: '760px', maxWidth: '95vw', maxHeight: '90vh',
    });
  }

  abrirTabla(): void {
    this.dialog.open(ClasificacionIMCDialogComponent, {
      width: '100%',
      maxWidth: '640px',
      autoFocus: false,
    });
  }
}
