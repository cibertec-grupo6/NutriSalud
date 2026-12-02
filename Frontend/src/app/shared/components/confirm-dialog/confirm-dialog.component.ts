import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  readonly titulo: string;
  readonly mensaje: string;
  readonly confirmarTexto?: string;
  readonly cancelarTexto?: string;
  readonly peligroso?: boolean;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2
      mat-dialog-title
      class="!m-0 !flex items-center justify-between border-b border-slate-200 !px-6 !py-4"
    >
      <span class="text-lg font-semibold text-[#00365A]">{{ data.titulo }}</span>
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
      <div class="flex items-start gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          [class]="data.peligroso ? 'bg-red-50 text-[#C8102E]' : 'bg-sky-50 text-[#00365A]'"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]">
            {{ data.peligroso ? 'warning' : 'help_outline' }}
          </mat-icon>
        </div>

        <p class="min-w-0 flex-1 text-sm leading-6 text-slate-600">{{ data.mensaje }}</p>
      </div>
    </mat-dialog-content>

    <mat-dialog-actions
      class="!m-0 !min-h-0 flex justify-end gap-3 border-t border-slate-200 !bg-slate-50 !px-6 !py-4"
    >
      <button mat-stroked-button type="button" (click)="cancelar()">
        {{ data.cancelarTexto ?? 'Cancelar' }}
      </button>
      @if (data.peligroso) {
        <button mat-flat-button type="button" class="ns-danger-button" (click)="confirmar()">
          {{ data.confirmarTexto ?? 'Eliminar' }}
        </button>
      } @else {
        <button mat-flat-button type="button" class="ns-primary-button" (click)="confirmar()">
          {{ data.confirmarTexto ?? 'Confirmar' }}
        </button>
      }
    </mat-dialog-actions>
  `,
})
export class ConfirmDialogComponent {
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent, boolean>);

  cancelar(): void {
    this.dialogRef.close(false);
  }

  confirmar(): void {
    this.dialogRef.close(true);
  }
}
