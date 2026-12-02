import { Routes } from '@angular/router';
import { EvaluacionSaltoDetalleComponent } from './evaluacion-salto-detalle.component';
import { EvaluacionSaltoFormComponent } from './evaluacion-salto-form.component';
import { EvaluacionesSaltoListComponent } from './evaluaciones-salto-list.component';

/** Rutas del módulo de Salto Vertical, montadas bajo /enfermera/salto-vertical. */
export const SALTO_ROUTES: Routes = [
  { path: '', component: EvaluacionesSaltoListComponent },
  { path: 'nuevo', component: EvaluacionSaltoFormComponent },
  { path: ':id', component: EvaluacionSaltoDetalleComponent },
  { path: ':id/editar', component: EvaluacionSaltoFormComponent },
];
