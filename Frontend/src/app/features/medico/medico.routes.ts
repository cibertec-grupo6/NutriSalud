import { Routes } from '@angular/router';
import { PerfilComponent } from '../admin/perfil/perfil.component';
import { ProximamenteComponent } from '../enfermera/proximamente/proximamente.component';
import { MedicoInicioComponent } from './inicio/medico-inicio.component';
import { MedicoLayoutComponent } from './layout/medico-layout.component';

export const MEDICO_ROUTES: Routes = [
  {
    path: '',
    component: MedicoLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'inicio', component: MedicoInicioComponent },
      {
        path: 'historial',
        component: ProximamenteComponent,
        data: {
          titulo: 'Historial individual',
          descripcion:
            'La consulta de evaluaciones y la evolución del trabajador estará disponible pronto.',
          icono: 'history',
        },
      },
      {
        path: 'dashboard',
        component: ProximamenteComponent,
        data: {
          titulo: 'Dashboard médico',
          descripcion:
            'El análisis de resultados individuales y por empresa estará disponible pronto.',
          icono: 'monitoring',
        },
      },
      {
        path: 'notificaciones',
        component: ProximamenteComponent,
        data: {
          titulo: 'Comunicación de resultados',
          descripcion:
            'La revisión y autorización de la comunicación de resultados estará disponible pronto.',
          icono: 'campaign',
        },
      },
      {
        path: 'protocolos-salto',
        component: ProximamenteComponent,
        data: {
          titulo: 'Protocolos de salto',
          descripcion: 'Los protocolos de salto vertical estarán disponibles pronto.',
          icono: 'fitness_center',
        },
      },
      { path: 'perfil', component: PerfilComponent },
    ],
  },
];
