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
import { finalize } from 'rxjs';
import { EmpresaResponse } from '../../../core/models/empresa.model';
import { AuthService } from '../../../core/services/auth.service';
import { EmpresaService } from '../../../core/services/empresa.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import {
  EmpresaFormDialogComponent,
  EmpresaFormDialogData,
  EmpresaFormDialogResult,
} from './empresa-form-dialog.component';

@Component({
  selector: 'app-empresas',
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
  templateUrl: './empresas.component.html',
})
export class EmpresasComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly authService = inject(AuthService);
  private readonly empresaService = inject(EmpresaService);

  private readonly sortRef = viewChild(MatSort);
  private readonly paginatorRef = viewChild(MatPaginator);

  readonly columnas: string[] = [
    'razonSocial',
    'ruc',
    'sector',
    'contacto',
    'telefono',
    'registro',
    'acciones',
  ];
  readonly pageSizeOptions = [5, 10, 25];
  readonly dataSource = new MatTableDataSource<EmpresaResponse>([]);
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

    this.dataSource.filterPredicate = (empresa, filtro) =>
      [empresa.razonSocial, empresa.ruc, empresa.sector, empresa.correoContacto]
        .map((valor) => valor.toLocaleLowerCase())
        .join(' ')
        .includes(filtro);

    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.empresaService
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (empresas) => (this.dataSource.data = empresas),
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
    this.abrirDialog({});
  }

  abrirEditar(empresa: EmpresaResponse): void {
    this.procesandoId.set(empresa.id);
    this.empresaService
      .obtenerPorId(empresa.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.procesandoId.set(null)),
      )
      .subscribe({
        next: (detalle) => this.abrirDialog({ empresa: detalle }),
        error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
      });
  }

  eliminar(empresa: EmpresaResponse): void {
    if (!this.puedeEliminar()) {
      return;
    }

    const confirmacion = this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Eliminar empresa',
        mensaje: `¿Deseas eliminar "${empresa.razonSocial}"? Esta acción no se puede deshacer.`,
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

      this.procesandoId.set(empresa.id);
      this.empresaService
        .eliminar(empresa.id)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.procesandoId.set(null)),
        )
        .subscribe({
          next: () => {
            this.mostrarExito('Empresa eliminada correctamente.');
            this.cargar();
          },
          error: (error: HttpErrorResponse) => mostrarErrorHttp(error, this.snackBar),
        });
    });
  }

  private abrirDialog(data: EmpresaFormDialogData): void {
    const referencia = this.dialog.open<
      EmpresaFormDialogComponent,
      EmpresaFormDialogData,
      EmpresaFormDialogResult
    >(EmpresaFormDialogComponent, {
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
          ? this.empresaService.crear(resultado.request)
          : this.empresaService.actualizar(resultado.id, resultado.request);

      const mensaje = resultado.id === null ? 'Empresa creada correctamente.' : 'Empresa actualizada correctamente.';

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
