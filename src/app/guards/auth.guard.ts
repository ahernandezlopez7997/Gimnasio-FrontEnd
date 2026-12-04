import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user-role';

export const authGuard: CanActivateChildFn = (route) => {
  if (route.data['public'] === true) return true;

  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isAuthenticated() ? true : router.createUrlTree(['/login']);
};

export const roleGuard: CanActivateChildFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const allowedRoles = route.data['roles'] as UserRole[] | undefined;
  const user = auth.currentUser();

  if (route.data['public'] === true) return true;
  if (!user) return router.createUrlTree(['/login']);
  if (!allowedRoles || allowedRoles.includes(user.role)) return true;
  return router.createUrlTree(['/app', 'inicio']);
};
