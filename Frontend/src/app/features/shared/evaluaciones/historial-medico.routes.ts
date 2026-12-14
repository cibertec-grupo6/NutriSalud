import { Routes } from '@angular/router';
import { HistorialIndividualComponent } from '../../medico/historial/historial-individual.component';
import { EvaluacionIMCDetalleComponent } from './evaluacion-imc-detalle.component';

export const HISTORIAL_MEDICO_ROUTES: Routes = [
  { path: '', component: HistorialIndividualComponent },
  { path: 'imc/:id', component: EvaluacionIMCDetalleComponent, data: { permitirEdicion: false, volverUrl: '/medico/historial' } },
];
