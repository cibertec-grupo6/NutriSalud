import { DatePipe } from '@angular/common';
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
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { finalize, forkJoin } from 'rxjs';
import { TrabajadorResponse } from '../../../core/models/trabajador.model';
import { AuthService } from '../../../core/services/auth.service';
import { EmpresaService } from '../../../core/services/empresa.service';
import { TrabajadorService } from '../../../core/services/trabajador.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import {
  TrabajadorFormDialogComponent,
  TrabajadorFormDialogData,
  TrabajadorFormDialogResult,
} from './trabajador-form-dialog.component';

@Component({
  selector: 'app-trabajadores',
  standalone: true,
  imports: [
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trabajadores.component.html',
})
export class TrabajadoresComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly authService = inject(AuthService);
  private readonly trabajadorService = inject(TrabajadorService);
  private readonly empresaService = inject(EmpresaService);

  private readonly sortRef = viewChild(MatSort);
  private readonly paginatorRef = viewChild(MatPaginator);

  readonly columnas: string[] = [
    'trabajador',
    'documento',
    'correo',
    'cargo',
    'area',
    'empresa',
    'registro',
    'acciones',
  ];
  readonly pageSizeOptions = [5, 10, 25];
  readonly dataSource = new MatTableDataSource<TrabajadorResponse>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly terminoBusqueda = signal('');
  readonly procesandoId = signal<number | null>(null);
  readonly puedeEliminar = signal(this.authService.getRol() === 'ADMIN');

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

    this.dataSource.filterPredicate = (trabajador, filtro) =>
      [
        trabajador.nombres,
        trabajador.apellidos,
        trabajador.tipoDocumento,
        trabajador.documentoIdentidad,
        trabajador.correo,
        trabajador.cargo,
        trabajador.area,
        trabajador.razonSocialEmpresa,
      ]
        .map((valor) => valor.toLocaleLowerCase())
        .join(' ')
        .includes(filtro);

    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.trabajadorService
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (trabajadores) => (this.dataSource.data = trabajadores),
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
    this.procesandoId.set(-1);
    this.empresaService
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: (empresas) => this.abrirDialog({ empresas }, empresas.length > 0),
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  abrirEditar(trabajador: TrabajadorResponse): void {
    this.procesandoId.set(trabajador.id);
    forkJoin({
      detalle: this.trabajadorService.obtenerPorId(trabajador.id),
      empresas: this.empresaService.listar(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: ({ detalle, empresas }) =>
          this.abrirDialog({ empresas, trabajador: detalle }, empresas.length > 0),
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  eliminar(trabajador: TrabajadorResponse): void {
    if (!this.puedeEliminar()) {
      return;
    }

    const confirmacion = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Eliminar trabajador',
        mensaje: `¿Deseas eliminar a ${trabajador.nombres} ${trabajador.apellidos}? Esta acción no se puede deshacer.`,
        confirmarTexto: 'Eliminar',
        peligroso: true,
      },
      width: '100%',
      maxWidth: '440px',
    });

    confirmacion.afterClosed().subscribe((confirmado: boolean | undefined) => {
      if (!confirmado) {
        return;
      }

      this.procesandoId.set(trabajador.id);
      this.trabajadorService
        .eliminar(trabajador.id)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.procesandoId.set(null)),
        )
        .subscribe({
          next: () => {
            this.mostrarExito('Trabajador eliminado correctamente.');
            this.cargar();
          },
          error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
        });
    });
  }

  private abrirDialog(data: TrabajadorFormDialogData, hayEmpresas: boolean): void {
    if (!hayEmpresas) {
      this.snackBar.open(
        'Registra al menos una empresa antes de crear un trabajador.',
        'Cerrar',
        { duration: 5000, panelClass: ['ns-error-snackbar'] },
      );
      return;
    }

    const referencia = this.dialog.open<
      TrabajadorFormDialogComponent,
      TrabajadorFormDialogData,
      TrabajadorFormDialogResult
    >(TrabajadorFormDialogComponent, {
      data,
      width: '100%',
      maxWidth: '640px',
      autoFocus: false,
    });

    referencia.afterClosed().subscribe((resultado) => {
      if (!resultado) {
        return;
      }

      const peticion$ =
        resultado.id === null
          ? this.trabajadorService.crear(resultado.request)
          : this.trabajadorService.actualizar(resultado.id, resultado.request);

      const mensaje =
        resultado.id === null
          ? 'Trabajador creado correctamente.'
          : 'Trabajador actualizado correctamente.';

      peticion$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.mostrarExito(mensaje);
          this.cargar();
        },
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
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
