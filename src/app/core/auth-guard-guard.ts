import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';
import { Membership } from './membership';
import { NotiPopupService } from './notipopup';
import { MENU_ROUTES } from './mock-data';

// Cookie hai to andar jane do, nahi to login page par bhejo
const check: CanActivateFn = (_route, state) => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

  if (inject(Auth).isLoggedIn()) return true;

  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const authGuard: CanActivateFn = check;
export const authChildGuard: CanActivateChildFn = check;

// Membership expired ho to sirf ye pages khulenge, baaki sab se Dashboard par wapas
const OPEN_WHEN_EXPIRED = [MENU_ROUTES['dash'], MENU_ROUTES['pay'], MENU_ROUTES['inv'], '/invoice'];

export const activeMemberGuard: CanActivateChildFn = async (_route, state) => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

  // inject() await ke baad nahi chalta, isliye sab pehle le lo
  const router = inject(Router);
  const noti = inject(NotiPopupService);
  const membership = inject(Membership);

  if (!inject(Auth).isLoggedIn()) return true; // login ka kaam authGuard karega

  const path = state.url.split(/[?#]/)[0];
  if (OPEN_WHEN_EXPIRED.some((p) => path === p || path.startsWith(p + '/'))) return true;

  if (!(await membership.checkLocked())) return true;

  noti.warning(
    'Your membership has expired. Please renew to continue.',
    'Membership Expired',
  );
  return router.createUrlTree([MENU_ROUTES['dash']]);
};