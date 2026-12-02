import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-proximamente',
  standalone: true,
  imports: [MatIconModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-5">
      <header>
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C8102E]">
          Módulo en preparación
        </p>
        <h1 class="mt-1 !text-xl !font-semibold !leading-7 !tracking-tight text-[#00365A]">
          {{ titulo }}
        </h1>
        <p class="mt-1 text-sm text-slate-500">
          Este módulo estará disponible próximamente en el panel de enfermería.
        </p>
      </header>

      <div class="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
        <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#00365A]/10 text-[#00365A]">
          <mat-icon class="!h-7 !w-7 !text-[28px]">{{ icono }}</mat-icon>
        </span>
        <span class="mt-5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-700">
          Próximamente
        </span>
        <h2 class="mt-3 !text-lg !font-semibold !leading-6 text-slate-800">
          {{ titulo }} estará disponible pronto
        </h2>
        <p class="mt-2 max-w-md text-sm leading-6 text-slate-500">
          {{ descripcion }}
        </p>
      </div>
    </section>
  `,
})
export class ProximamenteComponent {
  private readonly route = inject(ActivatedRoute);

  readonly titulo: string;
  readonly descripcion: string;
  readonly icono: string;

  constructor() {
    const data = this.route.snapshot.data;
    this.titulo = String(data['titulo'] ?? 'Módulo');
    this.descripcion = String(
      data['descripcion'] ?? 'Estará disponible próximamente.',
    );
    this.icono = String(data['icono'] ?? 'construction');
  }
}
