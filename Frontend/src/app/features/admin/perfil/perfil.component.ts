import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { UsuarioService } from '../../../core/services/usuario.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { CambiarPasswordDialogComponent } from './cambiar-password-dialog.component';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-4xl space-y-5">
      <header>
        <p class="text-xs font-semibold uppercase tracking-widest text-[#C8102E]">Mi cuenta</p>
        <h1 class="mt-1 !text-xl !font-semibold !leading-7 !tracking-tight text-[#00365A]">Mi perfil</h1>
        <p class="mt-1 text-sm text-slate-500">
          Consulta tus datos personales y gestiona la seguridad de tu cuenta.
        </p>
      </header>

      @if (cargando()) {
        <div
          class="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-16 shadow-sm"
        >
          <mat-spinner diameter="40"></mat-spinner>
          <p class="text-sm text-slate-500">Cargando perfil…</p>
        </div>
      } @else if (error() || !perfil()) {
        <div
          class="flex flex-col items-center gap-3 rounded-xl border border-red-100 bg-white px-6 py-12 text-center shadow-sm"
        >
          <mat-icon class="!h-10 !w-10 !text-[40px] text-[#C8102E]">error_outline</mat-icon>
          <p class="text-sm font-medium text-slate-700">No se pudo cargar la información del perfil.</p>
          <button mat-flat-button type="button" class="ns-primary-button" (click)="cargar()">
            Reintentar
          </button>
        </div>
      } @else {
        <!-- Tarjeta 1: Perfil -->
        <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div
              class="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#00365A] text-2xl font-semibold text-white"
            >
              {{ iniciales() }}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="!text-lg !font-semibold !leading-6 text-slate-800">
                  {{ perfil()!.nombres }} {{ perfil()!.apellidos }}
                </h2>
                <span
                  class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-[#00365A]"
                >
                  {{ perfil()!.rol }}
                </span>
                <span [class]="claseEstado()">
                  {{ perfil()!.activo ? 'Activo' : 'Inactivo' }}
                </span>
              </div>
              <p class="mt-1 text-sm text-slate-500">
                {{ perfil()!.nombreCargo ?? 'Sin cargo asignado' }}
              </p>
            </div>
          </div>

          <div class="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div class="rounded-lg bg-slate-50 p-4">
              <p class="text-xs text-slate-500">Correo electrónico</p>
              <p class="mt-1 break-all text-sm font-medium text-slate-800">{{ perfil()!.correo }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-4">
              <p class="text-xs text-slate-500">Cargo</p>
              <p class="mt-1 text-sm font-medium text-slate-800">
                {{ perfil()!.nombreCargo ?? 'Sin cargo asignado' }}
              </p>
            </div>
            <div class="rounded-lg bg-slate-50 p-4">
              <p class="text-xs text-slate-500">Rol</p>
              <p class="mt-1 text-sm font-medium text-slate-800">{{ perfil()!.rol }}</p>
            </div>
            <div class="rounded-lg bg-slate-50 p-4">
              <p class="text-xs text-slate-500">Fecha de creación</p>
              <p class="mt-1 text-sm font-medium text-slate-800">
                {{ perfil()!.fechaCreacion | date: 'dd/MM/yyyy' }}
              </p>
            </div>
          </div>
        </div>

        <!-- Tarjeta 2: Seguridad -->
        <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex items-start gap-3">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#00365A]"
              >
                <mat-icon>shield</mat-icon>
              </div>
              <div>
                <h2 class="!text-sm !font-semibold !leading-5 text-[#00365A]">Seguridad de la cuenta</h2>
                <p class="mt-1 text-sm text-slate-500">
                  Mantén tu contraseña actualizada para proteger el acceso al panel.
                </p>
              </div>
            </div>
            <button
              mat-flat-button
              type="button"
              class="ns-primary-button shrink-0"
              (click)="abrirCambiarPassword()"
            >
              <mat-icon>lock_reset</mat-icon>
              Cambiar contraseña
            </button>
          </div>
        </div>
      }
    </section>
  `,
})
export class PerfilComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly usuarioService = inject(UsuarioService);

  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly perfil = this.usuarioService.perfil;

  readonly iniciales = computed(() => {
    const perfil = this.perfil();
    if (!perfil) {
      return '';
    }
    return `${perfil.nombres.charAt(0)}${perfil.apellidos.charAt(0)}`.toUpperCase();
  });

  readonly claseEstado = computed(() =>
    this.perfil()?.activo
      ? 'rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700'
      : 'rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-[#C8102E]',
  );

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.usuarioService
      .obtenerMiPerfil()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: () => undefined,
        error: (error: HttpErrorResponse) => {
          this.error.set(true);
          mostrarErrorHttp(error, this.snackBar);
        },
      });
  }

  abrirCambiarPassword(): void {
    this.dialog.open(CambiarPasswordDialogComponent, {
      width: '100%',
      maxWidth: '520px',
      autoFocus: false,
    });
  }
}
