import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { EmpresaRequest } from '../../../core/models/empresa.model';
import { TrabajadorRequest } from '../../../core/models/trabajador.model';
import { EmpresaService } from '../../../core/services/empresa.service';
import { TrabajadorService } from '../../../core/services/trabajador.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import {
  EmpresaFormDialogComponent,
  EmpresaFormDialogData,
  EmpresaFormDialogResult,
} from '../../admin/empresas/empresa-form-dialog.component';
import {
  TrabajadorFormDialogComponent,
  TrabajadorFormDialogData,
  TrabajadorFormDialogResult,
} from '../../admin/trabajadores/trabajador-form-dialog.component';

interface MetricasEnfermeria {
  readonly empresas: number;
  readonly trabajadores: number;
}

interface TarjetaMetrica {
  readonly etiqueta: string;
  readonly valor: number;
  readonly ruta: string;
  readonly icono: string;
  readonly estiloIcono: string;
}

interface AccionRapida {
  readonly titulo: string;
  readonly descripcion: string;
  readonly icono: string;
  readonly estiloIcono: string;
  readonly ejecutar: () => void;
}

@Component({
  selector: 'app-enfermera-dashboard',
  standalone: true,
  imports: [RouterLink, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-5">
      <header>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C8102E]">
          Resumen de enfermería
        </p>
        <h1 class="mt-1 !text-xl !font-semibold !leading-7 !tracking-tight text-[#00365A]">
          Panel de enfermería
        </h1>
        <p class="mt-1 text-sm text-slate-500">
          Consulta empresas y trabajadores, y registra nueva información desde un solo lugar.
        </p>
      </header>

      @if (cargando()) {
        <div
          class="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-14 shadow-sm"
        >
          <mat-spinner diameter="36"></mat-spinner>
          <p class="text-sm text-slate-500">Cargando indicadores…</p>
        </div>
      } @else if (error()) {
        <div
          class="flex flex-col items-center gap-3 rounded-xl border border-red-100 bg-white px-6 py-10 text-center shadow-sm"
        >
          <mat-icon class="!h-9 !w-9 !text-[36px] text-[#C8102E]">error_outline</mat-icon>
          <p class="text-sm font-medium text-slate-700">No se pudieron cargar los indicadores.</p>
          <button mat-flat-button type="button" class="ns-primary-button" (click)="cargar()">
            Reintentar
          </button>
        </div>
      } @else {
        <div class="grid gap-3 sm:grid-cols-2">
          @for (tarjeta of tarjetas(); track tarjeta.etiqueta) {
            <a
              [routerLink]="tarjeta.ruta"
              class="group flex min-h-[132px] flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div class="flex items-start justify-between gap-3">
                <div
                  class="flex h-9 w-9 items-center justify-center rounded-lg"
                  [class]="tarjeta.estiloIcono"
                >
                  <mat-icon class="!h-5 !w-5 !text-[20px]">{{ tarjeta.icono }}</mat-icon>
                </div>
                <mat-icon
                  class="!h-4 !w-4 !text-[16px] text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#00365A]"
                >
                  arrow_forward
                </mat-icon>
              </div>
              <div>
                <p class="text-3xl font-bold leading-none tracking-tight text-[#00365A]">
                  {{ tarjeta.valor }}
                </p>
                <p class="mt-1.5 text-xs font-medium text-slate-500">{{ tarjeta.etiqueta }}</p>
              </div>
            </a>
          }
        </div>
      }

      <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="!text-base !font-semibold !leading-6 text-[#00365A]">Acciones rápidas</h2>
            <p class="mt-1 text-sm text-slate-500">
              Registra empresas y trabajadores sin salir del panel.
            </p>
          </div>
          <span
            class="hidden items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-500 sm:inline-flex"
          >
            <mat-icon class="!h-4 !w-4 !text-[16px]">bolt</mat-icon>
            2 acciones
          </span>
        </div>

        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          @for (accion of acciones; track accion.titulo) {
            <button
              type="button"
              class="group flex min-w-0 items-start gap-3 rounded-lg border border-slate-200 bg-white p-3.5 text-left transition hover:border-[#00365A]/40 hover:bg-slate-50"
              (click)="accion.ejecutar()"
            >
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                [class]="accion.estiloIcono"
              >
                <mat-icon class="!h-5 !w-5 !text-[20px]">{{ accion.icono }}</mat-icon>
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-semibold text-slate-800">
                  {{ accion.titulo }}
                </span>
                <span class="mt-0.5 block text-xs leading-4 text-slate-500">
                  {{ accion.descripcion }}
                </span>
              </span>
              <mat-icon
                class="!h-4 !w-4 !text-[16px] shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#00365A]"
              >
                add
              </mat-icon>
            </button>
          }
        </div>
      </div>
    </section>
  `,
})
export class EnfermeraDashboardComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly empresaService = inject(EmpresaService);
  private readonly trabajadorService = inject(TrabajadorService);

  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly metricas = signal<MetricasEnfermeria>({ empresas: 0, trabajadores: 0 });

  readonly tarjetas = computed<TarjetaMetrica[]>(() => {
    const metricas = this.metricas();
    return [
      {
        etiqueta: 'Total empresas afiliadas',
        valor: metricas.empresas,
        ruta: '/enfermera/empresas',
        icono: 'business',
        estiloIcono: 'bg-[#00365A]/10 text-[#00365A]',
      },
      {
        etiqueta: 'Total trabajadores registrados',
        valor: metricas.trabajadores,
        ruta: '/enfermera/trabajadores',
        icono: 'badge',
        estiloIcono: 'bg-violet-50 text-violet-700',
      },
    ];
  });

  readonly acciones: readonly AccionRapida[] = [
    {
      titulo: 'Nueva empresa',
      descripcion: 'Afilia una organización.',
      icono: 'business_add',
      estiloIcono: 'bg-[#00365A]/10 text-[#00365A]',
      ejecutar: () => this.nuevaEmpresa(),
    },
    {
      titulo: 'Nuevo trabajador',
      descripcion: 'Asigna personal a una empresa.',
      icono: 'person_add_alt_1',
      estiloIcono: 'bg-violet-50 text-violet-700',
      ejecutar: () => this.nuevoTrabajador(),
    },
  ];

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    forkJoin({
      empresas: this.empresaService.listar(),
      trabajadores: this.trabajadorService.listar(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.metricas.set({
            empresas: respuesta.empresas.length,
            trabajadores: respuesta.trabajadores.length,
          });
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(true);
          mostrarErrorHttp(error, this.snackBar);
        },
      });
  }

  nuevaEmpresa(): void {
    const referencia = this.dialog.open<
      EmpresaFormDialogComponent,
      EmpresaFormDialogData,
      EmpresaFormDialogResult
    >(EmpresaFormDialogComponent, {
      data: {},
      width: '100%',
      maxWidth: '640px',
      autoFocus: false,
    });

    referencia.afterClosed().subscribe((resultado) => {
      if (!resultado || resultado.id !== null) {
        return;
      }
      this.empresaService
        .crear(resultado.request as EmpresaRequest)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.mostrarExito('Empresa creada correctamente.');
            this.cargar();
          },
          error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
        });
    });
  }

  nuevoTrabajador(): void {
    this.empresaService
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (empresas) => {
          if (empresas.length === 0) {
            this.snackBar.open(
              'Registra al menos una empresa antes de crear un trabajador.',
              'Cerrar',
              { duration: 5000, panelClass: ['ns-error-snackbar'] },
            );
            return;
          }

          const referencia = this.dialog.open<
            TrabajadorFormDialogComponent,
            TrabajadorFormDialogData,
            TrabajadorFormDialogResult
          >(TrabajadorFormDialogComponent, {
            data: { empresas },
            width: '100%',
            maxWidth: '640px',
            autoFocus: false,
          });

          referencia.afterClosed().subscribe((resultado) => {
            if (!resultado || resultado.id !== null) {
              return;
            }
            this.trabajadorService
              .crear(resultado.request as TrabajadorRequest)
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({
                next: () => {
                  this.mostrarExito('Trabajador creado correctamente.');
                  this.cargar();
                },
                error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
              });
          });
        },
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  private mostrarExito(mensaje: string): void {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: 3500,
      horizontalPosition: 'center',
      verticalPosition: 'top',
      panelClass: ['ns-success-snackbar'],
    });
  }
}
