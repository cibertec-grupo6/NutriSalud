import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import {
  ClasificacionSalto,
  claseClasificacionSalto,
  etiquetaClasificacionSalto,
} from '../../../core/models/evaluacion.model';

interface FilaClasificacion {
  readonly rango: string;
  readonly clasificacion: ClasificacionSalto;
  readonly interpretacion: string;
}

@Component({
  selector: 'app-clasificacion-salto-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2
      mat-dialog-title
      class="!m-0 !flex items-center justify-between border-b border-slate-200 !px-6 !py-4"
    >
      <span>
        <span class="block text-lg font-semibold text-[#00365A]">Tabla de clasificación Test de Sargent</span>
        <span class="mt-0.5 block text-sm text-slate-500">
          Altura de salto = alcance en salto − alcance en reposo
        </span>
      </span>
      <mat-icon class="text-slate-400">fitness_center</mat-icon>
    </h2>

    <mat-dialog-content class="!m-0 !overflow-x-hidden !px-6 !py-5">
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr class="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            <th class="!py-2 !pr-4 font-semibold">Altura (cm)</th>
            <th class="!py-2 !pr-4 font-semibold">Clasificación</th>
            <th class="!py-2 font-semibold">Interpretación</th>
          </tr>
        </thead>
        <tbody>
          @for (fila of filas; track fila.clasificacion) {
            <tr class="border-b border-slate-100 last:border-0">
              <td class="!py-3 !pr-4 font-medium text-slate-800">{{ fila.rango }}</td>
              <td class="!py-3 !pr-4">
                <span
                  class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset"
                  [class]="claseClasificacionSalto(fila.clasificacion)"
                >
                  {{ etiquetaClasificacionSalto(fila.clasificacion) }}
                </span>
              </td>
              <td class="!py-3 text-slate-600">{{ fila.interpretacion }}</td>
            </tr>
          }
        </tbody>
      </table>
    </mat-dialog-content>

    <mat-dialog-actions class="!m-0 !min-h-0 justify-end border-t border-slate-200 !bg-slate-50 !px-6 !py-4">
      <button mat-flat-button type="button" class="ns-primary-button" mat-dialog-close>Cerrar</button>
    </mat-dialog-actions>
  `,
})
export class ClasificacionSaltoDialogComponent {
  readonly filas: readonly FilaClasificacion[] = [
    { rango: '< 30', clasificacion: 'DEFICIENTE', interpretacion: 'Rendimiento por debajo del esperado' },
    { rango: '30 – 39', clasificacion: 'REGULAR', interpretacion: 'Rendimiento aceptable' },
    { rango: '40 – 49', clasificacion: 'BUENO', interpretacion: 'Rendimiento dentro del promedio' },
    { rango: '50 – 59', clasificacion: 'MUY_BUENO', interpretacion: 'Rendimiento por encima del promedio' },
    { rango: '≥ 60', clasificacion: 'EXCELENTE', interpretacion: 'Rendimiento sobresaliente' },
  ];

  protected readonly claseClasificacionSalto = claseClasificacionSalto;
  protected readonly etiquetaClasificacionSalto = etiquetaClasificacionSalto;
}
