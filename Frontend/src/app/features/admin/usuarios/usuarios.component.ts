import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { finalize } from 'rxjs';
import { CargoService } from '../../../core/services/cargo.service';
import { UsuarioResponse, UsuarioRequest } from '../../../core/models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import {
  FichaPersonalDialogComponent,
  FichaPersonalDialogData,
  FichaPersonalDialogResult,
} from '../dialogs/ficha-personal-dialog.component';
import {
  ResetPasswordDialogComponent,
  ResetPasswordDialogData,
} from './reset-password-dialog.component';
import { UsuarioFormDialogComponent, UsuarioFormDialogData } from './usuario-form-dialog.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuarios.component.html',
})
export class UsuariosComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly usuarioService = inject(UsuarioService);
  private readonly cargoService = inject(CargoService);

  private readonly sortRef = viewChild(MatSort);
  private readonly paginatorRef = viewChild(MatPaginator);

  readonly columnas: string[] = ['personal', 'rol', 'estado', 'acciones'];
  readonly pageSizeOptions = [5, 10, 25];
  readonly dataSource = new MatTableDataSource<UsuarioResponse>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly terminoBusqueda = signal('');
  readonly procesandoId = signal<number | null>(null);

  constructor() {
    effect(() => {
      const sort = this.sortRef();
      if (sort) {
        this.dataSource.sort = sort;
      }
      const paginator = this.paginatorRef();
      if (paginator) {
        this.dataSource.paginator = paginator;
      }
    });

    this.dataSource.filterPredicate = (usuario, filtro) => {
      const campos: readonly (string | null)[] = [
        usuario.nombres,
        usuario.apellidos,
        usuario.correo,
        usuario.rol,
        usuario.nombreCargo,
      ];
      return campos
        .map((valor) => (valor ?? '').toLocaleLowerCase())
        .join(' ')
        .includes(filtro);
    };

    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.usuarioService
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (usuarios) => (this.dataSource.data = usuarios),
        error: (error: HttpErrorResponse) => {
          this.error.set(true);
          mostrarErrorHttp(error, this.snackBar);
        },
      });
  }

  onBusqueda(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.terminoBusqueda.set(valor);
    this.dataSource.filter = valor.trim().toLocaleLowerCase();
    this.dataSource.paginator?.firstPage();
  }

  abrirNuevo(): void {
    this.cargoService
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (cargos) => {
          const referencia = this.dialog.open<
            UsuarioFormDialogComponent,
            UsuarioFormDialogData,
            UsuarioRequest
          >(UsuarioFormDialogComponent, {
            data: { cargos },
            width: '100%',
            maxWidth: '640px',
            autoFocus: false,
          });

          referencia.afterClosed().subscribe((request) => {
            if (!request) {
              return;
            }
            this.usuarioService
              .crear(request)
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({
                next: () => {
                  this.mostrarExito('Personal registrado correctamente.');
                  this.cargar();
                },
                error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
              });
          });
        },
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  abrirFicha(usuario: UsuarioResponse): void {
    const referencia = this.dialog.open<
      FichaPersonalDialogComponent,
      FichaPersonalDialogData,
      FichaPersonalDialogResult
    >(FichaPersonalDialogComponent, {
      data: { usuario },
      width: '100%',
      maxWidth: '540px',
      autoFocus: false,
    });

    referencia
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((resultado) => {
        if (resultado?.resetPassword) {
          this.abrirResetPassword(usuario);
        }
      });
  }

  abrirResetPassword(usuario: UsuarioResponse): void {
    const referencia = this.dialog.open<
      ResetPasswordDialogComponent,
      ResetPasswordDialogData,
      { nuevaPassword: string }
    >(ResetPasswordDialogComponent, {
      data: { usuario },
      width: '100%',
      maxWidth: '520px',
      autoFocus: false,
    });

    referencia.afterClosed().subscribe((request) => {
      if (!request) {
        return;
      }
      this.usuarioService
        .resetPassword(usuario.id, request)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (mensaje) => this.mostrarExito(mensaje || 'Contraseña actualizada.'),
          error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
        });
    });
  }

  cambiarEstado(usuario: UsuarioResponse, toggle: MatSlideToggleChange): void {
    if (usuario.activo) {
      const confirmacion = this.dialog.open(ConfirmDialogComponent, {
        data: {
          titulo: 'Desactivar usuario',
          mensaje: `¿Deseas desactivar a ${usuario.nombres} ${usuario.apellidos}?`,
          confirmarTexto: 'Desactivar',
          peligroso: true,
        },
        width: '100%',
        maxWidth: '440px',
      });

      confirmacion.afterClosed().subscribe((confirmado: boolean | undefined) => {
        if (confirmado) {
          this.ejecutarCambioEstado(usuario, toggle, false);
          return;
        }
        toggle.source.checked = true;
      });
      return;
    }

    this.ejecutarCambioEstado(usuario, toggle, true);
  }

  private ejecutarCambioEstado(
    usuario: UsuarioResponse,
    toggle: MatSlideToggleChange,
    activo: boolean,
  ): void {
    this.procesandoId.set(usuario.id);

    this.usuarioService
      .cambiarEstado(usuario.id, activo)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: (actualizado) => {
          this.dataSource.data = this.dataSource.data.map((item) =>
            item.id === actualizado.id ? actualizado : item,
          );
          this.mostrarExito(
            `Usuario ${actualizado.activo ? 'activado' : 'desactivado'} correctamente.`,
          );
        },
        error: (error: HttpErrorResponse) => {
          toggle.source.checked = usuario.activo;
          mostrarErrorHttp(error, this.snackBar);
        },
      });
  }

  private mostrarExito(mensaje: string): void {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: 3500,
      horizontalPosition: 'center',
      verticalPosition: 'top',
      panelClass: ['ns-success-snackbar'],
    });
  }
}
