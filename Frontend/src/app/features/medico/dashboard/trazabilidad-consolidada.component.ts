import { DatePipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DashboardService } from '../../../core/services/dashboard.service';
import { EmpresaResponse } from '../../../core/models/empresa.model';
import { TrabajadorResponse } from '../../../core/models/trabajador.model';
import { TrazabilidadDialogComponent } from '../../shared/evaluaciones/trazabilidad-dialog.component';

interface Fila { evaluacionId: number; tipoEvaluacion: string; trabajador: string;
  evento: { tipoEvento: string; fechaHora: string | null; responsable: string | null; motivo: string | null }; }

@Component({ selector: 'app-trazabilidad-consolidada', standalone: true,
  imports: [DatePipe, FormsModule, MatDialogModule], template: `
  <h2 class="!text-lg !font-semibold text-[#00365A]">Trazabilidad de evaluaciones</h2>
  <p class="text-sm text-slate-500">Consulta registros y correcciones por fecha del evento.</p>
  <fieldset [disabled]="cargando() || cargandoTrabajadores()" class="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
    <label>Empresa<select class="block w-full rounded border p-2" [ngModel]="empresaId" (ngModelChange)="seleccionar($event)">
      <option [ngValue]="null">Seleccionar empresa</option>
      @for (e of empresas(); track e.id) { <option [ngValue]="e.id">{{ e.razonSocial }}</option> }
    </select></label>
    <label>Trabajador<select class="block w-full rounded border p-2" [(ngModel)]="trabajadorId"><option [ngValue]="null">Todos</option>
      @for (t of trabajadores(); track t.id) { <option [ngValue]="t.id">{{ t.nombres }} {{ t.apellidos }}</option> }
    </select></label>
    <label>Evaluación<select class="block w-full rounded border p-2" [(ngModel)]="tipo"><option value="">Todas</option><option value="IMC">IMC</option><option value="SALTO_VERTICAL">Salto vertical</option></select></label>
    <label>Evento<select class="block w-full rounded border p-2" [(ngModel)]="evento"><option value="">Todos</option><option value="REGISTRO_INICIAL">Registro inicial</option><option value="CORRECCION">Corrección</option></select></label>
    <label>Desde<input class="block w-full rounded border p-2" type="date" [(ngModel)]="desde"></label>
    <label>Hasta<input class="block w-full rounded border p-2" type="date" [(ngModel)]="hasta"></label>
  </fieldset>
  <button type="button" class="mt-3 rounded-full bg-[#00365A] px-5 py-2 text-white disabled:opacity-50" [disabled]="!empresaId || cargando() || cargandoTrabajadores()" (click)="buscar()">Filtrar</button>
  @if (error()) { <p role="alert" class="mt-3 text-red-700">{{ error() }}</p> }
  @if (cargando()) { <p class="mt-3">Consultando...</p> }
  @if (buscado()) {
    <div class="mt-4 overflow-x-auto rounded-xl border bg-white">
    <table class="w-full text-left text-sm"><thead class="bg-slate-100"><tr>
      <th class="p-3">Trabajador / evaluación</th><th class="p-3">Evento</th><th class="p-3">Fecha y hora</th><th class="p-3">Responsable</th><th class="p-3">Motivo</th><th class="p-3">Detalle</th>
    </tr></thead><tbody>
    @for (f of filas(); track $index) { <tr class="border-t border-slate-200">
      <td class="p-3">{{ f.trabajador }}<div class="text-slate-500">{{ f.tipoEvaluacion === 'IMC' ? 'IMC' : 'SV' }} #{{ f.evaluacionId }}</div></td>
      <td class="p-3">{{ f.evento.tipoEvento === 'CORRECCION' ? 'Corrección' : 'Registro inicial' }}</td>
      <td class="p-3">{{ f.evento.fechaHora ? (f.evento.fechaHora | date:'dd/MM/yyyy HH:mm:ss') : 'No registrada' }}</td>
      <td class="p-3">{{ f.evento.responsable || 'No registrado' }}</td><td class="p-3">{{ f.evento.motivo || 'No aplica' }}</td>
      <td class="p-3"><button type="button" class="text-[#00365A] underline" (click)="ver(f)">Ver historial</button></td>
    </tr> } @empty { <tr><td colspan="6" class="p-4">No hay eventos para estos filtros.</td></tr> }
    </tbody></table></div>
  }
  ` })
export class TrazabilidadConsolidadaComponent {
  private readonly dashboard = inject(DashboardService);
  private readonly http = inject(HttpClient);
  private readonly dialog = inject(MatDialog);
  private readonly destroy = inject(DestroyRef);
  readonly empresas = signal<EmpresaResponse[]>([]);
  readonly trabajadores = signal<TrabajadorResponse[]>([]);
  readonly filas = signal<Fila[]>([]);
  readonly cargando = signal(false);
  readonly cargandoTrabajadores = signal(false);
  readonly buscado = signal(false);
  readonly error = signal('');
  empresaId: number | null = null; trabajadorId: number | null = null;
  tipo = ''; evento = ''; desde = ''; hasta = '';
  constructor() { this.dashboard.listarEmpresasAutorizadas().pipe(takeUntilDestroyed(this.destroy)).subscribe({next: x => this.empresas.set(x), error: () => this.error.set('No se pudieron cargar las empresas.')}); }
  seleccionar(id: number | null) {
    this.empresaId = id; this.trabajadorId = null; this.trabajadores.set([]); this.buscado.set(false); this.filas.set([]); this.error.set('');
    if (!id) return;
    this.cargandoTrabajadores.set(true);
    this.dashboard.listarTrabajadoresAutorizados(id).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.cargandoTrabajadores.set(false))).subscribe({next: x => this.trabajadores.set(x), error: () => this.error.set('No se pudieron cargar los trabajadores.')});
  }
  buscar() {
    if (!this.empresaId || this.cargando()) return;
    this.error.set(''); this.buscado.set(false); this.filas.set([]);
    if (this.desde && this.hasta && this.desde > this.hasta) { this.error.set('La fecha inicial debe ser anterior o igual a la final.'); return; }
    let params = new HttpParams().set('empresaId', this.empresaId);
    if (this.trabajadorId) params = params.set('trabajadorId', this.trabajadorId);
    for (const [k,v] of Object.entries({tipo:this.tipo, evento:this.evento, desde:this.desde, hasta:this.hasta})) if (v) params = params.set(k,v);
    this.cargando.set(true);
    this.http.get<Fila[]>(`${environment.apiUrl}/trazabilidad`, {params}).pipe(takeUntilDestroyed(this.destroy), finalize(() => this.cargando.set(false))).subscribe({next: x => {this.filas.set(x); this.buscado.set(true);}, error: () => this.error.set('No se pudo consultar la trazabilidad.')});
  }
  ver(f: Fila) { this.dialog.open(TrazabilidadDialogComponent, {data: {tipo: f.tipoEvaluacion === 'IMC' ? 'imc' : 'salto', id: f.evaluacionId}, width: '760px', maxWidth: '95vw'}); }
}
