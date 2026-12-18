import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import {
  CategoriaEventoAuditoria,
  EventoAuditoria,
  TipoEventoAuditoriaOpcion,
} from '../../../core/models/auditoria.model';
import { AuditoriaService } from '../../../core/services/auditoria.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';

/** HU26 - Pantalla del administrador para revisar accesos y cambios administrativos. */
@Component({
  selector: 'app-auditoria',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auditoria.component.html',
})
export class AuditoriaComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly snackBar = inject(MatSnackBar);
  private readonly auditoriaService = inject(AuditoriaService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly columnas: string[] = ['fecha', 'evento', 'cuenta', 'responsable', 'resultado', 'detalle'];
  readonly pageSizeOptions = [10, 20, 50];

  readonly filtros = this.fb.group({
    categoria: '' as '' | CategoriaEventoAuditoria,
    tipo: '',
    cuenta: '',
    fechaDesde: '',
    fechaHasta: '',
  });

  readonly eventos = signal<EventoAuditoria[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly tamano = signal(20);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly hayFiltros = signal(false);

  private readonly tipos = signal<TipoEventoAuditoriaOpcion[]>([]);
  private readonly categoriaElegida = signal<'' | CategoriaEventoAuditoria>('');

  /** Tipos de evento disponibles según la categoría elegida. */
  readonly tiposVisibles = computed(() => {
    const categoria = this.categoriaElegida();
    return this.tipos().filter((t) => !categoria || t.categoria === categoria);
  });

  private solicitud = 0;

  constructor() {
    this.auditoriaService
      .listarTipos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (tipos) => this.tipos.set(tipos), error: () => undefined });

    this.cargar();
  }

  onCategoria(): void {
    this.categoriaElegida.set(this.filtros.controls.categoria.value);
    this.filtros.controls.tipo.setValue('');
  }

  aplicarFiltros(): void {
    const { fechaDesde, fechaHasta } = this.filtros.getRawValue();
    if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
      this.snackBar.open("La fecha 'desde' no puede ser posterior a la fecha 'hasta'.", 'Cerrar', {
        duration: 5000,
        horizontalPosition: 'center',
        verticalPosition: 'top',
        panelClass: ['ns-error-snackbar'],
      });
      return;
    }
    this.pagina.set(0);
    this.cargar();
  }

  limpiarFiltros(): void {
    this.filtros.reset();
    this.categoriaElegida.set('');
    this.pagina.set(0);
    this.cargar();
  }

  onPagina(evento: PageEvent): void {
    this.pagina.set(evento.pageIndex);
    this.tamano.set(evento.pageSize);
    this.cargar();
  }

  cargar(): void {
    const valores = this.filtros.getRawValue();
    const numeroSolicitud = ++this.solicitud;

    this.cargando.set(true);
    this.error.set(false);
    this.hayFiltros.set(
      !!(valores.categoria || valores.tipo || valores.cuenta.trim() || valores.fechaDesde || valores.fechaHasta),
    );

    this.auditoriaService
      .consultarEventos({
        categoria: valores.categoria || null,
        tipo: valores.tipo || null,
        cuenta: valores.cuenta,
        fechaDesde: valores.fechaDesde || null,
        fechaHasta: valores.fechaHasta || null,
        pagina: this.pagina(),
        tamano: this.tamano(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (numeroSolicitud === this.solicitud) this.cargando.set(false);
        }),
      )
      .subscribe({
        next: (respuesta) => {
          // Ignora respuestas viejas si el administrador cambió los filtros mientras cargaba.
          if (numeroSolicitud !== this.solicitud) return;
          this.eventos.set(respuesta.contenido);
          this.total.set(respuesta.totalElementos);
        },
        error: (error: HttpErrorResponse) => {
          if (numeroSolicitud !== this.solicitud) return;
          this.error.set(true);
          this.eventos.set([]);
          this.total.set(0);
          mostrarErrorHttp(error, this.snackBar);
        },
      });
  }
}
