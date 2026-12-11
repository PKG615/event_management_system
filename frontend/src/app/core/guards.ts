/**
 * FILE: Route guards that protect private pages.
 */
import { PLATFORM_ID, inject } from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { CanActivateFn, Router } from "@angular/router";
import { AuthStore } from "./auth.store";

/**
 * WHAT:  Allows the route only when an organization session is valid, otherwise redirects to /login.
 * WHY:   Dashboard, events and organization pages need a signed-in organization. Skipped during server rendering.
 * WHERE: app.routes.ts canActivate.
 */
export const orgAuthGuard: CanActivateFn = async () => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) {
    return true;
  }
  const auth = inject(AuthStore);
  const router = inject(Router);
  const org = await auth.ensureOrgSessionChecked();
  if (org) {
    return true;
  }
  return router.createUrlTree(["/login"]);
};

/**
 * WHAT:  Allows the route only for a valid admin session, otherwise redirects to /admin/login.
 * WHY:   Admin dashboard is separate from organizations.
 * WHERE: app.routes.ts canActivate.
 */
export const adminAuthGuard: CanActivateFn = async () => {
  const platformId = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platformId)) {
    return true;
  }
  const auth = inject(AuthStore);
  const router = inject(Router);
  const admin = await auth.ensureAdminSessionChecked();
  if (admin) {
    return true;
  }
  return router.createUrlTree(["/admin/login"]);
};
