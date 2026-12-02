import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

interface TarjetaSeguimiento {
  readonly titulo: string;
  readonly descripcion: string;
  readonly ruta: string;
  readonly boton: string;
  readonly acento: string;
  readonly icono: string;
  readonly estiloIcono: string;
}

@Component({
  selector: 'app-medico-inicio',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section>
      <header>
        <h1 class="!text-2xl !font-bold !leading-8 tracking-tight text-[#00365A]">
          Seguimiento médico
        </h1>
        <p class="mt-1 text-sm text-slate-500">Perfil: Médico ocupacional · NutriSalud</p>
      </header>

      <div class="mt-5 rounded-xl border-l-4 border-[#00365A] bg-[#EBF4FA] p-4">
        <div class="flex items-start gap-3">
          <mat-icon class="!h-5 !w-5 !text-[20px] shrink-0 text-[#00365A]">info_outline</mat-icon>
          <p class="text-sm leading-6 text-[#00365A]">
            Tu espacio de seguimiento. Consulta resultados de las empresas asignadas.
          </p>
        </div>
      </div>

      <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        @for (tarjeta of tarjetas; track tarjeta.titulo) {
          <article
            class="relative flex min-h-[210px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span class="absolute inset-x-0 top-0 h-1" [style.background-color]="tarjeta.acento"></span>

            <div class="flex items-start justify-between gap-3 pt-1">
              <h2 class="!text-base !font-semibold !leading-6 text-[#00365A]">
                {{ tarjeta.titulo }}
              </h2>
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                [class]="tarjeta.estiloIcono"
              >
                <mat-icon class="!h-5 !w-5 !text-[20px]">{{ tarjeta.icono }}</mat-icon>
              </span>
            </div>

            <p class="mt-2 flex-1 text-sm leading-6 text-slate-500">{{ tarjeta.descripcion }}</p>

            <a
              [routerLink]="tarjeta.ruta"
              class="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#00365A] transition hover:border-[#00365A]/40 hover:bg-slate-50"
            >
              {{ tarjeta.boton }}
              <mat-icon class="!h-4 !w-4 !text-[16px]">arrow_forward</mat-icon>
            </a>
          </article>
        }
      </div>

      <div class="mt-6">
        <a
          routerLink="/medico/protocolos-salto"
          class="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:border-[#00365A]/40 hover:text-[#00365A]"
        >
          <mat-icon class="!h-4 !w-4 !text-[16px]">fitness_center</mat-icon>
          Protocolos de salto
        </a>
      </div>
    </section>
  `,
})
export class MedicoInicioComponent {
  readonly tarjetas: readonly TarjetaSeguimiento[] = [
    {
      titulo: 'Historial individual',
      descripcion: 'Consultar evaluaciones y la evolución del trabajador.',
      ruta: '/medico/historial',
      boton: 'Abrir historial',
      acento: '#00365A',
      icono: 'history',
      estiloIcono: 'bg-[#00365A]/10 text-[#00365A]',
    },
    {
      titulo: 'Dashboard médico',
      descripcion: 'Analizar resultados individuales y por empresa.',
      ruta: '/medico/dashboard',
      boton: 'Abrir dashboard',
      acento: '#0284C7',
      icono: 'monitoring',
      estiloIcono: 'bg-sky-50 text-[#0284C7]',
    },
    {
      titulo: 'Comunicación de resultados',
      descripcion: 'Revisar resultados y autorizar su comunicación.',
      ruta: '/medico/notificaciones',
      boton: 'Abrir comunicación',
      acento: '#D90429',
      icono: 'campaign',
      estiloIcono: 'bg-[#D90429]/10 text-[#D90429]',
    },
  ];
}
