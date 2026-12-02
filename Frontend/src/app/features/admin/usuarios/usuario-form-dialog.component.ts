import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CargoResponse } from '../../../core/models/cargo.model';
import { RolPersonal, UsuarioRequest } from '../../../core/models/usuario.model';
import { coincideCon } from '../../../shared/validators/password.validator';

export interface UsuarioFormDialogData {
  readonly cargos: readonly CargoResponse[];
}

@Component({
  selector: 'app-usuario-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2
      mat-dialog-title
      class="!m-0 !flex items-center justify-between border-b border-slate-200 !px-6 !py-4"
    >
      <span class="min-w-0">
        <span class="block text-lg font-semibold text-[#00365A]">Registrar personal</span>
        <span class="mt-0.5 block text-sm text-slate-500">
          Registra un nuevo miembro del personal autorizado.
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
      <form [formGroup]="form" class="grid grid-cols-1 gap-x-4 gap-y-2 md:grid-cols-2">
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Nombres</mat-label>
          <input matInput formControlName="nombres" autocomplete="given-name" />
          @if (form.controls.nombres.hasError('required')) {
            <mat-error>El nombre es obligatorio.</mat-error>
          } @else if (form.controls.nombres.hasError('minlength')) {
            <mat-error>Debe tener al menos 2 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Apellidos</mat-label>
          <input matInput formControlName="apellidos" autocomplete="family-name" />
          @if (form.controls.apellidos.hasError('required')) {
            <mat-error>Los apellidos son obligatorios.</mat-error>
          } @else if (form.controls.apellidos.hasError('minlength')) {
            <mat-error>Debe tener al menos 2 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full md:col-span-2">
          <mat-label>Correo electrónico</mat-label>
          <input matInput type="email" formControlName="correo" autocomplete="email" />
          @if (form.controls.correo.hasError('required')) {
            <mat-error>El correo es obligatorio.</mat-error>
          } @else if (form.controls.correo.hasError('email')) {
            <mat-error>Ingresa un correo válido.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Rol</mat-label>
          <mat-select formControlName="rol">
            <mat-option value="ENFERMERA">Enfermera</mat-option>
            <mat-option value="MEDICO">Médico</mat-option>
          </mat-select>
          @if (form.controls.rol.hasError('required')) {
            <mat-error>Selecciona un rol.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Cargo</mat-label>
          <mat-select formControlName="cargoId">
            @for (cargo of data.cargos; track cargo.id) {
              <mat-option [value]="cargo.id">{{ cargo.nombre }}</mat-option>
            }
          </mat-select>
          @if (form.controls.cargoId.hasError('required')) {
            <mat-error>Selecciona un cargo.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Contraseña</mat-label>
          <input matInput type="password" formControlName="password" autocomplete="new-password" />
          <mat-hint>Mínimo 6 caracteres</mat-hint>
          @if (form.controls.password.hasError('required')) {
            <mat-error>La contraseña es obligatoria.</mat-error>
          } @else if (form.controls.password.hasError('minlength')) {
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
        Crear usuario
      </button>
    </mat-dialog-actions>
  `,
})
export class UsuarioFormDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly dialogRef = inject(MatDialogRef<UsuarioFormDialogComponent, UsuarioRequest>);

  readonly data = inject<UsuarioFormDialogData>(MAT_DIALOG_DATA);

  readonly form = this.fb.group(
    {
      nombres: ['', [Validators.required, Validators.minLength(2)]],
      apellidos: ['', [Validators.required, Validators.minLength(2)]],
      correo: ['', [Validators.required, Validators.email]],
      rol: ['ENFERMERA' as RolPersonal, Validators.required],
      cargoId: [null as number | null, Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmarPassword: ['', [Validators.required, Validators.minLength(6)]],
    },
    { validators: coincideCon('password', 'confirmarPassword') },
  );

  cancelar(): void {
    this.dialogRef.close();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { confirmarPassword: _confirmarPassword, ...request } = this.form.getRawValue();
    this.dialogRef.close(request);
  }
}
