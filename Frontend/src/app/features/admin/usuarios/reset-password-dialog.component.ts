import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ResetPasswordRequest, UsuarioResponse } from '../../../core/models/usuario.model';
import { coincideCon } from '../../../shared/validators/password.validator';

export interface ResetPasswordDialogData {
  readonly usuario: UsuarioResponse;
}

@Component({
  selector: 'app-reset-password-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2
      mat-dialog-title
      class="!m-0 !flex items-center justify-between border-b border-slate-200 !px-6 !py-4"
    >
      <span class="min-w-0">
        <span class="block text-lg font-semibold text-[#00365A]">Restablecer contraseña</span>
        <span class="mt-0.5 block break-all text-sm text-slate-500">
          Nueva contraseña para {{ data.usuario.correo }}.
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
      <form [formGroup]="form" class="flex flex-col gap-3">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Nueva contraseña</mat-label>
          <input
            matInput
            type="password"
            formControlName="passwordNueva"
            autocomplete="new-password"
          />
          <mat-hint>Mínimo 6 caracteres</mat-hint>
          @if (form.controls.passwordNueva.hasError('required')) {
            <mat-error>La contraseña es obligatoria.</mat-error>
          } @else if (form.controls.passwordNueva.hasError('minlength')) {
            <mat-error>Debe tener al menos 6 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Confirmar contraseña</mat-label>
          <input
            matInput
            type="password"
            formControlName="confirmarPassword"
            autocomplete="new-password"
          />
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
      <button mat-flat-button type="button" class="ns-primary-button" (click)="guardar()">
        Restablecer
      </button>
    </mat-dialog-actions>
  `,
})
export class ResetPasswordDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly dialogRef = inject(
    MatDialogRef<ResetPasswordDialogComponent, ResetPasswordRequest>,
  );

  readonly data = inject<ResetPasswordDialogData>(MAT_DIALOG_DATA);

  readonly form = this.fb.group(
    {
      passwordNueva: ['', [Validators.required, Validators.minLength(6)]],
      confirmarPassword: ['', [Validators.required, Validators.minLength(6)]],
    },
    { validators: coincideCon('passwordNueva', 'confirmarPassword') },
  );

  cancelar(): void {
    this.dialogRef.close();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { passwordNueva } = this.form.getRawValue();
    this.dialogRef.close({ nuevaPassword: passwordNueva });
  }
}
