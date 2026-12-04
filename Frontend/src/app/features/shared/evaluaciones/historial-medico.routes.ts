import { Routes } from '@angular/router';
import { EvaluacionIMCDetalleComponent } from './evaluacion-imc-detalle.component';

export const HISTORIAL_MEDICO_ROUTES: Routes = [
  { path: 'imc/:id', component: EvaluacionIMCDetalleComponent, data: { permitirEdicion: false, volverUrl: '/medico/historial' } },
];