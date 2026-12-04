import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateChildFn, Router } from '@angular/router';
import type { AdminRole } from '../models/admin.models';
import { AdminAuthService } from '../services/admin-auth.service';

/**
 * Admins may open every admin page. Teachers and students may only open pages whose route
 * declares their role in `data.roles`; anything else sends them to their home page.
 * (UI convenience only: the API enforces the same rules.)
 */
export const adminRoleGuard: CanActivateChildFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AdminAuthService);
  const role = auth.role();

  if (role === 'admin') {
    return true;
  }

  const allowed = (route.data?.['roles'] as AdminRole[] | undefined) ?? [];
  return allowed.includes(role) ? true : inject(Router).parseUrl(auth.homeRoute());
};
