import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { EmpresaRequest, EmpresaResponse } from '../../../core/models/empresa.model';

export interface EmpresaFormDialogData {
  readonly empresa?: EmpresaResponse;
}

export interface EmpresaFormDialogResult {
  readonly id: number | null;
  readonly request: EmpresaRequest;
}

@Component({
  selector: 'app-empresa-form-dialog',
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
        <span class="block text-lg font-semibold text-[#00365A]">
          {{ esEdicion ? 'Editar empresa' : 'Nueva empresa' }}
        </span>
        <span class="mt-0.5 block text-sm text-slate-500">
          Datos de la empresa y su información de contacto.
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
        <mat-form-field appearance="outline" class="w-full md:col-span-2">
          <mat-label>Razón social</mat-label>
          <input matInput formControlName="razonSocial" />
          @if (form.controls.razonSocial.hasError('required')) {
            <mat-error>La razón social es obligatoria.</mat-error>
          } @else if (form.controls.razonSocial.hasError('minlength')) {
            <mat-error>Debe tener al menos 2 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>RUC</mat-label>
          <input matInput formControlName="ruc" maxlength="11" inputmode="numeric" />
          <mat-hint>11 dígitos</mat-hint>
          @if (form.controls.ruc.hasError('required')) {
            <mat-error>El RUC es obligatorio.</mat-error>
          } @else if (form.controls.ruc.hasError('pattern')) {
            <mat-error>Debe contener exactamente 11 dígitos.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Sector</mat-label>
          <input matInput formControlName="sector" />
          @if (form.controls.sector.hasError('required')) {
            <mat-error>El sector es obligatorio.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full md:col-span-2">
          <mat-label>Dirección</mat-label>
          <input matInput formControlName="direccion" />
          @if (form.controls.direccion.hasError('required')) {
            <mat-error>La dirección es obligatoria.</mat-error>
          } @else if (form.controls.direccion.hasError('minlength')) {
            <mat-error>Debe tener al menos 5 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Correo de contacto</mat-label>
          <input matInput type="email" formControlName="correoContacto" />
          @if (form.controls.correoContacto.hasError('required')) {
            <mat-error>El correo es obligatorio.</mat-error>
          } @else if (form.controls.correoContacto.hasError('email')) {
            <mat-error>Ingresa un correo válido.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Teléfono</mat-label>
          <input matInput formControlName="telefono" />
          @if (form.controls.telefono.hasError('required')) {
            <mat-error>El teléfono es obligatorio.</mat-error>
          } @else if (form.controls.telefono.hasError('pattern')) {
            <mat-error>Ingresa un teléfono válido (7 a 15 caracteres).</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions
      class="!m-0 !min-h-0 flex justify-end gap-3 border-t border-slate-200 !bg-slate-50 !px-6 !py-4"
    >
      <button mat-stroked-button type="button" (click)="cancelar()">Cancelar</button>
      <button mat-flat-button type="button" class="ns-primary-button" (click)="guardar()">
        {{ esEdicion ? 'Guardar cambios' : 'Crear empresa' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class EmpresaFormDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly dialogRef = inject(
    MatDialogRef<EmpresaFormDialogComponent, EmpresaFormDialogResult>,
  );

  readonly data = inject<EmpresaFormDialogData>(MAT_DIALOG_DATA);
  readonly esEdicion = this.data.empresa !== undefined;

  readonly form = this.fb.group({
    razonSocial: ['', [Validators.required, Validators.minLength(2)]],
    ruc: ['', [Validators.required, Validators.pattern(/^\d{11}$/)]],
    sector: ['', Validators.required],
    direccion: ['', [Validators.required, Validators.minLength(5)]],
    correoContacto: ['', [Validators.required, Validators.email]],
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{7,15}$/)]],
  });

  constructor() {
    const empresa = this.data.empresa;
    if (empresa) {
      this.form.patchValue({
        razonSocial: empresa.razonSocial,
        ruc: empresa.ruc,
        sector: empresa.sector,
        direccion: empresa.direccion,
        correoContacto: empresa.correoContacto,
        telefono: empresa.telefono,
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
      id: this.data.empresa?.id ?? null,
      request: this.form.getRawValue(),
    });
  }
}
