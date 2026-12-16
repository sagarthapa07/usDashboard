import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, catchError, firstValueFrom, map, of, switchMap, timeout } from 'rxjs';
import { Api } from './api';
import { Auth } from './auth';
import { Common } from './common';

const LOCK_KEY = 'gfu_locked';
const LOCK_DAYS = 7;
const LOCK_EVENT = 'gfu-lock-change'; // leftbar ye event sunta hai
const CHECK_TIMEOUT_MS = 8000;

// Membership expired hai ya nahi: Dashboard aur route guard dono yahin se puchte hain.
// Ye sirf UI ka lock hai, asli rok server par honi chahiye.
@Injectable({ providedIn: 'root' })
export class Membership {
  private api = inject(Api);
  private auth = inject(Auth);
  private common = inject(Common);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private known = false; // is page load me server se status mil chuka hai
  private checking: Promise<boolean> | null = null;

  isLocked(): boolean {
    return this.common.getCookie(LOCK_KEY) === true;
  }

  setLock(expired: boolean): void {
    if (!this.isBrowser) return;
    this.known = true;
    if (expired) this.common.setCookie(LOCK_KEY, true, LOCK_DAYS);
    else this.common.deleteCookie(LOCK_KEY);
    window.dispatchEvent(new Event(LOCK_EVENT));
  }

  // Status pata na ho to pehle API se puchho (login ke baad seedha /grant/.. khulne par bhi)
  async checkLocked(): Promise<boolean> {
    if (!this.isBrowser) return false;
    if (this.known || this.isLocked()) return this.isLocked();

    this.checking ??= this.fetchExpired().finally(() => (this.checking = null));
    return this.checking;
  }

  private async fetchExpired(): Promise<boolean> {
    const expired = await firstValueFrom(
      this.loadExpired().pipe(
        timeout(CHECK_TIMEOUT_MS),
        catchError(() => of(null)),
      ),
    );
    // Beech me Dashboard ne status set kar diya ho to wahi sahi hai.
    // API fail ho (null) to user ko block nahi karte, agli navigation par dobara puchhenge.
    if (expired !== null && !this.known) this.setLock(expired);
    return this.isLocked();
  }

  // Dashboard jaisa hi order: pehle email wali API, na mile to id wali
  private loadExpired(): Observable<boolean | null> {
    const id = this.auth.getMemberId();
    const email = this.auth.getMember()?.email || this.auth.getUser()?.email || '';

    const byId$: Observable<boolean | null> = id
      ? this.api.getMemberById(id).pipe(
          map((res: any) =>
            res?.successCode === 1 ? isExpired([res.memberSessionData?.expiry]) : null,
          ),
        )
      : of(null);
    if (!email) return byId$;

    return this.api.getMemberByEmail(email).pipe(
      map((res: any) => {
        const m = res?.successCode === 1 ? res.registeredMember : null;
        return m ? { expired: isExpired([m.expiryDate, m.extendedExpiryDate]) } : null;
      }),
      catchError(() => of(null)),
      switchMap((r) => (r ? of(r.expired) : byId$)),
    );
  }
}

// Sabse baad wali date aaj se pehle ki ho to expired. Koi valid date na ho to null.
export function isExpired(dates: unknown[]): boolean | null {
  const times = dates
    .map((v) => new Date(String(v ?? '').trim()))
    .filter((d) => !isNaN(d.getTime()))
    .map((d) => d.setHours(0, 0, 0, 0));
  if (!times.length) return null;
  return Math.max(...times) < new Date().setHours(0, 0, 0, 0);
}
