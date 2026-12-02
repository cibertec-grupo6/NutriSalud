import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CargoRequest } from '../../../core/models/cargo.model';

@Component({
  selector: 'app-cargo-form-dialog',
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
      <span class="text-lg font-semibold text-[#00365A]">Nuevo cargo</span>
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
          <mat-label>Nombre del cargo</mat-label>
          <input matInput formControlName="nombre" placeholder="Ej. Enfermera" />
          @if (form.controls.nombre.hasError('required')) {
            <mat-error>El nombre es obligatorio.</mat-error>
          } @else if (form.controls.nombre.hasError('minlength')) {
            <mat-error>Debe tener al menos 2 caracteres.</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Descripción</mat-label>
          <textarea matInput formControlName="descripcion" rows="3"></textarea>
          @if (form.controls.descripcion.hasError('required')) {
            <mat-error>La descripción es obligatoria.</mat-error>
          } @else if (form.controls.descripcion.hasError('minlength')) {
            <mat-error>Debe tener al menos 3 caracteres.</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions
      class="!m-0 !min-h-0 flex justify-end gap-3 border-t border-slate-200 !bg-slate-50 !px-6 !py-4"
    >
      <button mat-stroked-button type="button" (click)="cancelar()">Cancelar</button>
      <button mat-flat-button type="button" class="ns-primary-button" (click)="guardar()">
        Crear cargo
      </button>
    </mat-dialog-actions>
  `,
})
export class CargoFormDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly dialogRef = inject(MatDialogRef<CargoFormDialogComponent, CargoRequest>);

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    descripcion: ['', [Validators.required, Validators.minLength(3)]],
  });

  cancelar(): void {
    this.dialogRef.close();
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.dialogRef.close(this.form.getRawValue());
  }
}
