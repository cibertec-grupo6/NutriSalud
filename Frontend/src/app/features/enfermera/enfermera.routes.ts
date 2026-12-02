import { Routes } from '@angular/router';
import { EmpresasComponent } from '../admin/empresas/empresas.component';
import { PerfilComponent } from '../admin/perfil/perfil.component';
import { TrabajadoresComponent } from '../admin/trabajadores/trabajadores.component';
import { EnfermeraDashboardComponent } from './dashboard/enfermera-dashboard.component';
import { EnfermeraLayoutComponent } from './layout/enfermera-layout.component';

export const ENFERMERA_ROUTES: Routes = [
  {
    path: '',
    component: EnfermeraLayoutComponent,
    children: [
      { path: '', component: EnfermeraDashboardComponent },
      { path: 'empresas', component: EmpresasComponent },
      { path: 'trabajadores', component: TrabajadoresComponent },
      {
        path: 'imc',
        loadChildren: () => import('./imc/imc.routes').then((m) => m.IMC_ROUTES),
      },
      {
        path: 'salto-vertical',
        loadChildren: () =>
          import('./salto-vertical/salto.routes').then((m) => m.SALTO_ROUTES),
      },
      { path: 'perfil', component: PerfilComponent },
    ],
  },
];
