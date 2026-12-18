import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { UsuarioService } from '../../../core/services/usuario.service';

interface NavItem {
  readonly path: string;
  readonly label: string;
  readonly breadcrumb: string;
  readonly icon: string;
  readonly exact?: boolean;
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen bg-[#F4F7FA] text-slate-800">
      @if (sidebarOpen()) {
        <div
          class="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          aria-hidden="true"
          (click)="cerrarSidebar()"
        ></div>
      }

      <aside
        class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#00365A] text-white transition-transform duration-200 lg:static lg:translate-x-0"
        [class]="sidebarOpen() ? 'translate-x-0' : '-translate-x-full'"
      >
        <div class="relative shrink-0 px-6 pt-7 pb-5">
          <div class="flex items-start gap-3.5">
            <!-- Barra vertical roja de acento -->
            <span class="w-1 h-10 rounded-full bg-[#D90429] shrink-0 mt-0.5"></span>

            <!-- Textos del logo -->
            <div class="flex flex-col">
              <span class="text-xl font-bold tracking-tight text-white leading-tight">
                NutriSalud
              </span>
              <span class="text-[11px] font-normal tracking-wider text-slate-300/90 uppercase mt-1">
                SALUD OCUPACIONAL
              </span>
            </div>
          </div>

          <!-- Línea divisoria sutil con margen lateral -->
          <div class="mt-6 h-px w-full bg-white/20"></div>

          <button
            type="button"
            class="absolute right-3 top-6 rounded-md p-1 text-white/70 hover:bg-white/10 lg:hidden"
            aria-label="Cerrar menú"
            (click)="cerrarSidebar()"
          >
            <mat-icon class="!h-5 !w-5 !text-[20px]">close</mat-icon>
          </button>
        </div>

        <nav class="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Navegación principal">
          @for (item of navItems; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="rounded-lg bg-white/15 font-medium text-white"
              [routerLinkActiveOptions]="item.exact ? exactOptions : subsetOptions"
              class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
              (click)="cerrarSidebar()"
            >
              <mat-icon class="!h-5 !w-5 !text-[20px]">{{ item.icon }}</mat-icon>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="shrink-0 border-t border-white/10 p-4">
          <div class="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5">
            <span class="h-2 w-2 shrink-0 rounded-full bg-emerald-400"></span>
            <div class="min-w-0">
              <p class="text-[11px] leading-4 text-white/60">Entorno actual</p>
              <p class="text-sm font-medium leading-5 text-white">Administrador</p>
            </div>
          </div>
        </div>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header
          class="flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6"
        >
          <div class="flex min-w-0 items-center gap-3">
            <button
              type="button"
              class="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menú"
              (click)="abrirSidebar()"
            >
              <mat-icon>menu</mat-icon>
            </button>
            <nav class="flex min-w-0 items-center gap-2 text-sm" aria-label="Ruta de navegación">
              <span class="hidden text-slate-400 sm:inline">Inicio</span>
              <mat-icon class="!hidden !h-4 !w-4 !text-[16px] text-slate-300 sm:!inline">
                chevron_right
              </mat-icon>
              <span class="truncate font-medium text-[#00365A]">{{ breadcrumb() }}</span>
            </nav>
          </div>

          <div class="flex shrink-0 items-center gap-3">
            @if (nombreCompleto()) {
              <div class="hidden items-center gap-2 md:flex">
                <span
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#00365A]/10 text-xs font-semibold text-[#00365A]"
                >
                  {{ iniciales() }}
                </span>
                <span class="max-w-[180px] truncate text-sm font-medium text-slate-600">
                  {{ nombreCompleto() }}
                </span>
              </div>
            }
            <button mat-stroked-button type="button" class="ns-logout-button" (click)="logout()">
              <mat-icon class="!text-[18px]">logout</mat-icon>
              Cerrar sesión
            </button>
          </div>
        </header>

        <main class="flex-1 p-4 sm:p-6 lg:p-8">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
})
export class AdminLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);

  readonly sidebarOpen = signal(false);
  readonly breadcrumb = signal('Panel de administración');

  readonly nombreCompleto = computed(() => {
    const perfil = this.usuarioService.perfil();
    if (!perfil) {
      return '';
    }
    return `${perfil.nombres} ${perfil.apellidos}`.trim();
  });

  readonly iniciales = computed(() => {
    const perfil = this.usuarioService.perfil();
    if (!perfil) {
      return '';
    }
    return `${perfil.nombres.charAt(0)}${perfil.apellidos.charAt(0)}`.toUpperCase();
  });

  readonly navItems: readonly NavItem[] = [
    {
      path: '/admin',
      label: 'Panel',
      breadcrumb: 'Panel de administración',
      icon: 'dashboard',
      exact: true,
    },
    {
      path: '/admin/usuarios',
      label: 'Personal NutriSalud',
      breadcrumb: 'Personal NutriSalud',
      icon: 'people',
    },
    { path: '/admin/cargos', label: 'Cargos', breadcrumb: 'Cargos', icon: 'work' },
    { path: '/admin/empresas', label: 'Empresas', breadcrumb: 'Empresas', icon: 'business' },
    {
      path: '/admin/trabajadores',
      label: 'Trabajadores',
      breadcrumb: 'Trabajadores',
      icon: 'badge',
    },
    {
      path: '/admin/auditoria',
      label: 'Auditoría',
      breadcrumb: 'Actividad de acceso y administración',
      icon: 'policy',
    },
    { path: '/admin/notificaciones', label: 'Notificaciones', breadcrumb: 'Supervisión de notificaciones', icon: 'history' },
    { path: '/admin/perfil', label: 'Mi perfil', breadcrumb: 'Mi perfil', icon: 'account_circle' },
  ];

  readonly exactOptions = {
    paths: 'exact' as const,
    matrixParams: 'subset' as const,
    queryParams: 'subset' as const,
    fragment: 'ignored' as const,
  };

  readonly subsetOptions = {
    paths: 'subset' as const,
    matrixParams: 'subset' as const,
    queryParams: 'subset' as const,
    fragment: 'ignored' as const,
  };

  constructor() {
    this.usuarioService
      .obtenerMiPerfil()
      .pipe(takeUntilDestroyed())
      .subscribe({ error: () => undefined });

    this.actualizarBreadcrumb(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => this.actualizarBreadcrumb(event.urlAfterRedirects));
  }

  abrirSidebar(): void {
    this.sidebarOpen.set(true);
  }

  cerrarSidebar(): void {
    this.sidebarOpen.set(false);
  }

  logout(): void {
    this.usuarioService.limpiarPerfil();
    this.authService.logout();
    void this.router.navigateByUrl('/login');
  }

  private actualizarBreadcrumb(url: string): void {
    const ruta = url.split('?')[0];
    const activo = this.navItems.find((item) =>
      item.exact ? ruta === item.path : ruta.startsWith(item.path),
    );
    this.breadcrumb.set(activo?.breadcrumb ?? 'Panel de administración');
  }
}
