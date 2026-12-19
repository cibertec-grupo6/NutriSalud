import { DatePipe } from '@angular/common';
import { Component, computed, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { GestionNotificacion, IntentoNotificacion } from '../../../core/models/notificacion.model';

@Component({
  selector: 'app-historial-envios',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './historial-envios.component.html',
})
export class HistorialEnviosComponent {
  readonly evaluaciones = input.required<GestionNotificacion[]>();
  readonly buscar = signal('');
  readonly tipo = signal('');
  readonly estado = signal('');
  readonly desde = signal('');
  readonly hasta = signal('');
  readonly filas = computed(() => this.evaluaciones().flatMap(e => e.intentos.map(i => ({ e, i })))
    .filter(({e, i}) => {
      const q = this.buscar().trim().toLowerCase();
      const fecha = i.fechaIntento.slice(0, 10);
      return `${e.trabajador} ${e.documento} ${e.empresa}`.toLowerCase().includes(q)
        && (!this.tipo() || e.tipo === this.tipo())
        && (!this.estado() || this.etiqueta(i.estado) === this.estado())
        && (!this.desde() || fecha >= this.desde()) && (!this.hasta() || fecha <= this.hasta());
    }).sort((a,b) => b.i.fechaIntento.localeCompare(a.i.fechaIntento) || b.i.id - a.i.id));
  etiqueta(estado: IntentoNotificacion['estado']): string {
    return estado === 'ENVIADO' || estado === 'ACEPTADO_SMTP' ? 'Aceptado por servidor'
      : estado === 'FALLIDO' ? 'Fallido' : estado === 'EN_PROCESO' ? 'En proceso' : 'Indeterminado';
  }
  limpiar(): void {
    this.buscar.set(''); this.tipo.set(''); this.estado.set(''); this.desde.set(''); this.hasta.set('');
  }
}
