import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { ProtocoloResponse } from '../../../core/models/protocolo.model';
import { ProtocoloService } from '../../../core/services/protocolo.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';

@Component({
  selector: 'app-protocolos-salto',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      <header>
        <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">Protocolos de evaluación de salto</h1>
        <p class="mt-1 text-sm text-slate-500">Registra, versiona y aprueba los protocolos de salto vertical.</p>
      </header>

      <!-- Crear protocolo -->
      <div class="mt-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 class="!text-base !font-semibold text-[#00365A]">Nuevo protocolo</h2>
        <form [formGroup]="formProtocolo" (ngSubmit)="crearProtocolo()" class="mt-3 flex flex-wrap items-end gap-3">
          <mat-form-field appearance="outline" class="min-w-[220px] flex-1">
            <mat-label>Nombre</mat-label>
            <input matInput formControlName="nombre" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="min-w-[260px] flex-[2]">
            <mat-label>Descripción</mat-label>
            <input matInput formControlName="descripcion" />
          </mat-form-field>
          <button mat-flat-button type="submit" class="ns-primary-button" [disabled]="formProtocolo.invalid || guardandoProtocolo()">
            Crear protocolo
          </button>
        </form>
      </div>

      @if (cargando()) {
        <div class="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" /> Cargando protocolos...
        </div>
      } @else {
        <div class="mt-6 space-y-4">
          @for (protocolo of protocolos(); track protocolo.id) {
            <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="!text-base !font-semibold text-[#00365A]">{{ protocolo.nombre }}</h3>
                  <p class="text-sm text-slate-500">{{ protocolo.descripcion }}</p>
                </div>
                <button mat-stroked-button type="button" (click)="toggleNuevaVersion(protocolo.id)">
                  Nueva versión
                </button>
              </div>

              <!-- Versiones existentes -->
              <div class="mt-3 divide-y divide-slate-100">
                @for (version of protocolo.versiones; track version.id) {
                  <div class="flex items-center justify-between py-2 text-sm">
                    <span>
                      v{{ version.numeroVersion }} —
                      <span [class]="version.estado === 'APROBADO' ? 'text-emerald-600' : 'text-amber-600'">
                        {{ version.estado }}
                      </span>
                      @if (version.fechaAprobacion) {
                        <span class="text-slate-400"> · aprobado {{ version.fechaAprobacion | date: 'dd/MM/yyyy' }} por {{ version.nombreAprobador }}</span>
                      }
                    </span>
                    @if (version.estado === 'BORRADOR') {
                      <button mat-button type="button" (click)="aprobarVersion(version.id)">Aprobar</button>
                    }
                  </div>
                }
              </div>

              <!-- Formulario de nueva versión -->
              @if (protocoloEnEdicion() === protocolo.id) {
                <form [formGroup]="formVersion" (ngSubmit)="crearVersion(protocolo.id)" class="mt-4 rounded-lg border border-dashed border-slate-300 p-4">
                  <h4 class="text-sm font-semibold text-[#00365A]">Mediciones requeridas</h4>
                  <div formArrayName="mediciones" class="mt-2 space-y-2">
                    @for (m of mediciones.controls; track $index) {
                      <div [formGroupName]="$index" class="grid grid-cols-5 gap-2">
                        <input matInput formControlName="codigo" placeholder="Código" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <input matInput formControlName="nombre" placeholder="Nombre" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <input matInput formControlName="unidad" placeholder="Unidad" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <input matInput type="number" formControlName="orden" placeholder="Orden" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <button mat-icon-button type="button" (click)="mediciones.removeAt($index)"><mat-icon>delete</mat-icon></button>
                      </div>
                    }
                  </div>
                  <button mat-button type="button" (click)="agregarMedicion()">+ Medición</button>

                  <h4 class="mt-4 text-sm font-semibold text-[#00365A]">Fórmulas de cálculo</h4>
                  <div formArrayName="formulas" class="mt-2 space-y-2">
                    @for (f of formulas.controls; track $index) {
                      <div [formGroupName]="$index" class="grid grid-cols-5 gap-2">
                        <input matInput formControlName="codigoIndicador" placeholder="Código indicador" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <input matInput formControlName="nombre" placeholder="Nombre" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <input matInput formControlName="expresion" placeholder="Expresión" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <input matInput formControlName="unidadResultado" placeholder="Unidad resultado" class="rounded border border-slate-300 px-2 py-1 text-sm" />
                        <button mat-icon-button type="button" (click)="formulas.removeAt($index)"><mat-icon>delete</mat-icon></button>
                      </div>
                    }
                  </div>
                  <button mat-button type="button" (click)="agregarFormula()">+ Fórmula</button>

                  <div class="mt-3">
                    <button mat-flat-button type="submit" class="ns-primary-button" [disabled]="formVersion.invalid || guardandoVersion()">
                      Guardar versión
                    </button>
                  </div>
                </form>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class ProtocolosSaltoComponent {
  private readonly protocoloService = inject(ProtocoloService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly protocolos = signal<ProtocoloResponse[]>([]);
  readonly cargando = signal(true);
  readonly guardandoProtocolo = signal(false);
  readonly guardandoVersion = signal(false);
  readonly protocoloEnEdicion = signal<number | null>(null);

  readonly formProtocolo = this.fb.group({
    nombre: this.fb.control('', Validators.required),
    descripcion: this.fb.control(''),
  });

  readonly formVersion = this.fb.group({
    mediciones: this.fb.array([]),
    formulas: this.fb.array([]),
  });

  get mediciones(): FormArray {
    return this.formVersion.get('mediciones') as FormArray;
  }
  get formulas(): FormArray {
    return this.formVersion.get('formulas') as FormArray;
  }

  constructor() {
    this.cargarProtocolos();
  }

  private cargarProtocolos(): void {
    this.cargando.set(true);
    this.protocoloService
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (data) => this.protocolos.set(data),
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  crearProtocolo(): void {
    if (this.formProtocolo.invalid) return;
    this.guardandoProtocolo.set(true);
    this.protocoloService
      .crearProtocolo(this.formProtocolo.getRawValue() as { nombre: string; descripcion: string })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.guardandoProtocolo.set(false)))
      .subscribe({
        next: () => {
          this.formProtocolo.reset();
          this.cargarProtocolos();
        },
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  toggleNuevaVersion(protocoloId: number): void {
    this.protocoloEnEdicion.set(this.protocoloEnEdicion() === protocoloId ? null : protocoloId);
    this.mediciones.clear();
    this.formulas.clear();
  }

  agregarMedicion(): void {
    this.mediciones.push(
      this.fb.group({
        codigo: this.fb.control('', Validators.required),
        nombre: this.fb.control('', Validators.required),
        unidad: this.fb.control('', Validators.required),
        tipoDato: this.fb.control('DECIMAL'),
        obligatoria: this.fb.control(true),
        orden: this.fb.control(this.mediciones.length + 1, Validators.required),
      }),
    );
  }

  agregarFormula(): void {
    this.formulas.push(
      this.fb.group({
        codigoIndicador: this.fb.control('', Validators.required),
        nombre: this.fb.control('', Validators.required),
        expresion: this.fb.control('', Validators.required),
        unidadResultado: this.fb.control('', Validators.required),
        orden: this.fb.control(this.formulas.length + 1, Validators.required),
      }),
    );
  }

  crearVersion(protocoloId: number): void {
    if (this.formVersion.invalid || this.mediciones.length === 0 || this.formulas.length === 0) {
      this.snackBar.open('Agrega al menos una medición y una fórmula.', 'Cerrar', { duration: 4000 });
      return;
    }
    this.guardandoVersion.set(true);
    this.protocoloService
      .crearVersion(protocoloId, this.formVersion.getRawValue() as any)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.guardandoVersion.set(false)))
      .subscribe({
        next: () => {
          this.protocoloEnEdicion.set(null);
          this.cargarProtocolos();
        },
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  aprobarVersion(versionId: number): void {
    this.protocoloService
      .aprobarVersion(versionId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.cargarProtocolos(),
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }
}