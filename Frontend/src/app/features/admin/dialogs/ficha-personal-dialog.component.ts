import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { UsuarioResponse } from '../../../core/models/usuario.model';

export interface FichaPersonalDialogData {
  readonly usuario: UsuarioResponse;
}

export interface FichaPersonalDialogResult {
  readonly resetPassword: boolean;
}

interface CampoFicha {
  readonly etiqueta: string;
  readonly valor: string;
  readonly icono: string;
}

@Component({
  selector: 'app-ficha-personal-dialog',
  standalone: true,
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2
      mat-dialog-title
      class="!m-0 !flex items-start justify-between gap-4 border-b border-slate-200 !px-6 !py-4"
    >
      <div class="flex min-w-0 items-center gap-3.5">
        <span
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#00365A] text-sm font-semibold text-white"
        >
          {{ iniciales() }}
        </span>
        <div class="min-w-0">
          <p class="truncate text-lg font-semibold leading-6 text-[#00365A]">
            {{ nombreCompleto() }}
          </p>
          <p class="mt-0.5 truncate text-sm text-slate-500">
            {{ data.usuario.nombreCargo ?? 'Sin cargo asignado' }}
          </p>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
              [class]="data.usuario.rol === 'ADMIN' ? 'bg-[#00365A]' : 'bg-sky-600'"
            >
              {{ data.usuario.rol }}
            </span>
            <span
              class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
              [class]="
                data.usuario.activo
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-500'
              "
            >
              <span
                class="h-1.5 w-1.5 rounded-full"
                [class]="data.usuario.activo ? 'bg-emerald-500' : 'bg-slate-400'"
              ></span>
              {{ data.usuario.activo ? 'Activo' : 'Inactivo' }}
            </span>
          </div>
        </div>
      </div>

      <button
        mat-icon-button
        type="button"
        class="shrink-0 text-slate-500"
        aria-label="Cerrar"
        (click)="cerrar()"
      >
        <mat-icon>close</mat-icon>
      </button>
    </h2>

    <mat-dialog-content class="!m-0 !overflow-x-hidden !px-6 !py-5">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        @for (campo of campos; track campo.etiqueta) {
          <div class="rounded-lg bg-slate-50 p-3">
            <p class="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <mat-icon class="!h-4 !w-4 !text-[16px]">{{ campo.icono }}</mat-icon>
              {{ campo.etiqueta }}
            </p>
            <p class="mt-1 break-words text-sm font-medium text-slate-800">{{ campo.valor }}</p>
          </div>
        }
      </div>
    </mat-dialog-content>

    <mat-dialog-actions
      class="!m-0 !min-h-0 flex justify-end gap-3 border-t border-slate-200 !bg-slate-50 !px-6 !py-4"
    >
      <button mat-stroked-button type="button" (click)="cerrar()">Cerrar</button>
      <button mat-flat-button type="button" class="ns-primary-button" (click)="resetear()">
        <mat-icon class="!text-[18px]">lock_reset</mat-icon>
        Resetear contraseña
      </button>
    </mat-dialog-actions>
  `,
})
export class FichaPersonalDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<FichaPersonalDialogComponent, FichaPersonalDialogResult>);
  readonly data = inject<FichaPersonalDialogData>(MAT_DIALOG_DATA);

  readonly campos: readonly CampoFicha[];

  constructor() {
    const usuario = this.data.usuario;
    this.campos = [
      { etiqueta: 'ID de registro', valor: String(usuario.id), icono: 'fingerprint' },
      { etiqueta: 'Correo electrónico', valor: usuario.correo, icono: 'mail_outline' },
      { etiqueta: 'Rol del sistema', valor: usuario.rol, icono: 'shield_outlined' },
      {
        etiqueta: 'Cargo asignado',
        valor: usuario.nombreCargo ?? 'Sin cargo asignado',
        icono: 'badge_outlined',
      },
      {
        etiqueta: 'Estado de la cuenta',
        valor: usuario.activo ? 'Activo' : 'Inactivo',
        icono: 'toggle_on',
      },
      {
        etiqueta: 'Fecha de creación',
        valor: new DatePipe('en-US').transform(usuario.fechaCreacion, 'dd/MM/yyyy HH:mm') ?? '—',
        icono: 'calendar_today',
      },
    ];
  }

  nombreCompleto(): string {
    return `${this.data.usuario.nombres} ${this.data.usuario.apellidos}`.trim();
  }

  iniciales(): string {
    const usuario = this.data.usuario;
    return `${usuario.nombres.charAt(0)}${usuario.apellidos.charAt(0)}`.toUpperCase();
  }

  cerrar(): void {
    this.dialogRef.close();
  }

  resetear(): void {
    this.dialogRef.close({ resetPassword: true });
  }
}
