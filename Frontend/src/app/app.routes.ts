import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { AccesoDenegadoComponent } from './features/auth/acceso-denegado/acceso-denegado.component';
import { LoginComponent } from './features/auth/login/login.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent },
  { path: 'acceso-denegado', component: AccesoDenegadoComponent },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: 'enfermera',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ENFERMERA'] },
    loadChildren: () =>
      import('./features/enfermera/enfermera.routes').then((m) => m.ENFERMERA_ROUTES),
  },
  {
    path: 'medico',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['MEDICO'] },
    loadChildren: () => import('./features/medico/medico.routes').then((m) => m.MEDICO_ROUTES),
  },
  { path: '**', redirectTo: 'login' },
];
