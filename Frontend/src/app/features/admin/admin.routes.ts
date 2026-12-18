import { Routes } from '@angular/router';

/** Rutas del panel de administración, montadas bajo /admin. */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
      },
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./usuarios/usuarios.component').then((m) => m.UsuariosComponent),
      },
      {
        path: 'cargos',
        loadComponent: () =>
          import('./cargos/cargos.component').then((m) => m.CargosComponent),
      },
      {
        path: 'empresas',
        loadComponent: () =>
          import('./empresas/empresas.component').then((m) => m.EmpresasComponent),
      },
      {
        path: 'trabajadores',
        loadComponent: () =>
          import('./trabajadores/trabajadores.component').then((m) => m.TrabajadoresComponent),
      },
      {
        path: 'perfil',
        loadComponent: () =>
          import('./perfil/perfil.component').then((m) => m.PerfilComponent),
      },
      {
        path: 'auditoria',
        loadComponent: () =>
          import('./auditoria/auditoria.component').then((m) => m.AuditoriaComponent),
      },
      {
        path: 'notificaciones',
        loadComponent: () => import('../medico/notificaciones/notificaciones.component').then((m) => m.NotificacionesComponent),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
