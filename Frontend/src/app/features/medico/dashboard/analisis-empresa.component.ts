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
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { finalize, forkJoin } from 'rxjs';
import {
  EstadisticasIMCEmpresa,
  EstadisticasSaltoEmpresa,
  ResumenDashboard,
  TendenciaEstadistica,
  TipoEvaluacionFiltro,
} from '../../../core/models/dashboard.model';
import { EmpresaResponse } from '../../../core/models/empresa.model';
import { formatearFechaEvaluacion } from '../../../core/models/evaluacion.model';
import { DashboardService } from '../../../core/services/dashboard.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';

interface DistribucionItem {
  readonly key: string;
  readonly label: string;
  readonly valor: number;
  readonly color: string;
}

interface VistaEstadisticas {
  readonly total: number;
  readonly promedio: number;
  readonly minimo: number;
  readonly maximo: number;
  readonly unidad: string;
  readonly totalTrabajadores: number;
  readonly trabajadoresEvaluados: number;
  readonly tamanoMuestra: number;
  readonly periodoInicio: string | null;
  readonly periodoFin: string | null;
  readonly protocolo: string;
  readonly formula: string;
  readonly unidadResultado: string;
  readonly nombreEmpresa: string;
  readonly distribucion: readonly DistribucionItem[];
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const ETIQUETAS_IMC: Record<string, string> = {
  BAJO_PESO: 'Bajo peso',
  NORMAL: 'Normal',
  SOBREPESO: 'Sobrepeso',
  OBESIDAD: 'Obesidad',
};

const ETIQUETAS_SALTO: Record<string, string> = {
  DEFICIENTE: 'Deficiente',
  REGULAR: 'Regular',
  BUENO: 'Bueno',
  MUY_BUENO: 'Muy bueno',
  EXCELENTE: 'Excelente',
};

@Component({
  selector: 'app-analisis-empresa',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    BaseChartDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <header class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="!text-lg !font-semibold text-[#00365A]">Indicadores y análisis por empresa</h2>
          <p class="mt-0.5 text-sm text-slate-500">
            Resultados agregados de las empresas autorizadas para tu usuario.
          </p>
        </div>
        @if (resumen(); as r) {
          <span class="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
            Muestra global: n = {{ r.tamanoMuestra }} · {{ periodoTexto(r.periodoInicio, r.periodoFin) }}
          </span>
        }
      </header>

      <!-- Filtros HU17 -->
      <div class="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 md:grid-cols-2 xl:grid-cols-5">
        <label class="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Empresa autorizada
          <select
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal normal-case tracking-normal text-slate-800 disabled:bg-slate-50"
            [ngModel]="empresaId()"
            (ngModelChange)="seleccionarEmpresa($event)"
            [disabled]="cargandoEmpresas()"
          >
            <option [ngValue]="null">Seleccione empresa</option>
            @for (empresa of empresas(); track empresa.id) {
              <option [ngValue]="empresa.id">{{ empresa.razonSocial }}</option>
            }
          </select>
        </label>

        <label class="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Tipo de evaluación
          <select
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal normal-case tracking-normal text-slate-800"
            [ngModel]="tipo()"
            (ngModelChange)="cambiarTipo($event)"
          >
            <option value="IMC">IMC</option>
            <option value="SALTO">Salto vertical</option>
          </select>
        </label>

        <label class="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Desde
          <input
            type="date"
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800"
            [ngModel]="fechaDesde()"
            (ngModelChange)="fechaDesde.set($event || null)"
          />
        </label>

        <label class="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Hasta
          <input
            type="date"
            class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800"
            [ngModel]="fechaHasta()"
            (ngModelChange)="fechaHasta.set($event || null)"
          />
        </label>

        <div class="flex items-end">
          <button
            mat-flat-button
            type="button"
            class="ns-primary-button w-full"
            [disabled]="!empresaId() || cargando()"
            (click)="analizar()"
          >
            <mat-icon class="!text-[18px]">query_stats</mat-icon>
            Analizar
          </button>
        </div>
      </div>

      @if (cargandoEmpresas()) {
        <div class="mt-4 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
          <mat-spinner [diameter]="20" /> Cargando empresas autorizadas...
        </div>
      } @else if (empresas().length === 0) {
        <div class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No tienes empresas asignadas. El administrador debe autorizar al menos una empresa para consultar indicadores.
        </div>
      } @else if (!empresaId()) {
        <div class="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          Selecciona una empresa para cargar sus indicadores.
        </div>
      } @else if (cargando()) {
        <div class="mt-4 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
          <mat-spinner [diameter]="22" /> Calculando indicadores y tendencia...
        </div>
      } @else {
        @if (vista(); as v) {
        <!-- Contexto global autorizado (HU18) -->
        @if (resumen(); as r) {
          <div class="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs sm:grid-cols-4 xl:grid-cols-7">
            <div><span class="block text-slate-400">Empresas</span><span class="font-semibold text-slate-700">{{ r.totalEmpresas }}</span></div>
            <div><span class="block text-slate-400">Trabajadores</span><span class="font-semibold text-slate-700">{{ r.totalTrabajadores }}</span></div>
            <div><span class="block text-slate-400">Evaluados</span><span class="font-semibold text-slate-700">{{ r.trabajadoresEvaluados }}</span></div>
            <div><span class="block text-slate-400">Pendientes</span><span class="font-semibold text-slate-700">{{ r.evaluacionesPendientes }}</span></div>
            <div><span class="block text-slate-400">Aprobadas</span><span class="font-semibold text-slate-700">{{ r.evaluacionesAprobadas }}</span></div>
            <div><span class="block text-slate-400">Enviadas</span><span class="font-semibold text-slate-700">{{ r.evaluacionesEnviadas }}</span></div>
            <div><span class="block text-slate-400">Hoy</span><span class="font-semibold text-slate-700">{{ r.evaluacionesHoy }}</span></div>
          </div>
        }

        <div class="mt-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="!text-base !font-semibold text-[#00365A]">{{ v.nombreEmpresa }}</h3>
            <p class="text-xs text-slate-500">
              {{ esIMC() ? 'IMC' : 'Salto vertical' }} · {{ v.protocolo }} · {{ v.unidadResultado }}
            </p>
          </div>
          <span class="rounded-full bg-[#00365A]/10 px-3 py-1 text-[11px] font-semibold text-[#00365A]">
            Periodo: {{ periodoTexto(v.periodoInicio, v.periodoFin) }}
          </span>
        </div>

        <!-- Tarjetas KPI HU17 CA02 + HU18 CA01/CA02 -->
        <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Total evaluaciones</p>
            <p class="mt-1 text-2xl font-bold text-[#00365A]">{{ v.total }}</p>
            <p class="mt-1 text-[11px] text-slate-500">n = {{ v.tamanoMuestra }} · {{ periodoTexto(v.periodoInicio, v.periodoFin) }}</p>
          </article>

          <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Promedio</p>
            <p class="mt-1 text-2xl font-bold text-[#00365A]">
              {{ v.promedio | number: '1.2-2' }}
              <span class="text-sm font-medium text-slate-400">{{ v.unidad }}</span>
            </p>
            <p class="mt-1 text-[11px] text-slate-500">n = {{ v.tamanoMuestra }} · {{ periodoTexto(v.periodoInicio, v.periodoFin) }}</p>
          </article>

          <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Mínimo</p>
            <p class="mt-1 text-2xl font-bold text-[#00365A]">
              {{ v.minimo | number: '1.2-2' }}
              <span class="text-sm font-medium text-slate-400">{{ v.unidad }}</span>
            </p>
            <p class="mt-1 text-[11px] text-slate-500">n = {{ v.tamanoMuestra }} · {{ periodoTexto(v.periodoInicio, v.periodoFin) }}</p>
          </article>

          <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Máximo</p>
            <p class="mt-1 text-2xl font-bold text-[#00365A]">
              {{ v.maximo | number: '1.2-2' }}
              <span class="text-sm font-medium text-slate-400">{{ v.unidad }}</span>
            </p>
            <p class="mt-1 text-[11px] text-slate-500">n = {{ v.tamanoMuestra }} · {{ periodoTexto(v.periodoInicio, v.periodoFin) }}</p>
          </article>

          <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Cobertura</p>
            <p class="mt-1 text-2xl font-bold text-[#00365A]">{{ cobertura() }}%</p>
            <p class="mt-1 text-[11px] text-slate-500">
              {{ v.trabajadoresEvaluados }} / {{ v.totalTrabajadores }} trabajadores · n = {{ v.tamanoMuestra }}
            </p>
          </article>
        </div>

        <!-- Estado vacío HU18 CA03 -->
        @if (v.tamanoMuestra === 0) {
          <div class="mt-4 flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-5">
            <mat-icon class="!h-5 !w-5 !text-[20px] shrink-0 text-sky-600">query_stats</mat-icon>
            <div>
              <p class="text-sm font-semibold text-sky-900">Sin resultados para el filtro seleccionado</p>
              <p class="mt-1 text-sm text-sky-800">
                No hay evaluaciones de {{ esIMC() ? 'IMC' : 'salto vertical' }} para
                {{ periodoTexto(v.periodoInicio, v.periodoFin) }}. Ajusta el rango de fechas o el tipo de evaluación.
              </p>
            </div>
          </div>
        } @else {
          <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <!-- Distribución por clasificación -->
            <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 class="!text-sm !font-semibold text-[#00365A]">Distribución por clasificación</h4>
                <span class="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                  n = {{ v.tamanoMuestra }} · {{ periodoTexto(v.periodoInicio, v.periodoFin) }}
                </span>
              </div>
              <div class="relative h-72 w-full">
                <canvas
                  baseChart
                  [type]="'doughnut'"
                  [data]="distribucionData()"
                  [options]="distribucionOptions"
                ></canvas>
              </div>
            </div>

            <!-- Tendencia mensual -->
            <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 class="!text-sm !font-semibold text-[#00365A]">Tendencia mensual</h4>
                <span class="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                  n = {{ tendencia()?.tamanoMuestra ?? 0 }} · {{ periodoTexto(v.periodoInicio, v.periodoFin) }}
                </span>
              </div>

              @if ((tendencia()?.puntos?.length ?? 0) === 0) {
                <div class="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                  {{ tendencia()?.mensaje || 'No hay datos de tendencia para el periodo seleccionado.' }}
                </div>
              } @else {
                <div class="relative h-72 w-full">
                  <canvas
                    baseChart
                    [type]="'line'"
                    [data]="tendenciaData()"
                    [options]="tendenciaOptions()"
                  ></canvas>
                </div>
              }
            </div>
          </div>

          <!-- Metadatos del indicador -->
          <div class="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-3">
            <div><span class="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Protocolo</span><span class="text-slate-700">{{ v.protocolo }}</span></div>
            <div><span class="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Fórmula</span><span class="text-slate-700">{{ v.formula }}</span></div>
            <div><span class="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">Unidad</span><span class="text-slate-700">{{ v.unidadResultado }}</span></div>
          </div>
        }
        } @else {
          <div class="mt-4 rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-[#C8102E]">
            No se pudieron cargar los indicadores de la empresa. Pulsa «Analizar» para reintentar.
          </div>
        }
      }
    </section>
  `,
})
export class AnalisisEmpresaComponent {
  private readonly dashboardService = inject(DashboardService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly empresas = signal<EmpresaResponse[]>([]);
  readonly empresaId = signal<number | null>(null);
  readonly tipo = signal<TipoEvaluacionFiltro>('IMC');
  readonly fechaDesde = signal<string | null>(null);
  readonly fechaHasta = signal<string | null>(null);

  readonly resumen = signal<ResumenDashboard | null>(null);
  readonly estadisticas = signal<EstadisticasIMCEmpresa | EstadisticasSaltoEmpresa | null>(null);
  readonly tendencia = signal<TendenciaEstadistica | null>(null);

  readonly cargandoEmpresas = signal(true);
  readonly cargando = signal(false);

  readonly esIMC = computed(() => this.tipo() === 'IMC');

  readonly distribucionOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#475569', boxWidth: 12, boxHeight: 12, padding: 14 },
      },
    },
  };

  readonly vista = computed<VistaEstadisticas | null>(() => {
    const estadisticas = this.estadisticas();
    if (!estadisticas) {
      return null;
    }

    if (this.esIMC()) {
      const imc = estadisticas as EstadisticasIMCEmpresa;
      return {
        total: imc.totalEvaluaciones,
        promedio: imc.imcPromedio,
        minimo: imc.imcMinimo,
        maximo: imc.imcMaximo,
        unidad: imc.unidadResultado,
        totalTrabajadores: imc.totalTrabajadores,
        trabajadoresEvaluados: imc.trabajadoresEvaluados,
        tamanoMuestra: imc.tamanoMuestra,
        periodoInicio: imc.periodoInicio,
        periodoFin: imc.periodoFin,
        protocolo: imc.protocolo,
        formula: imc.formula,
        unidadResultado: imc.unidadResultado,
        nombreEmpresa: imc.nombreEmpresa,
        distribucion: this.distribucionIMC(imc.distribucionClasificacion),
      };
    }

    const salto = estadisticas as EstadisticasSaltoEmpresa;
    return {
      total: salto.totalEvaluaciones,
      promedio: salto.alturaPromedioCm,
      minimo: salto.alturaMinimaCm,
      maximo: salto.alturaMaximaCm,
      unidad: salto.unidadResultado,
      totalTrabajadores: salto.totalTrabajadores,
      trabajadoresEvaluados: salto.trabajadoresEvaluados,
      tamanoMuestra: salto.tamanoMuestra,
      periodoInicio: salto.periodoInicio,
      periodoFin: salto.periodoFin,
      protocolo: salto.protocolo,
      formula: salto.formula,
      unidadResultado: salto.unidadResultado,
      nombreEmpresa: salto.nombreEmpresa,
      distribucion: this.distribucionSalto(salto.distribucionRendimiento),
    };
  });

  readonly cobertura = computed(() => {
    const vista = this.vista();
    if (!vista || vista.totalTrabajadores === 0) {
      return 0;
    }
    return Math.round((vista.trabajadoresEvaluados / vista.totalTrabajadores) * 100);
  });

  readonly distribucionData = computed<ChartData<'doughnut'>>(() => {
    const distribucion = this.vista()?.distribucion ?? [];
    return {
      labels: distribucion.map((item) => item.label),
      datasets: [
        {
          data: distribucion.map((item) => item.valor),
          backgroundColor: distribucion.map((item) => item.color),
          borderColor: '#FFFFFF',
          borderWidth: 2,
          hoverOffset: 4,
        },
      ],
    };
  });

  readonly tendenciaData = computed<ChartData<'line'>>(() => {
    const puntos = this.tendencia()?.puntos ?? [];
    return {
      labels: puntos.map((punto) => this.etiquetaPeriodo(punto.periodo)),
      datasets: [
        {
          data: puntos.map((punto) => punto.promedio),
          label: this.esIMC() ? 'IMC promedio' : 'Salto promedio',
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

  readonly tendenciaOptions = computed<ChartOptions<'line'>>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748B', maxRotation: 0, autoSkip: true },
      },
      y: {
        beginAtZero: false,
        title: { display: true, text: this.vista()?.unidadResultado ?? '', color: '#64748B' },
        ticks: { color: '#64748B' },
        grid: { color: 'rgba(148, 163, 184, 0.25)' },
      },
    },
  }));

  constructor() {
    this.cargarEmpresas();
  }

  seleccionarEmpresa(empresaId: number | null): void {
    this.empresaId.set(empresaId);
    this.estadisticas.set(null);
    this.tendencia.set(null);
    if (empresaId) {
      this.analizar();
    }
  }

  cambiarTipo(tipo: TipoEvaluacionFiltro): void {
    this.tipo.set(tipo);
    this.estadisticas.set(null);
    this.tendencia.set(null);
    if (this.empresaId()) {
      this.analizar();
    }
  }

  analizar(): void {
    const empresaId = this.empresaId();
    if (!empresaId) {
      return;
    }

    const filtros = { fechaDesde: this.fechaDesde(), fechaHasta: this.fechaHasta() };
    const estadisticas$ = this.esIMC()
      ? this.dashboardService.obtenerEstadisticasIMC(empresaId, filtros)
      : this.dashboardService.obtenerEstadisticasSalto(empresaId, filtros);

    this.cargando.set(true);
    forkJoin({
      resumen: this.dashboardService.obtenerResumen(filtros),
      estadisticas: estadisticas$,
      tendencia: this.dashboardService.obtenerTendencia(empresaId, this.tipo(), filtros),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: ({ resumen, estadisticas, tendencia }) => {
          this.resumen.set(resumen);
          this.estadisticas.set(estadisticas);
          this.tendencia.set(tendencia);
        },
        error: (error) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  periodoTexto(inicio: string | null, fin: string | null): string {
    if (!inicio && !fin) {
      return 'Todo el histórico';
    }
    if (inicio && fin) {
      return `${formatearFechaEvaluacion(inicio)} a ${formatearFechaEvaluacion(fin)}`;
    }
    if (inicio) {
      return `Desde ${formatearFechaEvaluacion(inicio)}`;
    }
    return `Hasta ${formatearFechaEvaluacion(fin as string)}`;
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

  private distribucionIMC(distribucion: Record<string, number>): DistribucionItem[] {
    const colores: Record<string, string> = {
      BAJO_PESO: '#0EA5E9',
      NORMAL: '#10B981',
      SOBREPESO: '#F59E0B',
      OBESIDAD: '#C8102E',
    };
    return Object.keys(ETIQUETAS_IMC).map((key) => ({
      key,
      label: ETIQUETAS_IMC[key],
      valor: distribucion[key] ?? 0,
      color: colores[key] ?? '#94A3B8',
    }));
  }

  private distribucionSalto(distribucion: Record<string, number>): DistribucionItem[] {
    const colores: Record<string, string> = {
      DEFICIENTE: '#C8102E',
      REGULAR: '#F59E0B',
      BUENO: '#0EA5E9',
      MUY_BUENO: '#10B981',
      EXCELENTE: '#00365A',
    };
    return Object.keys(ETIQUETAS_SALTO).map((key) => ({
      key,
      label: ETIQUETAS_SALTO[key],
      valor: distribucion[key] ?? 0,
      color: colores[key] ?? '#94A3B8',
    }));
  }

  private etiquetaPeriodo(periodo: string): string {
    const [anio, mes] = periodo.split('-');
    const indice = Number(mes) - 1;
    if (!anio || Number.isNaN(indice) || indice < 0 || indice > 11) {
      return periodo;
    }
    return `${MESES[indice]} ${anio}`;
  }
}
