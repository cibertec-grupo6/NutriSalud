import { DatePipe, KeyValuePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatTabsModule } from '@angular/material/tabs';
import { HistorialEnviosComponent } from './historial-envios.component';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter, finalize, switchMap } from 'rxjs';
import { GestionNotificacion } from '../../../core/models/notificacion.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-notificaciones',
  standalone: true,
  imports: [DatePipe, KeyValuePipe, MatButtonModule, MatProgressSpinnerModule, MatTabsModule, HistorialEnviosComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notificaciones.component.html',
  styleUrl: './notificaciones.component.scss',
})
export class NotificacionesComponent {
  private readonly service = inject(NotificacionService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);
  private readonly rol = inject(AuthService).getRol();
  readonly auditoria = this.rol === 'ADMIN';
  readonly esMedico = this.rol === 'MEDICO';
  readonly evaluaciones = signal<GestionNotificacion[]>([]);
  readonly pestana = signal(0);
  readonly cargando = signal(false);
  readonly ocupado = signal(false);
  readonly error = signal(false);

  constructor() {
    this.cargar();
  }

  cargar(): void {
    if (this.cargando() || this.ocupado()) return;
    this.cargando.set(true);
    this.error.set(false);
    this.service
      .consultar(this.auditoria)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (datos) => this.evaluaciones.set(datos),
        error: (error) => this.mostrarFallo(error),
      });
  }

  estadoCorreo(e: GestionNotificacion): string {
    return (
      e.intentos[0]?.estado ?? (e.estado === 'ENVIADO' ? 'ENVIADO (anterior)' : 'SIN INTENTOS')
    );
  }

  puedeEnviar(e: GestionNotificacion): boolean {
    return (
      this.esMedico &&
      e.estado === 'APROBADO' &&
      (!e.intentos.length || e.intentos[0].estado === 'FALLIDO')
    );
  }

  confirmar(e: GestionNotificacion, accion: 'aprobar' | 'enviar'): void {
    if (!this.esMedico || this.ocupado() || this.cargando() || this.error()) return;
    if (accion === 'aprobar' ? e.estado !== 'PENDIENTE' : !this.puedeEnviar(e)) return;
    this.ocupado.set(true);
    this.dialog
      .open(ConfirmDialogComponent, {
        width: '480px',
        data: {
          titulo:
            accion === 'aprobar' ? 'Aprobar resultado revisado' : 'Confirmar envío de resultado',
          mensaje:
            accion === 'aprobar'
              ? `Confirma que revisaste las mediciones y el resultado de ${e.trabajador}, evaluación ${e.tipo} #${e.evaluacionId}. La aprobación impide corregir las mediciones.`
              : `Se enviará la evaluación ${e.tipo} #${e.evaluacionId} de ${e.trabajador} al correo ${e.correo || '(sin correo registrado)'}.`,
          confirmarTexto: accion === 'aprobar' ? 'Aprobar' : 'Confirmar envío',
        },
      })
      .afterClosed()
      .pipe(
        filter((confirmado) => confirmado === true),
        switchMap(() => this.service.ejecutar(e, accion)),
        switchMap(() => this.service.consultar(false)),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.ocupado.set(false)),
      )
      .subscribe({
        next: (datos) => {
          this.evaluaciones.set(datos);
          const actual = datos.find(
            (dato) => dato.tipo === e.tipo && dato.evaluacionId === e.evaluacionId,
          );
          const mensaje =
            accion === 'aprobar'
              ? 'Aprobación registrada.'
              : actual?.intentos[0]?.estado === 'FALLIDO'
                ? 'El envío falló. Revisa el intento registrado antes de reintentar.'
                 : ['ENVIADO', 'ACEPTADO_SMTP'].includes(actual?.intentos[0]?.estado ?? '')
                  ? 'El servidor de correo aceptó el envío.'
                  : 'El resultado del envío no está confirmado. Consulta el historial.';
          this.snackBar.open(mensaje, 'Cerrar', { duration: 6000 });
        },
        error: (error) => this.mostrarFallo(error),
      });
  }

  private mostrarFallo(error: Parameters<typeof mostrarErrorHttp>[0]): void {
    // Recargar antes de otra acción: una respuesta perdida no significa que el envío haya fallado.
    this.error.set(true);
    this.evaluaciones.set([]);
    mostrarErrorHttp(error, this.snackBar);
  }
}
