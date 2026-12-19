import { DecimalPipe, NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { EmpresaResponse } from '../../../core/models/empresa.model';
import {
  EvaluacionIMCResponse,
  EvaluacionSaltoResponse,
  etiquetaClasificacionIMC,
  etiquetaClasificacionSalto,
  formatearFechaEvaluacion,
} from '../../../core/models/evaluacion.model';
import { TrabajadorResponse } from '../../../core/models/trabajador.model';
import { DashboardService, FiltrosDashboard } from '../../../core/services/dashboard.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { TrazabilidadConsolidadaComponent } from './trazabilidad-consolidada.component';
import { AnalisisEmpresaComponent } from './analisis-empresa.component';

@Component({
  selector: 'app-medico-dashboard',
  standalone: true,
  imports: [
    AnalisisEmpresaComponent,
    TrazabilidadConsolidadaComponent,
    DecimalPipe,
    FormsModule,
    NgClass,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      <header>
        <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">Dashboard médico</h1>
        <p class="mt-1 text-sm text-slate-500">
          Indicadores por empresa y consulta detallada de evaluaciones.
        </p>
      </header>

      <!-- Pestañas de la vista -->
      <div
        class="mt-5 inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
        role="tablist"
        aria-label="Secciones del dashboard"
      >
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="tabActiva() === 'indicadores'"
          [ngClass]="
            tabActiva() === 'indicadores'
              ? 'bg-[#00365A] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          "
          class="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
          (click)="cambiarTab('indicadores')"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]">insights</mat-icon>
          Indicadores por empresa
        </button>

        <button
          type="button"
          role="tab"
          [attr.aria-selected]="tabActiva() === 'evaluaciones'"
          [ngClass]="
            tabActiva() === 'evaluaciones'
              ? 'bg-[#00365A] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          "
          class="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
          (click)="cambiarTab('evaluaciones')"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]">fact_check</mat-icon>
          Evaluaciones registradas
        </button>
        <button type="button" role="tab" [attr.aria-selected]="tabActiva() === 'trazabilidad'"
          [ngClass]="tabActiva() === 'trazabilidad' ? 'bg-[#00365A] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
          class="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold" (click)="cambiarTab('trazabilidad')">
          <mat-icon class="!h-5 !w-5 !text-[20px]">history</mat-icon> Trazabilidad de evaluaciones
        </button>
      </div>
      @if (tabActiva() === 'trazabilidad') { <app-trazabilidad-consolidada class="mt-5 block" /> }

      <!-- Pestaña 1 - HU17/HU18: indicadores, distribución y tendencia -->
      @if (tabActiva() === 'indicadores') {
        <app-analisis-empresa class="mt-5 block" />
      }

      <!-- Pestaña 2 - HU15: listado y filtros existentes -->
      @if (tabActiva() === 'evaluaciones') {
        <div class="mt-5">
        <div class="flex items-end justify-between gap-3">
          <div>
            <h2 class="!text-lg !font-semibold text-[#00365A]">Evaluaciones registradas</h2>
            <p class="mt-0.5 text-sm text-slate-500">
              Filtra evaluaciones por empresa, trabajador, fecha y tipo.
            </p>
          </div>
        </div>

      @if (empresas().length === 0) {
        <div class="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No tienes empresas asignadas. Solicita al administrador que autorice al menos una empresa.
        </div>
      }

      <div class="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-5">
        <select
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          [ngModel]="empresaId()"
          (ngModelChange)="seleccionarEmpresa($event)"
        >
          <option [ngValue]="null">Empresa...</option>
          @for (e of empresas(); track e.id) {
            <option [ngValue]="e.id">{{ e.razonSocial }}</option>
          }
        </select>

        <select
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          [ngModel]="trabajadorId()"
          (ngModelChange)="trabajadorId.set($event)"
          [disabled]="!empresaId()"
        >
          <option [ngValue]="null">Trabajador (todos)</option>
          @for (t of trabajadores(); track t.id) {
            <option [ngValue]="t.id">{{ t.nombres }} {{ t.apellidos }}</option>
          }
        </select>

        <input
          type="date"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          [ngModel]="fechaDesde()"
          (ngModelChange)="fechaDesde.set($event || null)"
        />
        <input
          type="date"
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          [ngModel]="fechaHasta()"
          (ngModelChange)="fechaHasta.set($event || null)"
        />

        <select
          class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          [ngModel]="tipo()"
          (ngModelChange)="tipo.set($event)"
        >
          <option [ngValue]="null">Tipo (todos)</option>
          <option value="IMC">IMC</option>
          <option value="SALTO">Salto vertical</option>
        </select>
      </div>

      <div class="mt-3">
        <button mat-flat-button type="button" class="ns-primary-button" [disabled]="!empresaId()" (click)="filtrar()">
          <mat-icon class="!text-[18px]">search</mat-icon> Filtrar
        </button>
      </div>

      @if (cargando()) {
        <div class="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" /> Cargando evaluaciones...
        </div>
      } @else if (error()) {
        <div class="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-[#C8102E]">
          No se pudieron cargar las evaluaciones.
          <button mat-button type="button" (click)="filtrar()">Reintentar</button>
        </div>
      } @else if (buscado() && imcs().length === 0 && saltos().length === 0) {
        <div class="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No hay evaluaciones para los filtros seleccionados.
        </div>
      } @else {
        <div class="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
          @for (e of imcs(); track e.id) {
            <a
              [routerLink]="['imc', e.id]"
              class="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-sm hover:bg-slate-50"
            >
              <span>{{ e.nombreTrabajador }} — IMC {{ e.imcCalculado | number: '1.2-2' }} ({{ etiquetaClasificacionIMC(e.clasificacion) }})</span>
              <span class="text-slate-400">{{ formatearFechaEvaluacion(e.fechaEvaluacion) }} <mat-icon class="!text-[18px] align-middle">visibility</mat-icon></span>
            </a>
          }

          <!-- HU13: Muestra las evaluaciones de salto vertical. -->
          @for (e of saltos(); track e.id) {
            <a
              [routerLink]="['salto', e.trabajadorId, e.id]"
              class="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-sm hover:bg-slate-50"
            >
              <span>
                {{ e.nombreTrabajador }} · Salto vertical
                {{ e.alturaSaltoCm | number: '1.1-1' }} cm
                ({{ etiquetaClasificacionSalto(e.clasificacionRendimiento) }})
              </span>
              <span class="text-slate-400">
                {{ formatearFechaEvaluacion(e.fechaEvaluacion) }}
                <mat-icon class="!text-[18px] align-middle">visibility</mat-icon>
              </span>
            </a>
          }
        </div>
      }
        </div>
      }
    </section>
  `,
})
export class MedicoDashboardComponent {
  private readonly dashboardService = inject(DashboardService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly tabActiva = signal<'indicadores' | 'evaluaciones' | 'trazabilidad'>('indicadores');

  readonly empresas = signal<EmpresaResponse[]>([]);
  readonly trabajadores = signal<TrabajadorResponse[]>([]);
  readonly empresaId = signal<number | null>(null);
  readonly trabajadorId = signal<number | null>(null);
  readonly fechaDesde = signal<string | null>(null);
  readonly fechaHasta = signal<string | null>(null);
  readonly tipo = signal<'IMC' | 'SALTO' | null>(null);

  readonly cargando = signal(false);
  readonly cargandoTrabajadores = signal(false);
  readonly error = signal(false);
  readonly buscado = signal(false);
  readonly imcs = signal<EvaluacionIMCResponse[]>([]);
  readonly saltos = signal<EvaluacionSaltoResponse[]>([]);

  readonly etiquetaClasificacionIMC = etiquetaClasificacionIMC;
  readonly etiquetaClasificacionSalto = etiquetaClasificacionSalto;
  readonly formatearFechaEvaluacion = formatearFechaEvaluacion;

  constructor() {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.tabActiva.set(params.get('tab') === 'trazabilidad' ? 'trazabilidad' : params.get('tab') === 'evaluaciones' ? 'evaluaciones' : 'indicadores');
      });

    this.cargarEmpresas();
  }

  cambiarTab(tab: 'indicadores' | 'evaluaciones' | 'trazabilidad'): void {
    this.tabActiva.set(tab);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab },
      replaceUrl: true,
    });
  }

  seleccionarEmpresa(empresaId: number | null): void {
    this.empresaId.set(empresaId);
    this.trabajadorId.set(null);
    this.trabajadores.set([]);
    this.imcs.set([]);
    this.saltos.set([]);
    this.buscado.set(false);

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
        next: (trabajadores) => this.trabajadores.set(trabajadores),
        error: (error) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  filtrar(): void {
    const empresaId = this.empresaId();
    if (!empresaId) {
      return;
    }

    const filtros: FiltrosDashboard = {
      empresaId,
      trabajadorId: this.trabajadorId(),
      fechaDesde: this.fechaDesde(),
      fechaHasta: this.fechaHasta(),
      tipo: this.tipo(),
    };

    this.cargando.set(true);
    this.error.set(false);
    this.dashboardService
      .obtenerEvaluacionesFiltradas(filtros)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.imcs.set(res.evaluacionesIMC);
          this.saltos.set(res.evaluacionesSalto);
          this.buscado.set(true);
        },
        error: (err) => {
          this.error.set(true);
          mostrarErrorHttp(err, this.snackBar);
        },
      });
  }

  private cargarEmpresas(): void {
    this.dashboardService
      .listarEmpresasAutorizadas()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (empresas) => this.empresas.set(empresas),
        error: (error) => mostrarErrorHttp(error, this.snackBar),
      });
  }
}
