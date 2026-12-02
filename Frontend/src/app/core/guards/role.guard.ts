import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RolUsuario } from '../models/auth.model';
import { AuthService } from '../services/auth.service';

/** Protege rutas según `data: { roles: RolUsuario[] }`. */
export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  const roles = route.data['roles'] as RolUsuario[] | undefined;
  if (!roles?.length) {
    return true;
  }

  const rol = authService.getRol();
  if (rol && roles.includes(rol)) {
    return true;
  }

  return router.createUrlTree(['/acceso-denegado']);
};
