import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, forkJoin, of } from 'rxjs';
import {
  calcularAlturaSalto,
  calcularClasificacionSalto,
  claseClasificacionSalto,
  EvaluacionSaltoRequest,
  etiquetaClasificacionSalto,
  fechaHoy,
} from '../../../core/models/evaluacion.model';
import { TrabajadorResponse } from '../../../core/models/trabajador.model';
import { EvaluacionService } from '../../../core/services/evaluacion.service';
import { TrabajadorService } from '../../../core/services/trabajador.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { ClasificacionSaltoDialogComponent } from './clasificacion-salto-dialog.component';
import { MatSelectModule } from '@angular/material/select';
import { ProtocoloService } from '../../../core/services/protocolo.service';
import { ProtocoloVersionResponse } from '../../../core/models/protocolo.model';


const alcanceSaltoValido: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const reposo = control.get('alcanceReposoCm')?.value as number | null;
  const salto = control.get('alcanceSaltoCm')?.value as number | null;
  if (reposo !== null && salto !== null && salto < reposo) {
    return { alcanceSaltoMenor: true };
  }
  return null;
};

/** El texto tecleado no es válido si no corresponde a un trabajador seleccionado de la lista. */
const trabajadorSeleccionadoValido: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const id = control.parent?.get('trabajadorId')?.value;
  const texto = typeof control.value === 'string' ? control.value.trim() : '';
  return texto !== '' && (id === null || id === undefined) ? { trabajadorNoValido: true } : null;
};

@Component({
  selector: 'app-evaluacion-salto-form',
  standalone: true,
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      <header class="flex flex-wrap items-center gap-3">
        <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">
          Registrar evaluación de salto vertical
        </h1>
        @if (esEdicion()) {
          <span class="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">Corrección</span>
        }
      </header>
      <p class="mt-1 text-sm text-slate-500">
        {{ esEdicion() ? 'Corrige las mediciones de una evaluación pendiente.' : 'Registra el Test de Sargent y calcula la altura de salto.' }}
      </p>

      @if (cargando()) {
        <div class="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <mat-spinner [diameter]="22" />
          Preparando el formulario...
        </div>
      } @else {
        <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h2 class="!text-base !font-semibold !leading-6 text-[#00365A]">Datos de la evaluación</h2>
            <form [formGroup]="form" (ngSubmit)="guardar()" class="mt-4 grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
              <mat-form-field appearance="outline" class="w-full md:col-span-2">
                <mat-label>Trabajador</mat-label>
                <input
                  #trigger="matAutocompleteTrigger"
                  matInput
                  type="text"
                  formControlName="trabajadorBusqueda"
                  [matAutocomplete]="autocomplete"
                  (input)="onBusqueda($event)"
                  (focus)="abrirSugerencias()"
                  placeholder="Buscar por nombre, apellido, DNI o empresa"
                  autocomplete="off"
                />
                <mat-autocomplete
                  #autocomplete="matAutocomplete"
                  panelClass="ns-trabajador-autocomplete"
                  [displayWith]="mostrarTrabajador"
                  (optionSelected)="seleccionarTrabajador($event.option.value)"
                >
                  @for (trabajador of trabajadoresFiltrados(); track trabajador.id) {
                    <mat-option [value]="trabajador">
                      <div class="py-2">
                        <span class="block font-semibold text-[#00365A]">{{ nombreCompleto(trabajador) }}</span>
                        <span class="block text-xs text-slate-500">
                          DNI {{ trabajador.documentoIdentidad }} · {{ trabajador.razonSocialEmpresa }}
                        </span>
                      </div>
                    </mat-option>
                  }
                </mat-autocomplete>
                @if (tieneTextoOSeleccion() && !esEdicion()) {
                  <button
                    mat-icon-button
                    matSuffix
                    type="button"
                    aria-label="Limpiar trabajador"
                    title="Limpiar selección"
                    (click)="limpiarTrabajador()"
                  >
                    <mat-icon>close</mat-icon>
                  </button>
                }
                @if (esEdicion()) {
                  <mat-hint>El trabajador no se puede cambiar al corregir una evaluación.</mat-hint>
                } @else {
                  @if (trabajadorSeleccionado(); as trabajador) {
                    <mat-hint>DNI {{ trabajador.documentoIdentidad }} · {{ trabajador.razonSocialEmpresa }}</mat-hint>
                  }
                }
                @if (
                  form.controls['trabajadorBusqueda'].hasError('required') ||
                  form.controls['trabajadorBusqueda'].hasError('trabajadorNoValido') ||
                  form.controls['trabajadorId'].hasError('required')
                ) {
                  <mat-error>Selecciona un trabajador.</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline" class="w-full md:col-span-2">
                <mat-label>Fecha de evaluación</mat-label>
                <input matInput [value]="hoy" readonly />
                <mat-hint>El sistema asigna la fecha del día.</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" class="w-full">
                <mat-label>Alcance en reposo (cm)</mat-label>
                <input matInput type="number" step="0.01" formControlName="alcanceReposoCm" />
                <mat-hint>Medición sin realizar el salto</mat-hint>
                @if (form.controls['alcanceReposoCm'].hasError('required')) {
                  <mat-error>El alcance en reposo es obligatorio.</mat-error>
                } @else if (
                  form.controls['alcanceReposoCm'].hasError('min') ||
                  form.controls['alcanceReposoCm'].hasError('max')
                ) {
                  <mat-error>Ingresa el alcance en centímetros, entre 100 y 280 cm</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline" class="w-full">
                <mat-label>Alcance en salto (cm)</mat-label>
                <input matInput type="number" step="0.01" formControlName="alcanceSaltoCm" />
                <mat-hint>Medición después del salto</mat-hint>
                @if (form.controls['alcanceSaltoCm'].hasError('required')) {
                  <mat-error>El alcance con salto es obligatorio.</mat-error>
                } @else if (
                  form.controls['alcanceSaltoCm'].hasError('min') ||
                  form.controls['alcanceSaltoCm'].hasError('max')
                ) {
                  <mat-error>Ingresa el alcance en centímetros, entre 100 y 380 cm</mat-error>
                }
              </mat-form-field>

              @if (esEdicion()) {
                  <mat-form-field appearance="outline" class="w-full md:col-span-2">
                    <mat-label>Motivo de la corrección</mat-label>
                    <textarea matInput formControlName="motivo" rows="2"></textarea>
                    @if (form.controls['motivo'].hasError('required')) {
                      <mat-error>El motivo es obligatorio para corregir una medición.</mat-error>
                    }
                  </mat-form-field>
              }

              @if (form.hasError('alcanceSaltoMenor')) {
                <p class="-mt-1 text-xs font-medium text-[#C8102E] md:col-span-2">
                  El alcance con salto debe ser mayor o igual al alcance en reposo.
                </p>
              }
              
              <mat-form-field appearance="outline" class="w-full md:col-span-2">
                <mat-label>Protocolo (opcional)</mat-label>
                <mat-select formControlName="protocoloVersionId">
                  <mat-option [value]="null">Sin protocolo específico</mat-option>
                  @for (version of versionesAprobadas(); track version.id) {
                    <mat-option [value]="version.id">
                      {{ version.nombreProtocolo }} · v{{ version.numeroVersion }}
                    </mat-option>
                  }
                </mat-select>
                <mat-hint>Solo se listan versiones de protocolo aprobadas.</mat-hint>
              </mat-form-field>

              <div class="mt-2 flex flex-wrap gap-3 md:col-span-2">
                <button mat-flat-button type="submit" class="ns-primary-button" [disabled]="guardando()">
                  <mat-icon class="!text-[18px]">save</mat-icon>
                  Calcular y guardar
                </button>
                <button mat-stroked-button type="button" (click)="cancelar()">Cancelar</button>
              </div>
            </form>
          </div>

          <aside class="h-fit rounded-xl border border-slate-200 bg-[#F4F7FA] p-5">
            <h2 class="!text-base !font-semibold !leading-6 text-[#00365A]">Referencia de cálculo</h2>
            <p class="mt-2 text-sm font-semibold text-slate-800">
              Altura de salto = alcance en salto − alcance en reposo
            </p>
            <p class="mt-1 text-sm leading-6 text-slate-600">
              El Test de Sargent estima la altura del salto a partir de la diferencia entre el alcance
              en reposo y el alcance máximo con salto.
            </p>
            <button mat-stroked-button type="button" class="mt-4" (click)="abrirTabla()">
              <mat-icon class="!text-[18px]">table_chart</mat-icon>
              Ver tabla de referencia
            </button>

            <div class="mt-5 rounded-lg border border-slate-200 bg-white p-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Vista previa</p>
              @if (vistaPrevia(); as vista) {
                <p class="mt-2 text-3xl font-bold text-[#00365A]">
                  {{ vista.altura | number: '1.1-1' }} cm
                </p>
                <span
                  class="mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset"
                  [class]="claseClasificacionSalto(vista.clasificacion)"
                >
                  {{ etiquetaClasificacionSalto(vista.clasificacion) }}
                </span>
              } @else {
                <p class="mt-2 text-sm text-slate-500">Ingresa ambos alcances para ver el resultado.</p>
              }
            </div>
          </aside>
        </div>
      }
    </section>
  `,
})
export class EvaluacionSaltoFormComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly trabajadorService = inject(TrabajadorService);
  private readonly trigger = viewChild<MatAutocompleteTrigger>('trigger');
  private readonly protocoloService = inject(ProtocoloService);

  readonly hoy = fechaHoy();
  readonly form = this.fb.group(
    {
      trabajadorId: this.fb.control<number | null>(null, Validators.required),
      trabajadorBusqueda: this.fb.control<string | TrabajadorResponse | null>(null, [
        Validators.required,
        trabajadorSeleccionadoValido,
      ]),
      alcanceReposoCm: this.fb.control<number | null>(null, [
        Validators.required,
        Validators.min(100),
        Validators.max(280),
      ]),
      protocoloVersionId: this.fb.control<number | null>(null),
      motivo: this.fb.control<string | null>(null), 
      alcanceSaltoCm: this.fb.control<number | null>(null, [
        Validators.required,
        Validators.min(100),
        Validators.max(380),
      ]),
    },
    { validators: alcanceSaltoValido },
  );

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly esEdicion = signal(false);
  readonly evaluacionId = signal<number | null>(null);
  readonly trabajadores = signal<TrabajadorResponse[]>([]);
  readonly versionesAprobadas = signal<ProtocoloVersionResponse[]>([]);
  readonly termino = signal('');
  readonly valorBusqueda = toSignal(this.form.controls['trabajadorBusqueda'].valueChanges, {
    initialValue: this.form.controls['trabajadorBusqueda'].value,
  });
  readonly tieneTextoOSeleccion = computed(() => {
    const valor = this.valorBusqueda();
    return typeof valor === 'string' ? valor.trim() !== '' : valor !== null && valor !== undefined;
  });
  readonly reposo = signal<number | null>(null);
  readonly salto = signal<number | null>(null);

  readonly trabajadoresFiltrados = computed(() => {
    const filtro = this.termino().trim().toLocaleLowerCase();
    return this.trabajadores().filter((trabajador) =>
      `${trabajador.nombres} ${trabajador.apellidos} ${trabajador.documentoIdentidad} ${trabajador.razonSocialEmpresa}`
        .toLocaleLowerCase()
        .includes(filtro),
    );
  });

  readonly trabajadorSeleccionado = computed(() =>
    this.trabajadores().find((trabajador) => trabajador.id === this.form.controls['trabajadorId'].value) ?? null,
  );

  readonly vistaPrevia = computed(() => {
    const reposo = this.reposo();
    const salto = this.salto();
    if (reposo === null || salto === null || reposo <= 0 || salto <= 0 || salto < reposo) {
      return null;
    }
    const altura = calcularAlturaSalto(salto, reposo);
    return { altura, clasificacion: calcularClasificacionSalto(altura) };
  });

  protected readonly mostrarTrabajador = (valor: TrabajadorResponse | string | null): string => {
    if (!valor) {
      return '';
    }
    return typeof valor === 'string' ? valor : this.nombreCompleto(valor);
  };

  protected readonly claseClasificacionSalto = claseClasificacionSalto;
  protected readonly etiquetaClasificacionSalto = etiquetaClasificacionSalto;

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.reposo.set(this.form.controls['alcanceReposoCm'].value);
      this.salto.set(this.form.controls['alcanceSaltoCm'].value);
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    const id = idParam === null ? null : Number(idParam);

    forkJoin({
      trabajadores: this.trabajadorService.listar(),
      versiones: this.protocoloService.listarVersionesAprobadas(),
      evaluacion: id === null ? of(null) : this.evaluacionService.obtenerSalto(id),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: ({ trabajadores, versiones, evaluacion }) => {
          this.trabajadores.set(trabajadores);
          this.versionesAprobadas.set(versiones);
          if (!evaluacion) {
            return;
          }
          if (evaluacion.estado !== 'PENDIENTE') {
            this.snackBar.open('Solo se pueden corregir evaluaciones PENDIENTE.', 'Cerrar', {
              duration: 5000,
              panelClass: ['ns-error-snackbar'],
            });
            void this.router.navigate(['/enfermera/salto-vertical', evaluacion.id]);
            return;
          }
          const trabajador = trabajadores.find((item) => item.id === evaluacion.trabajadorId);
          this.esEdicion.set(true);
          this.form.controls['motivo'].setValidators(Validators.required);
          this.form.controls['motivo'].updateValueAndValidity();
          this.evaluacionId.set(evaluacion.id);
          this.form.patchValue({
            trabajadorId: evaluacion.trabajadorId,
            trabajadorBusqueda: trabajador ? this.nombreCompleto(trabajador) : evaluacion.nombreTrabajador,
            alcanceReposoCm: evaluacion.alcanceReposoCm,
            alcanceSaltoCm: evaluacion.alcanceSaltoCm,
            protocoloVersionId: evaluacion.protocoloVersionId ?? null,
          });
          this.form.controls['trabajadorId'].disable();
          this.form.controls['trabajadorBusqueda'].disable();
        },
        error: (error: HttpErrorResponse) => {
          mostrarErrorHttp(error, this.snackBar);
          void this.router.navigate(['/enfermera/salto-vertical']);
        },
      });
  }

  protected nombreCompleto(trabajador: TrabajadorResponse): string {
    return `${trabajador.nombres} ${trabajador.apellidos}`.trim();
  }

  protected abrirSugerencias(): void {
    if (!this.esEdicion()) {
      this.trigger()?.openPanel();
    }
  }

  protected onBusqueda(event: Event): void {
    const texto = (event.target as HTMLInputElement).value;
    this.termino.set(texto);
    const seleccionado = this.trabajadorSeleccionado();
    if (seleccionado !== null && texto !== this.nombreCompleto(seleccionado)) {
      this.form.controls['trabajadorId'].setValue(null);
      this.form.controls['trabajadorBusqueda'].updateValueAndValidity({ emitEvent: false });
    }
  }

  protected seleccionarTrabajador(trabajador: TrabajadorResponse): void {
    this.form.controls['trabajadorId'].setValue(trabajador.id);
    this.termino.set('');
    this.form.controls['trabajadorBusqueda'].updateValueAndValidity({ emitEvent: false });
  }

  protected limpiarTrabajador(): void {
    this.form.controls['trabajadorId'].setValue(null);
    this.form.controls['trabajadorBusqueda'].setValue('');
    this.termino.set('');
    this.trigger()?.closePanel();
  }

  abrirTabla(): void {
    this.dialog.open(ClasificacionSaltoDialogComponent, {
      width: '100%',
      maxWidth: '680px',
      autoFocus: false,
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.snackBar.open('Revisa los datos ingresados.', 'Cerrar', {
        duration: 5000,
        panelClass: ['ns-error-snackbar'],
      });
      return;
    }

    const raw = this.form.getRawValue();
    const request: EvaluacionSaltoRequest = {
      trabajadorId: Number(raw.trabajadorId),
      alcanceReposoCm: Number(raw.alcanceReposoCm),
      alcanceSaltoCm: Number(raw.alcanceSaltoCm),
      protocoloVersionId: raw.protocoloVersionId ?? null,
      motivo: raw.motivo ?? undefined, 
    };
    const id = this.evaluacionId();
    const peticion$ =
      id === null
        ? this.evaluacionService.registrarSalto(request)
        : this.evaluacionService.actualizarSalto(id, request);

    this.guardando.set(true);
    peticion$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.snackBar.open(
            id === null ? 'Evaluación de salto registrada correctamente.' : 'Evaluación de salto corregida correctamente.',
            'Cerrar',
            { duration: 3500, panelClass: ['ns-success-snackbar'] },
          );
          void this.router.navigate(['/enfermera/salto-vertical', respuesta.id]);
        },
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  cancelar(): void {
    void this.router.navigate(['/enfermera/salto-vertical']);
  }
}
