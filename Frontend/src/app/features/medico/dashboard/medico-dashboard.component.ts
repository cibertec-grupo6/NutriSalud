import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DashboardService, FiltrosDashboard } from '../../../core/services/dashboard.service';
import { EmpresaService } from '../../../core/services/empresa.service';
import { TrabajadorService } from '../../../core/services/trabajador.service';
import { EmpresaResponse } from '../../../core/models/empresa.model';
import { TrabajadorResponse } from '../../../core/models/trabajador.model';
import {
  EvaluacionIMCResponse,
  EvaluacionSaltoResponse,
  etiquetaClasificacionIMC,
  etiquetaClasificacionSalto,
  formatearFechaEvaluacion,
} from '../../../core/models/evaluacion.model';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-medico-dashboard',
  standalone: true,
  imports: [DecimalPipe, FormsModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      <header>
        <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">Dashboard médico</h1>
        <p class="mt-1 text-sm text-slate-500">Filtra evaluaciones por empresa, trabajador, fecha y tipo.</p>
      </header>

      <div class="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-5">
        <select class="rounded-lg border border-slate-300 px-3 py-2 text-sm" [(ngModel)]="empresaId" (ngModelChange)="trabajadorId.set(null)">
          <option [ngValue]="null">Empresa...</option>
          @for (e of empresas(); track e.id) { <option [ngValue]="e.id">{{ e.razonSocial }}</option> }
        </select>

        <select class="rounded-lg border border-slate-300 px-3 py-2 text-sm" [(ngModel)]="trabajadorId">
          <option [ngValue]="null">Trabajador (todos)</option>
          @for (t of trabajadoresFiltrados(); track t.id) { <option [ngValue]="t.id">{{ t.nombres }} {{ t.apellidos }}</option> }
        </select>

        <input type="date" class="rounded-lg border border-slate-300 px-3 py-2 text-sm" [(ngModel)]="fechaDesde" />
        <input type="date" class="rounded-lg border border-slate-300 px-3 py-2 text-sm" [(ngModel)]="fechaHasta" />

        <select class="rounded-lg border border-slate-300 px-3 py-2 text-sm" [(ngModel)]="tipo">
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
		    <a [routerLink]="['imc', e.id]"
		       class="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-sm hover:bg-slate-50">
		      <span>{{ e.nombreTrabajador }} — IMC {{ e.imcCalculado | number: '1.2-2' }} ({{ etiquetaClasificacionIMC(e.clasificacion) }})</span>
		      <span class="text-slate-400">{{ formatearFechaEvaluacion(e.fechaEvaluacion) }}</span>
		    </a>
		  }

		  <!-- HU13: Muestra las evaluaciones de salto vertical. -->
		  @for (e of saltos(); track e.id) {
		    <a [routerLink]="['salto', e.trabajadorId, e.id]"
		       class="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-sm hover:bg-slate-50">

		      <span>
		        {{ e.nombreTrabajador }} · Salto vertical
		        {{ e.alturaSaltoCm | number: '1.1-1' }} cm
		        ({{ etiquetaClasificacionSalto(e.clasificacionRendimiento) }})
		      </span>

		      <span class="text-slate-400">
		        {{ formatearFechaEvaluacion(e.fechaEvaluacion) }}
		        <mat-icon class="!text-[18px] align-middle">
		          visibility
		        </mat-icon>
		      </span>

		    </a>
		  }

		</div>
			
			
		
      }
    </section>
  `,
})
export class MedicoDashboardComponent {
  private readonly dashboardService = inject(DashboardService);
  private readonly empresaService = inject(EmpresaService);
  private readonly trabajadorService = inject(TrabajadorService);
  private readonly snackBar = inject(MatSnackBar);

  readonly empresas = signal<EmpresaResponse[]>([]);
  readonly trabajadores = signal<TrabajadorResponse[]>([]);
  readonly empresaId = signal<number | null>(null);
  readonly trabajadorId = signal<number | null>(null);
  readonly fechaDesde = signal<string | null>(null);
  readonly fechaHasta = signal<string | null>(null);
  readonly tipo = signal<'IMC' | 'SALTO' | null>(null);

  readonly cargando = signal(false);
  readonly error = signal(false);
  readonly buscado = signal(false);
  readonly imcs = signal<EvaluacionIMCResponse[]>([]);
  readonly saltos = signal<EvaluacionSaltoResponse[]>([]);

  readonly etiquetaClasificacionIMC = etiquetaClasificacionIMC;
  readonly etiquetaClasificacionSalto = etiquetaClasificacionSalto;
  readonly formatearFechaEvaluacion = formatearFechaEvaluacion;

  constructor() {
    this.empresaService.listar().subscribe((e) => this.empresas.set(e));
    this.trabajadorService.listar().subscribe((t) => this.trabajadores.set(t));
  }

  trabajadoresFiltrados(): TrabajadorResponse[] {
    const empId = this.empresaId();
    return empId ? this.trabajadores().filter((t) => t.empresaId === empId) : this.trabajadores();
  }

  filtrar(): void {
    const empresaId = this.empresaId();
    if (!empresaId) return;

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
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (res) => {
          this.imcs.set(res.evaluacionesIMC);
          this.saltos.set(res.evaluacionesSalto);
          this.buscado.set(true);
        },
        error: (err) => { this.error.set(true); mostrarErrorHttp(err, this.snackBar); },
      });
  }
}