import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { EmpresaResponse } from '../../../core/models/empresa.model';
import {
  TipoDocumento,
  TrabajadorRequest,
  TrabajadorResponse,
} from '../../../core/models/trabajador.model';
import { documentoValido } from '../../../shared/validators/documento.validator';

export interface TrabajadorFormDialogData {
  readonly empresas: readonly EmpresaResponse[];
  readonly trabajador?: TrabajadorResponse;
}

export interface TrabajadorFormDialogResult {
  readonly id: number | null;
  readonly request: TrabajadorRequest;
}

@Component({
  selector: 'app-trabajador-form-dialog',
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
        <span class="block text-lg font-semibold text-[#00365A]">
          {{ esEdicion ? 'Editar trabajador' : 'Nuevo trabajador' }}
        </span>
        <span class="mt-0.5 block text-sm text-slate-500">
          Datos personales, cargo y empresa de pertenencia.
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
          <input matInput formControlName="nombres" />
          @if (form.controls.nombres.hasError('required')) {
            <mat-error>El nombre es obligatorio.</mat-error>
          } @else if (form.controls.nombres.hasError('minlength')) {
            <mat-error>Debe tener al menos 2 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Apellidos</mat-label>
          <input matInput formControlName="apellidos" />
          @if (form.controls.apellidos.hasError('required')) {
            <mat-error>Los apellidos son obligatorios.</mat-error>
          } @else if (form.controls.apellidos.hasError('minlength')) {
            <mat-error>Debe tener al menos 2 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Tipo de documento</mat-label>
          <mat-select formControlName="tipoDocumento">
            <mat-option value="DNI">DNI</mat-option>
            <mat-option value="CE">CE</mat-option>
            <mat-option value="PASAPORTE">Pasaporte</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Documento de identidad</mat-label>
          <input matInput formControlName="documentoIdentidad" />
          <mat-hint>
            {{ form.controls.tipoDocumento.value === 'DNI' ? '8 dígitos' : '6 a 15 alfanuméricos' }}
          </mat-hint>
          @if (form.controls.documentoIdentidad.hasError('required')) {
            <mat-error>El documento es obligatorio.</mat-error>
          } @else if (form.hasError('documentoInvalido')) {
            <mat-error>{{ form.getError('documentoInvalido') }}</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full md:col-span-2">
          <mat-label>Correo electrónico</mat-label>
          <input matInput type="email" formControlName="correo" />
          @if (form.controls.correo.hasError('required')) {
            <mat-error>El correo es obligatorio.</mat-error>
          } @else if (form.controls.correo.hasError('email')) {
            <mat-error>Ingresa un correo válido.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Cargo</mat-label>
          <input matInput formControlName="cargo" />
          @if (form.controls.cargo.hasError('required')) {
            <mat-error>El cargo es obligatorio.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Área</mat-label>
          <input matInput formControlName="area" />
          @if (form.controls.area.hasError('required')) {
            <mat-error>El área es obligatoria.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full md:col-span-2">
          <mat-label>Empresa</mat-label>
          <mat-select formControlName="empresaId">
            @for (empresa of data.empresas; track empresa.id) {
              <mat-option [value]="empresa.id">{{ empresa.razonSocial }}</mat-option>
            }
          </mat-select>
          @if (form.controls.empresaId.hasError('required')) {
            <mat-error>Selecciona una empresa.</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions
      class="!m-0 !min-h-0 flex justify-end gap-3 border-t border-slate-200 !bg-slate-50 !px-6 !py-4"
    >
      <button mat-stroked-button type="button" (click)="cancelar()">Cancelar</button>
      <button mat-flat-button type="button" class="ns-primary-button" (click)="guardar()">
        {{ esEdicion ? 'Guardar cambios' : 'Crear trabajador' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class TrabajadorFormDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly dialogRef = inject(
    MatDialogRef<TrabajadorFormDialogComponent, TrabajadorFormDialogResult>,
  );

  readonly data = inject<TrabajadorFormDialogData>(MAT_DIALOG_DATA);
  readonly esEdicion = this.data.trabajador !== undefined;

  readonly form = this.fb.group(
    {
      nombres: ['', [Validators.required, Validators.minLength(2)]],
      apellidos: ['', [Validators.required, Validators.minLength(2)]],
      tipoDocumento: ['DNI' as TipoDocumento, Validators.required],
      documentoIdentidad: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      cargo: ['', Validators.required],
      area: ['', Validators.required],
      empresaId: [null as number | null, Validators.required],
    },
    { validators: documentoValido('tipoDocumento', 'documentoIdentidad') },
  );

  constructor() {
    const trabajador = this.data.trabajador;
    if (trabajador) {
      this.form.patchValue({
        nombres: trabajador.nombres,
        apellidos: trabajador.apellidos,
        tipoDocumento: trabajador.tipoDocumento,
        documentoIdentidad: trabajador.documentoIdentidad,
        correo: trabajador.correo,
        cargo: trabajador.cargo,
        area: trabajador.area,
        empresaId: trabajador.empresaId,
      });
    }
  }

  cancelar(): void {
    this.dialogRef.close();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.dialogRef.close({
      id: this.data.trabajador?.id ?? null,
      request: this.form.getRawValue(),
    });
  }
}
