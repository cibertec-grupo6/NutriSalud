import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { UsuarioService } from '../../../core/services/usuario.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { coincideCon } from '../../../shared/validators/password.validator';

type CampoPassword = 'passwordActual' | 'passwordNueva' | 'confirmarPassword';

@Component({
  selector: 'app-cambiar-password-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2
      mat-dialog-title
      class="!m-0 !flex items-center justify-between border-b border-slate-200 !px-6 !py-4"
    >
      <span class="min-w-0">
        <span class="block text-lg font-semibold text-[#00365A]">Cambiar contraseña</span>
        <span class="mt-0.5 block text-sm text-slate-500">
          Utiliza una contraseña de al menos 6 caracteres.
        </span>
      </span>
      <button
        mat-icon-button
        type="button"
        class="shrink-0 text-slate-500"
        aria-label="Cerrar"
        (click)="cancelar()"
      >
        <mat-icon>close</mat-icon>
      </button>
    </h2>

    <mat-dialog-content class="!m-0 !overflow-x-hidden !px-6 !py-5">
      <form [formGroup]="form" (ngSubmit)="guardar()" class="flex flex-col gap-3">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Contraseña actual</mat-label>
          <input
            matInput
            [type]="visible.passwordActual() ? 'text' : 'password'"
            formControlName="passwordActual"
            autocomplete="current-password"
          />
          <button
            mat-icon-button
            matSuffix
            type="button"
            class="text-slate-500"
            [attr.aria-label]="visible.passwordActual() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
            (click)="alternar('passwordActual', $event)"
          >
            <mat-icon>{{ visible.passwordActual() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          @if (form.controls.passwordActual.hasError('required')) {
            <mat-error>Ingresa tu contraseña actual.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Nueva contraseña</mat-label>
          <input
            matInput
            [type]="visible.passwordNueva() ? 'text' : 'password'"
            formControlName="passwordNueva"
            autocomplete="new-password"
          />
          <button
            mat-icon-button
            matSuffix
            type="button"
            class="text-slate-500"
            [attr.aria-label]="visible.passwordNueva() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
            (click)="alternar('passwordNueva', $event)"
          >
            <mat-icon>{{ visible.passwordNueva() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          <mat-hint>Mínimo 6 caracteres</mat-hint>
          @if (form.controls.passwordNueva.hasError('required')) {
            <mat-error>La nueva contraseña es obligatoria.</mat-error>
          } @else if (form.controls.passwordNueva.hasError('minlength')) {
            <mat-error>Debe tener al menos 6 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Confirmar contraseña</mat-label>
          <input
            matInput
            [type]="visible.confirmarPassword() ? 'text' : 'password'"
            formControlName="confirmarPassword"
            autocomplete="new-password"
          />
          <button
            mat-icon-button
            matSuffix
            type="button"
            class="text-slate-500"
            [attr.aria-label]="
              visible.confirmarPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'
            "
            (click)="alternar('confirmarPassword', $event)"
          >
            <mat-icon>{{ visible.confirmarPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
          @if (form.controls.confirmarPassword.hasError('required')) {
            <mat-error>Confirma la contraseña.</mat-error>
          }
        </mat-form-field>

        @if (form.hasError('passwordsNoCoinciden') && form.controls.confirmarPassword.touched) {
          <p class="-mt-1 text-xs text-[#C8102E]">Las contraseñas no coinciden.</p>
        }
      </form>
    </mat-dialog-content>

    <mat-dialog-actions
      class="!m-0 !min-h-0 flex justify-end gap-3 border-t border-slate-200 !bg-slate-50 !px-6 !py-4"
    >
      <button mat-stroked-button type="button" (click)="cancelar()">Cancelar</button>
      <button
        mat-flat-button
        type="button"
        class="ns-primary-button"
        [disabled]="guardando() || form.invalid"
        (click)="guardar()"
      >
        @if (guardando()) {
          <mat-spinner diameter="18"></mat-spinner>
        }
        Guardar contraseña
      </button>
    </mat-dialog-actions>
  `,
})
export class CambiarPasswordDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<CambiarPasswordDialogComponent, boolean>);
  private readonly usuarioService = inject(UsuarioService);

  readonly guardando = signal(false);
  readonly visible = {
    passwordActual: signal(false),
    passwordNueva: signal(false),
    confirmarPassword: signal(false),
  };

  readonly form = this.fb.group(
    {
      passwordActual: ['', Validators.required],
      passwordNueva: ['', [Validators.required, Validators.minLength(6)]],
      confirmarPassword: ['', Validators.required],
    },
    { validators: coincideCon('passwordNueva', 'confirmarPassword') },
  );

  alternar(campo: CampoPassword, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.visible[campo].update((valor) => !valor);
  }

  cancelar(): void {
    this.dialogRef.close(false);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { passwordActual, passwordNueva } = this.form.getRawValue();
    this.guardando.set(true);

    this.usuarioService
      .cambiarMiPassword({ passwordActual, passwordNueva })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: (mensaje) => {
          this.snackBar.open(mensaje || 'Contraseña actualizada correctamente.', 'Cerrar', {
            duration: 4000,
            horizontalPosition: 'center',
            verticalPosition: 'top',
            panelClass: ['ns-success-snackbar'],
          });
          this.dialogRef.close(true);
        },
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }
}
