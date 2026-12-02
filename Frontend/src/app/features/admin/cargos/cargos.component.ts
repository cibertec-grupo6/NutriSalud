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
import { finalize } from 'rxjs';
import { CargoRequest, CargoResponse } from '../../../core/models/cargo.model';
import { CargoService } from '../../../core/services/cargo.service';
import { mostrarErrorHttp } from '../../../core/utils/http-error.util';
import { CargoFormDialogComponent } from './cargo-form-dialog.component';

@Component({
  selector: 'app-cargos',
  standalone: true,
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatSortModule,
    MatTableModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cargos.component.html',
})
export class CargosComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly cargoService = inject(CargoService);

  private readonly sortRef = viewChild(MatSort);
  private readonly paginatorRef = viewChild(MatPaginator);

  readonly columnas: string[] = ['nombre', 'descripcion'];
  readonly pageSizeOptions = [5, 10, 25];
  readonly dataSource = new MatTableDataSource<CargoResponse>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly terminoBusqueda = signal('');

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

    this.dataSource.filterPredicate = (cargo, filtro) =>
      `${cargo.nombre} ${cargo.descripcion}`.toLocaleLowerCase().includes(filtro);

    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.cargoService
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (cargos) => (this.dataSource.data = cargos),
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
    const referencia = this.dialog.open<CargoFormDialogComponent, unknown, CargoRequest>(
      CargoFormDialogComponent,
      {
        width: '100%',
        maxWidth: '520px',
        autoFocus: false,
      },
    );

    referencia.afterClosed().subscribe((request) => {
      if (!request) {
        return;
      }
      this.cargoService
        .crear(request)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.mostrarExito('Cargo creado correctamente.');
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
