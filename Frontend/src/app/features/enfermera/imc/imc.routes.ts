import { Routes } from '@angular/router';
import { EvaluacionIMCDetalleComponent } from './evaluacion-imc-detalle.component';
import { EvaluacionIMCFormComponent } from './evaluacion-imc-form.component';
import { EvaluacionesIMCListComponent } from './evaluaciones-imc-list.component';

/** Rutas del módulo de Evaluación IMC, montadas bajo /enfermera/imc. */
export const IMC_ROUTES: Routes = [
  { path: '', component: EvaluacionesIMCListComponent },
  { path: 'nuevo', component: EvaluacionIMCFormComponent },
  { path: ':id', component: EvaluacionIMCDetalleComponent },
  { path: ':id/editar', component: EvaluacionIMCFormComponent },
];
