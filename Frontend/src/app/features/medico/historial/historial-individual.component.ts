import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { finalize } from 'rxjs';
import {
  EvolucionTrabajador,
  MetadatosEvaluacion,
  PuntoEvolucion,
  TipoEvaluacionFiltro,
} from '../../../core/models/dashboard.model';
import { EmpresaResponse } from '../../../core/models/empresa.model';
import { formatearFechaEvaluacion } from '../../../core/models/evaluacion.model';
import { TrabajadorResponse } from '../../../core/models/trabajador.model';
import { DashboardService } from '../../../core/services/dashboard.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';

interface ResumenTipo {
  readonly actual: number | null;
  readonly promedio: number;
  readonly clasificacion: string | null;
  readonly total: number;
  readonly unidad: string;
  readonly etiqueta: string;
}

interface FilaEvolucion {
  readonly evaluacionId: number;
  readonly fecha: string;
  readonly valor: number;
  readonly clasificacion: string;
  readonly estado: string;
  readonly variacion: number | null;
  readonly direccion: 'up' | 'down' | 'same';
}

const ETIQUETAS_CLASIFICACION: Record<string, string> = {
  BAJO_PESO: 'Bajo peso',
  NORMAL: 'Normal',
  SOBREPESO: 'Sobrepeso',
  OBESIDAD: 'Obesidad',
  DEFICIENTE: 'Deficiente',
  REGULAR: 'Regular',
  BUENO: 'Bueno',
  MUY_BUENO: 'Muy bueno',
  EXCELENTE: 'Excelente',
};

@Component({
  selector: 'app-historial-individual',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressSpinnerModule,
    BaseChartDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      <header>
        <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">
          Historial individual
        </h1>
        <p class="mt-1 text-sm text-slate-500">
          Evolución clínica del trabajador por empresa autorizada.
        </p>
      </header>

      <!-- Filtros en cascada -->
      <div class="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
        <label class="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Empresa autorizada
          <select
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal normal-case tracking-normal text-slate-800 disabled:bg-slate-50"
            [ngModel]="empresaId()"
            (ngModelChange)="seleccionarEmpresa($event)"
            [disabled]="cargandoEmpresas()"
          >
            <option [ngValue]="null">Seleccione una empresa</option>
            @for (empresa of empresas(); track empresa.id) {
              <option [ngValue]="empresa.id">{{ empresa.razonSocial }}</option>
            }
          </select>
        </label>

        <label class="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Trabajador
          <select
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal normal-case tracking-normal text-slate-800 disabled:bg-slate-50"
            [ngModel]="trabajadorId()"
            (ngModelChange)="seleccionarTrabajador($event)"
            [disabled]="!empresaId() || cargandoTrabajadores()"
          >
            <option [ngValue]="null">
              {{ cargandoTrabajadores() ? 'Cargando trabajadores...' : 'Seleccione un trabajador' }}
            </option>
            @for (trabajador of trabajadores(); track trabajador.id) {
              <option [ngValue]="trabajador.id">
                {{ trabajador.apellidos }}, {{ trabajador.nombres }} — {{ trabajador.documentoIdentidad }}
              </option>
            }
          </select>
        </label>
      </div>

      @if (cargandoEmpresas()) {
        <div class="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" /> Cargando empresas autorizadas...
        </div>
      } @else if (empresas().length === 0) {
        <div class="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
          No tienes empresas asignadas. Solicita al administrador que asigne al menos una empresa a tu usuario.
        </div>
      } @else if (!empresaId()) {
        <div class="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Selecciona una empresa para consultar su historial.
        </div>
      } @else if (cargandoTrabajadores()) {
        <div class="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" /> Cargando trabajadores...
        </div>
      } @else if (trabajadores().length === 0) {
        <div class="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          La empresa seleccionada no tiene trabajadores registrados.
        </div>
      } @else if (!trabajadorId()) {
        <div class="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Selecciona un trabajador para ver su evolución.
        </div>
      } @else if (cargandoEvolucion()) {
        <div class="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" /> Cargando evolución del trabajador...
        </div>
      } @else {
        @if (evolucion(); as ev) {
        <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="!text-lg !font-semibold text-[#00365A]">{{ ev.nombreTrabajador }}</h2>
            <p class="text-xs text-slate-500">
              {{ ev.nombreEmpresa }} · Documento {{ ev.documentoIdentidad }}
            </p>
          </div>

          <mat-button-toggle-group
            [value]="tipo()"
            (change)="cambiarTipo($event.value)"
            hideSingleSelectionIndicator
            class="ns-toggle-group"
          >
            <mat-button-toggle value="IMC">IMC</mat-button-toggle>
            <mat-button-toggle value="SALTO">Salto vertical</mat-button-toggle>
          </mat-button-toggle-group>
        </div>

        <!-- Resumen del tipo activo -->
        @if (resumenActual(); as resumen) {
          <div class="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Valor actual</p>
              <p class="mt-1 text-2xl font-bold text-[#00365A]">
                @if (resumen.actual !== null) {
                  {{ resumen.actual | number: '1.2-2' }}
                } @else {
                  —
                }
                <span class="text-sm font-medium text-slate-400">{{ resumen.unidad }}</span>
              </p>
              <p class="mt-0.5 text-xs text-slate-500">{{ resumen.clasificacion ? etiquetaClasificacion(resumen.clasificacion) : 'Sin clasificación' }}</p>
            </article>

            <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Promedio</p>
              <p class="mt-1 text-2xl font-bold text-[#00365A]">
                {{ resumen.promedio | number: '1.2-2' }}
                <span class="text-sm font-medium text-slate-400">{{ resumen.unidad }}</span>
              </p>
            </article>

            <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Evaluaciones</p>
              <p class="mt-1 text-2xl font-bold text-[#00365A]">{{ resumen.total }}</p>
              <p class="mt-0.5 text-xs text-slate-500">n = {{ tamanoMuestra() }} comparables</p>
            </article>

            <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Protocolo</p>
              <p class="mt-1 text-sm font-semibold text-[#00365A]">{{ metadatos()?.protocolo ?? '—' }}</p>
              <p class="mt-0.5 text-xs text-slate-500">{{ metadatos()?.unidadResultado ?? '' }}</p>
            </article>
          </div>
        }

        <!-- Metadatos visibles (HU16 CA02) -->
        @if (metadatos(); as meta) {
          <div class="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="flex items-center gap-2">
              <mat-icon class="!h-5 !w-5 !text-[20px] text-[#00365A]">science</mat-icon>
              <h3 class="!text-sm !font-semibold text-[#00365A]">Metadatos de la evaluación</h3>
            </div>
            <dl class="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div class="rounded-lg bg-slate-50 px-3 py-2">
                <dt class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Protocolo</dt>
                <dd class="mt-0.5 text-slate-700">{{ meta.protocolo }}</dd>
              </div>
              <div class="rounded-lg bg-slate-50 px-3 py-2">
                <dt class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Fórmula</dt>
                <dd class="mt-0.5 text-slate-700">{{ meta.formula }}</dd>
              </div>
              <div class="rounded-lg bg-slate-50 px-3 py-2">
                <dt class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Unidad de resultado</dt>
                <dd class="mt-0.5 text-slate-700">{{ meta.unidadResultado }}</dd>
              </div>
            </dl>
          </div>

          <!-- HU16 CA02: advertencia de comparabilidad -->
          @if (!meta.comparable || meta.advertenciaCompatibilidad) {
            <div class="mt-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <mat-icon class="!h-5 !w-5 !text-[20px] shrink-0 text-amber-600">warning_amber</mat-icon>
              <div>
                <p class="text-sm font-semibold text-amber-900">Mediciones no estrictamente comparables</p>
                <p class="mt-0.5 text-sm text-amber-800">
                  {{ meta.advertenciaCompatibilidad || 'El protocolo o la unidad de las mediciones no coinciden completamente.' }}
                </p>
              </div>
            </div>
          }

          <!-- HU16 CA03: datos insuficientes -->
          @if (!meta.suficientesDatos) {
            <div class="mt-4 flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-5">
              <mat-icon class="!h-5 !w-5 !text-[20px] shrink-0 text-sky-600">insights</mat-icon>
              <div>
                <p class="text-sm font-semibold text-sky-900">Aún no hay una tendencia comparable</p>
                <p class="mt-1 text-sm text-sky-800">
                  {{ meta.mensajeInsuficiente || 'Se requieren al menos 2 evaluaciones compatibles para mostrar la evolución.' }}
                </p>
                <p class="mt-2 text-xs font-medium text-sky-700">
                  Evaluaciones compatibles: n = {{ meta.tamanoMuestra }}
                </p>
              </div>
            </div>
          } @else {
            <!-- HU16 CA01: gráfico cronológico -->
            <div class="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 class="!text-sm !font-semibold text-[#00365A]">Evolución cronológica</h3>
                <span class="rounded-full bg-[#00365A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#00365A]">
                  n = {{ meta.tamanoMuestra }} · {{ meta.unidadResultado }}
                </span>
              </div>
              <div class="relative h-72 w-full">
                <canvas
                  baseChart
                  [type]="'line'"
                  [data]="chartData()"
                  [options]="chartOptions()"
                ></canvas>
              </div>
            </div>

            <!-- HU16 CA01: tabla comparativa -->
            <div class="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div class="border-b border-slate-100 px-5 py-3">
                <h3 class="!text-sm !font-semibold text-[#00365A]">Comparativo de mediciones</h3>
              </div>
              <div class="overflow-x-auto">
                <table class="min-w-full text-left text-sm">
                  <thead class="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                    <tr>
                      <th class="px-5 py-2.5 font-semibold">Fecha</th>
                      <th class="px-5 py-2.5 font-semibold">Valor</th>
                      <th class="px-5 py-2.5 font-semibold">Clasificación</th>
                      <th class="px-5 py-2.5 font-semibold">Estado</th>
                      <th class="px-5 py-2.5 font-semibold">Variación</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (fila of filas(); track fila.evaluacionId) {
                      <tr class="border-t border-slate-100">
                        <td class="px-5 py-3 text-slate-600">{{ formatearFecha(fila.fecha) }}</td>
                        <td class="px-5 py-3 font-semibold text-[#00365A]">
                          {{ fila.valor | number: '1.2-2' }} <span class="text-xs font-normal text-slate-400">{{ meta.unidadResultado }}</span>
                        </td>
                        <td class="px-5 py-3 text-slate-600">{{ etiquetaClasificacion(fila.clasificacion) }}</td>
                        <td class="px-5 py-3">
                          <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                            {{ fila.estado }}
                          </span>
                        </td>
                        <td class="px-5 py-3">
                          @if (fila.variacion === null) {
                            <span class="text-slate-400">—</span>
                          } @else {
                            <span class="inline-flex items-center gap-1 font-medium text-slate-600">
                              <mat-icon class="!h-4 !w-4 !text-[16px]">
                                {{ fila.direccion === 'up' ? 'trending_up' : (fila.direccion === 'down' ? 'trending_down' : 'trending_flat') }}
                              </mat-icon>
                              {{ fila.variacion > 0 ? '+' : '' }}{{ fila.variacion | number: '1.2-2' }}
                            </span>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
        }

        <!-- Alertas médicas -->
        @if (ev.alertas.length > 0) {
          <div class="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
            <div class="flex items-center gap-2">
              <mat-icon class="!h-5 !w-5 !text-[20px] text-[#C8102E]">health_and_safety</mat-icon>
              <h3 class="!text-sm !font-semibold text-[#C8102E]">Alertas médicas</h3>
            </div>
            <ul class="mt-2 space-y-1.5 text-sm text-red-800">
              @for (alerta of ev.alertas; track alerta) {
                <li>{{ alerta }}</li>
              }
            </ul>
          </div>
        }
        } @else {
          <div class="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-[#C8102E]">
            No se pudo cargar la evolución del trabajador. Vuelve a seleccionarlo para reintentar.
          </div>
        }
      }
    </section>
  `,
})
export class HistorialIndividualComponent {
  private readonly dashboardService = inject(DashboardService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly empresas = signal<EmpresaResponse[]>([]);
  readonly trabajadores = signal<TrabajadorResponse[]>([]);
  readonly empresaId = signal<number | null>(null);
  readonly trabajadorId = signal<number | null>(null);
  readonly tipo = signal<TipoEvaluacionFiltro>('IMC');
  readonly evolucion = signal<EvolucionTrabajador | null>(null);

  readonly cargandoEmpresas = signal(true);
  readonly cargandoTrabajadores = signal(false);
  readonly cargandoEvolucion = signal(false);

  readonly formatearFecha = formatearFechaEvaluacion;

  readonly metadatos = computed<MetadatosEvaluacion | null>(() => {
    const evolucion = this.evolucion();
    if (!evolucion) {
      return null;
    }
    return this.tipo() === 'IMC' ? evolucion.metadatosIMC : evolucion.metadatosSalto;
  });

  readonly tamanoMuestra = computed(() => this.metadatos()?.tamanoMuestra ?? 0);

  readonly resumenActual = computed<ResumenTipo | null>(() => {
    const evolucion = this.evolucion();
    if (!evolucion) {
      return null;
    }
    if (this.tipo() === 'IMC') {
      return {
        actual: evolucion.imcActual,
        promedio: evolucion.imcPromedio,
        clasificacion: evolucion.clasificacionActual,
        total: evolucion.totalEvaluacionesIMC,
        unidad: evolucion.metadatosIMC.unidadResultado,
        etiqueta: 'IMC',
      };
    }
    return {
      actual: evolucion.alturaSaltoActualCm,
      promedio: evolucion.alturaSaltoPromedioCm,
      clasificacion: evolucion.clasificacionSaltoActual,
      total: evolucion.totalEvaluacionesSalto,
      unidad: evolucion.metadatosSalto.unidadResultado,
      etiqueta: 'Salto vertical',
    };
  });

  private readonly puntos = computed<PuntoEvolucion[]>(() => {
    const evolucion = this.evolucion();
    if (!evolucion) {
      return [];
    }
    return this.tipo() === 'IMC' ? evolucion.evolucionIMC : evolucion.evolucionSalto;
  });

  readonly chartData = computed<ChartData<'line'>>(() => {
    const puntos = this.puntos();
    return {
      labels: puntos.map((punto) => this.formatearFecha(punto.fecha)),
      datasets: [
        {
          data: puntos.map((punto) => punto.valor),
          label: this.tipo() === 'IMC' ? 'IMC' : 'Salto vertical',
          borderColor: '#00365A',
          backgroundColor: 'rgba(0, 54, 90, 0.08)',
          pointBackgroundColor: '#D90429',
          pointBorderColor: '#FFFFFF',
          pointRadius: 4,
          pointHoverRadius: 6,
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
        },
      ],
    };
  });

  readonly chartOptions = computed<ChartOptions<'line'>>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748B', maxRotation: 0, autoSkip: true },
      },
      y: {
        beginAtZero: false,
        title: {
          display: true,
          text: this.metadatos()?.unidadResultado ?? '',
          color: '#64748B',
        },
        ticks: { color: '#64748B' },
        grid: { color: 'rgba(148, 163, 184, 0.25)' },
      },
    },
  }));

  readonly filas = computed<FilaEvolucion[]>(() => {
    const puntos = this.puntos();
    return puntos.map((punto, indice) => {
      const anterior = indice > 0 ? puntos[indice - 1] : null;
      const variacion = anterior
        ? Math.round((punto.valor - anterior.valor) * 100) / 100
        : null;

      return {
        evaluacionId: punto.evaluacionId,
        fecha: punto.fecha,
        valor: punto.valor,
        clasificacion: punto.clasificacion,
        estado: punto.estado ?? '—',
        variacion,
        direccion: variacion === null || variacion === 0 ? 'same' : variacion > 0 ? 'up' : 'down',
      };
    });
  });

  constructor() {
    this.cargarEmpresas();
  }

  seleccionarEmpresa(empresaId: number | null): void {
    this.empresaId.set(empresaId);
    this.trabajadorId.set(null);
    this.trabajadores.set([]);
    this.evolucion.set(null);

    if (!empresaId) {
      return;
    }

    this.cargandoTrabajadores.set(true);
    this.dashboardService
      .listarTrabajadoresAutorizados(empresaId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoTrabajadores.set(false)),
      )
      .subscribe({
        next: (trabajadores) => {
          this.trabajadores.set(trabajadores);
          if (trabajadores.length === 1) {
            this.seleccionarTrabajador(trabajadores[0].id);
          }
        },
        error: (error) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  seleccionarTrabajador(trabajadorId: number | null): void {
    this.trabajadorId.set(trabajadorId);
    this.evolucion.set(null);

    if (!trabajadorId) {
      return;
    }

    this.cargandoEvolucion.set(true);
    this.dashboardService
      .obtenerEvolucion(trabajadorId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoEvolucion.set(false)),
      )
      .subscribe({
        next: (evolucion) => {
          this.evolucion.set(evolucion);
          this.tipo.set(evolucion.totalEvaluacionesIMC === 0 && evolucion.totalEvaluacionesSalto > 0 ? 'SALTO' : 'IMC');
        },
        error: (error) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  cambiarTipo(tipo: TipoEvaluacionFiltro): void {
    this.tipo.set(tipo);
  }

  etiquetaClasificacion(clasificacion: string): string {
    return ETIQUETAS_CLASIFICACION[clasificacion] ?? clasificacion;
  }

  private cargarEmpresas(): void {
    this.cargandoEmpresas.set(true);
    this.dashboardService
      .listarEmpresasAutorizadas()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoEmpresas.set(false)),
      )
      .subscribe({
        next: (empresas) => {
          this.empresas.set(empresas);
          if (empresas.length === 1) {
            this.seleccionarEmpresa(empresas[0].id);
          }
        },
        error: (error) => mostrarErrorHttp(error, this.snackBar),
      });
  }
}
