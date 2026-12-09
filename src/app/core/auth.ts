import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { AuthTokenResponse, MemberCookie, SessionVariable } from '../../datatype';
import { environment } from '../../environments/environment';
import { Common } from './common';

const TOKEN_KEY = 'gfu_token';
const MEMBER_KEY = 'gfu_member'; // { memberId (encrypted), name, email, planId, platform }
const USER_KEY = 'gfu_user';
const LAST_LOGOUT_KEY = 'gfu_last_logout'; // DEBUG: logout ka reason yahan save hota hai

const SESSION_DAYS = 7; // cookie stays this many days (even after JWT expires)

// DEBUG: production me false rakho. Console logs sirf tab chalenge jab true ho.
const DEBUG_AUTH = false;

// DEBUG: true karoge to logout se pehle `debugger` se page ruk jayega (sirf DEBUG_AUTH true ho tab).
const BREAK_ON_LOGOUT = false;

// All user-facing messages (English only)
export const NETWORK_ERROR =
  'Unable to reach the server. Please check your internet connection and try again.';
export const TIMEOUT_ERROR = 'The request took too long. Please try again.';
const BAD_CREDENTIALS = 'Incorrect email or password. Please try again.';
const TOO_MANY = 'Too many attempts. Please wait a moment and try again.';
const SERVER_ERROR = 'Something went wrong on our side. Please try again later.';
const LOGIN_FAILED = 'Unable to sign in. Please try again.';
const COOKIE_BLOCKED =
  'Unable to save your session. Please enable cookies in your browser and try again.';

// User data shown in the topbar
export interface AuthUser {
  name: string;
  email: string;
  plan: string;
  initials: string;
  country: string;
  expiry: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private isBrowser: boolean;
  private token: string | null = null;
  private user: AuthUser | null = null;
  private refreshing: Promise<string> | null = null;
  private loggingOut = false;

  // Login / refresh / revoke: accounts API
  private readonly loginUrl = `${environment.accountsUrl}/authenticate`;
  private readonly refreshUrl = `${environment.accountsUrl}/refresh-token`;
  private readonly revokeUrl = `${environment.accountsUrl}/revoke-token`;

  // Topbar isse user ka naam / plan live sunta hai
  private userSubject = new BehaviorSubject<AuthUser | null>(null);
  user$ = this.userSubject.asObservable();

  constructor(
    private common: Common,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.showLastLogout(); // DEBUG: pichli baar kyun logout hua tha
    this.restore();
  }

  /* =====================================================
     DEBUG HELPERS
     ===================================================== */

  private dbg(tag: string, data?: unknown): void {
    if (!DEBUG_AUTH || !this.isBrowser) return;
    console.log(`%c[AUTH] ${tag}`, 'color:#2563eb;font-weight:bold', data ?? '');
  }

  // JWT ke andar se expiry nikalo (kitne second bache the)
  private jwtInfo(token: string | null): any {
    if (!token) return 'no token';
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      const expMs = payload.exp * 1000;
      return {
        expiresAt: new Date(expMs).toLocaleString(),
        secondsLeft: Math.round((expMs - Date.now()) / 1000),
        expired: expMs < Date.now(),
      };
    } catch {
      return 'JWT decode nahi hua';
    }
  }

  // Logout se theek pehle: console me poori detail (+ optional debugger)
  private breakOnLogout(reason: string, detail?: unknown): void {
    if (!DEBUG_AUTH || !this.isBrowser) return;

    const info = {
      reason,
      detail,
      time: new Date().toLocaleString(),
      online: navigator.onLine,
      tokenCookiePresent: !!this.common.getCookie(TOKEN_KEY),
      memberCookiePresent: !!this.common.getCookie(MEMBER_KEY),
      jwt: this.jwtInfo(this.token ?? this.common.getCookie(TOKEN_KEY)),
      page: location.href,
    };

    console.group(
      `%c[AUTH] LOGOUT HONE WALA HAI: ${reason}`,
      'color:#fff;background:#dc2626;padding:2px 6px',
    );
    console.log(info);
    console.trace('Logout kisne bulaya (call stack)');
    console.groupEnd();

    if (BREAK_ON_LOGOUT) {
      debugger; // <-- DevTools khula ho to yahin ruk jayega. Call Stack panel dekho.
    }
  }

  // Login page par pichle logout ka reason dikhao (redirect ke baad console clear ho jata hai)
  private showLastLogout(): void {
    if (!DEBUG_AUTH || !this.isBrowser) return;
    try {
      const raw = localStorage.getItem(LAST_LOGOUT_KEY);
      if (!raw) return;
      console.warn('[AUTH] PICHLA LOGOUT REASON:', JSON.parse(raw));
      localStorage.removeItem(LAST_LOGOUT_KEY);
    } catch {}
  }

  /* ---------- Public ---------- */

  // Cookie hai to user logged in hai. Nahi hai to memory bhi saaf
  isLoggedIn(): boolean {
    if (!this.isBrowser) return !!this.token;

    const saved: string | null = this.common.getCookie(TOKEN_KEY);
    if (!saved) {
      // DEBUG: memory me token tha par cookie gayab = cookie delete/expire ho gayi
      if (this.token) {
        this.dbg('COOKIE GAYAB hui (memory me token tha)', {
          jwtInMemory: this.jwtInfo(this.token),
          hint: 'Doosre tab ne logout kiya, ya cookie domain/expiry ka issue',
        });
      }
      this.token = null;
      this.user = null;
      return false;
    }

    this.token = saved;
    return true;
  }

  getToken(): string | null {
    return this.isLoggedIn() ? this.token : null;
  }

  getUser(): AuthUser | null {
    return this.user;
  }

  // Cookie se member data: { memberId (encrypted), name, email, planId, platform }
  getMember(): MemberCookie | null {
    const c = this.common.getCookie(MEMBER_KEY);
    if (!c) return null;

    // Purani cookie sirf string thi (encrypted key). Wo bhi chalega
    if (typeof c === 'string') {
      return { memberId: c, name: '', email: '', planId: '', platform: '' };
    }

    return {
      memberId: String(c.memberId ?? ''),
      name: c.name ?? '',
      email: c.email ?? '',
      planId: c.planId ?? '',
      platform: c.platform ?? '',
    };
  }

  // Encrypted member key (list APIs ko ye chahiye)
  getMemberKey(): string {
    return this.getMember()?.memberId ?? '';
  }

  getMemberId(): number {
    const key = this.getMemberKey();
    if (!key) return 0;

    // Cookie me plain number ho to seedha wahi
    if (/^\d+$/.test(key)) return Number(key);

    const plain = this.common.decryptData(key);
    const id = Number(plain);
    return plain && Number.isFinite(id) ? id : 0;
  }

  getPlanId(): string {
    return this.getMember()?.planId ?? '';
  }

  // API ko ENCRYPTED planId chahiye. Cookie me plain number ho to encrypt karke do
  getPlanKey(): string {
    const p = this.getPlanId();
    if (!p) return '';
    return /^\d+$/.test(p) ? (this.common.encryptData1(p) ?? p) : p;
  }

  // "NEW" / "APP" etc. (cookie se). Cookie me na ho to NEW
  getPlatform(): string {
    return this.getMember()?.platform || 'NEW';
  }

  // Login: password encryptData1 (URL-safe, "||" wala) se encrypt hoke jata hai
  async login(email: string, password: string): Promise<void> {
    const encrypted = this.common.encryptData1(password);
    if (!encrypted) throw new Error('Unable to process your password. Please contact support.');

    let res: AuthTokenResponse;
    try {
      res = await this.post(this.loginUrl, {
        email,
        password: encrypted,
        RefURL: '',
        userIP: '',
      });
    } catch (e: any) {
      throw new Error(this.loginErrorMessage(e));
    }

    this.saveToken(res, BAD_CREDENTIALS);
    this.dbg('LOGIN OK', { jwt: this.jwtInfo(this.token) });
  }

  // Naya token lo. Ek tab me kai calls aayein to sirf ek request, aur
  // kai tabs hon to bhi ek time par sirf ek tab refresh karta hai (rotation race se bachne ke liye)
  refresh(): Promise<string> {
    if (!this.refreshing) {
      this.refreshing = this.refreshWithLock().finally(() => (this.refreshing = null));
    }
    return this.refreshing;
  }

  // Interceptor 401 par isse bulata hai
  async refreshSession(): Promise<string> {
    const startToken: string | null = this.common.getCookie(TOKEN_KEY);

    this.dbg('REFRESH START (401 aaya)', { jwtBeforeRefresh: this.jwtInfo(startToken) });

    try {
      const jwt = await this.refresh();
      this.dbg('REFRESH OK', { newJwt: this.jwtInfo(jwt) });
      return jwt;
    } catch (e: any) {
      // Doosre tab ne pehle hi refresh kar diya? Cookie me naya token hai to wahi use karo
      const latest: string | null = this.common.getCookie(TOKEN_KEY);
      if (latest && latest !== startToken) {
        this.dbg('REFRESH fail, par doosre tab ne naya token daal diya - wahi use kiya');
        this.token = latest;
        return latest;
      }

      // Logout sirf tab jab server ne clearly bola ho ki session invalid hai:
      // 400 / 401 / 403, ya 200 ke saath status != 1.
      // Network, timeout, 429, 404, 5xx par logout NAHI (user ko error milega, session bacha rahega).
      const status = e?.status;
      const sessionInvalid =
        status === 400 || status === 401 || status === 403 || e?.invalidSession === true;

      const detail = {
        httpStatus: status,
        message: e?.message,
        invalidSession: e?.invalidSession === true,
        serverResponse: e?.serverRes, // 200 + status!=1 case me server ka poora response
        errorName: e?.name,
      };

      if (sessionInvalid) {
        const why =
          e?.invalidSession === true
            ? 'REFRESH: server ne 200 diya par status!=1 ya jwtToken missing'
            : `REFRESH: server ne HTTP ${status} diya`;
        await this.logout(why, detail);
      } else {
        // Logout nahi hoga, par pata to chale kya hua
        this.dbg('REFRESH FAIL par logout NAHI (network/timeout/5xx/429)', detail);
      }
      throw e;
    }
  }

  // reason: kaun/kyun bula raha hai. Kahin se bina argument bulaoge to "manual" dikhega
  async logout(reason = 'manual / unknown caller', detail?: unknown): Promise<void> {
    if (this.loggingOut) return;
    this.loggingOut = true;

    try {
      // DEBUG: clear() se pehle, taaki cookies/token ki state dikhe
      this.breakOnLogout(reason, detail);

      const jwt = this.token;
      this.clear();

      // DEBUG: clear() ne localStorage saaf kar diya, isliye uske BAAD reason save karo
      if (DEBUG_AUTH && this.isBrowser) {
        try {
          localStorage.setItem(
            LAST_LOGOUT_KEY,
            JSON.stringify({ reason, detail, at: new Date().toLocaleString() }),
          );
        } catch {}
      }

      if (this.isBrowser && jwt) {
        try {
          await this.post(this.revokeUrl, {}, jwt, 3000);
        } catch {
          // revoke fail ho to bhi logout chalu rakho
        }
      }

      if (this.isBrowser) window.location.replace('/login');
    } finally {
      this.loggingOut = false;
    }
  }

  /* ---------- Private ---------- */

  // Refresh ek lock ke andar: doosra tab refresh kar chuka ho to wahi token lo, dobara request nahi
  private async refreshWithLock(): Promise<string> {
    const startToken: string | null = this.common.getCookie(TOKEN_KEY);

    const run = async (): Promise<string> => {
      const latest: string | null = this.common.getCookie(TOKEN_KEY);
      if (latest && latest !== startToken) {
        this.dbg('Lock ke andar: doosre tab ne already refresh kar diya, API nahi chali');
        this.token = latest;
        return latest;
      }

      this.dbg('refresh-token API call ja rahi hai');
      const res = await this.post(this.refreshUrl);
      this.dbg('refresh-token API response', {
        status: res?.status,
        message: res?.message,
        hasJwt: !!res?.tokenResponse?.jwtToken,
      });
      return this.saveToken(res);
    };

    const locks = this.isBrowser ? (navigator as any)?.locks : null;
    if (locks?.request) return locks.request('gfu-refresh-token', run);

    return run();
  }

  // Login ke errors ko friendly English message me badlo
  private loginErrorMessage(e: any): string {
    const status = e?.status;
    const msg: string = e?.message ?? '';

    if (msg === NETWORK_ERROR || msg === TIMEOUT_ERROR) return msg;

    if (status === 400 || status === 401 || status === 403) {
      return msg && !/^HTTP \d+/.test(msg) ? msg : BAD_CREDENTIALS;
    }
    if (status === 429) return TOO_MANY;
    if (status >= 500) return SERVER_ERROR;

    return msg && !/^HTTP \d+/.test(msg) ? msg : LOGIN_FAILED;
  }

  // Saari POST calls yahin se jaati hain
  private async post(url: string, body?: object, jwt?: string, timeoutMs = 15000): Promise<any> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (jwt) headers['Authorization'] = `Bearer ${jwt}`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: body ? JSON.stringify(body) : undefined,
        credentials: 'include', // backend ki refreshToken cookie ke liye
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e: any) {
      const timedOut = e?.name === 'TimeoutError' || e?.name === 'AbortError';
      this.dbg(`POST fail (${timedOut ? 'TIMEOUT' : 'NETWORK'})`, { url, error: e?.name });
      throw new Error(timedOut ? TIMEOUT_ERROR : NETWORK_ERROR);
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      this.dbg(`POST HTTP ${res.status}`, { url, body: data });
      const err: any = new Error(data?.message || `HTTP ${res.status}`);
      err.status = res.status;
      err.serverRes = data;
      throw err;
    }
    return data;
  }

  // LOGIN + REFRESH dono ka response: tokenResponse.jwtToken + sessionVariable
  private saveToken(res: AuthTokenResponse, failMessage = LOGIN_FAILED): string {
    const jwt = res?.tokenResponse?.jwtToken;
    if (res?.status !== 1 || !jwt) {
      // Server ne 200 diya par token nahi diya = session invalid (refreshSession isse logout karega)
      const err: any = new Error(res?.message || failMessage);
      err.invalidSession = true;
      err.serverRes = res; // DEBUG: server ne exactly kya bheja
      throw err;
    }

    this.token = jwt;
    this.common.setCookie(TOKEN_KEY, jwt, SESSION_DAYS);

    // Cookie sach me save hui ya nahi (domain galat / cookies blocked / size zyada).
    // Na hui to chupchap login-loop hota, isliye yahan saaf error do.
    // invalidSession set nahi kiya, taaki refresh ke time is wajah se logout na ho.
    if (this.isBrowser && !this.common.getCookie(TOKEN_KEY)) {
      this.dbg('COOKIE SAVE NAHI HUI', {
        hint: 'environment.domain check karo (sirf hostname), ya browser me cookies blocked hain',
        host: location.hostname,
        domain: (environment as any).domain,
      });
      throw new Error(COOKIE_BLOCKED);
    }

    // sessionVariable na ho to purana member/user overwrite mat karo
    const session = res.sessionVariable;
    this.saveMember(session);

    // Topbar me naam: tokenResponse.firstName (nahi mila to sessionVariable.name)
    const firstName = (res.tokenResponse as any)?.firstName as string | undefined;
    this.saveUser(session, firstName);

    return jwt;
  }

  // sessionVariable se member cookie banao: memberId (encrypted) + name + email
  private saveMember(s?: SessionVariable): void {
    if (!s?.memberId) return;

    const raw = String(s.memberId);
    const memberId = /^\d+$/.test(raw) ? (this.common.encryptData1(raw) ?? raw) : raw;

    // planId/platform na aaye to purani cookie wali value rakho
    const old = this.getMember();

    const member: MemberCookie = {
      memberId,
      name: s.name ?? '',
      email: s.email ?? '',
      planId: s.planId != null ? String(s.planId) : (old?.planId ?? ''),
      platform: s.platform ?? old?.platform ?? '',
    };
    this.common.setCookie(MEMBER_KEY, member, SESSION_DAYS);
  }

  // Topbar ka user banao aur topbar ko batao
  private saveUser(s?: SessionVariable, firstName?: string): void {
    const name = (firstName ?? '').trim() || s?.name || '';
    if (!name) return;

    const old = this.user;

    this.user = {
      name,
      email: s?.email ?? old?.email ?? '',
      plan: s?.plan ?? old?.plan ?? '',
      country: s?.country ?? old?.country ?? '',
      expiry: s?.expiry ?? old?.expiry ?? '',
      initials: this.initialsOf(name),
    };

    if (this.isBrowser) {
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(this.user));
      } catch {}
    }

    this.userSubject.next(this.user);
  }

  // "Sagar Thapa" -> "ST"
  private initialsOf(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
  }

  // Logout: memory + cookies + localStorage + sessionStorage sab saaf
  private clear(): void {
    this.token = null;
    this.user = null;
    this.userSubject.next(null);

    if (this.isBrowser) {
      this.common.deleteAllCookie();
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch {}
    }
  }

  // Page reload par cookie se token aur localStorage se user wapas lo
  private restore(): void {
    if (!this.isBrowser) return;

    const saved: string | null = this.common.getCookie(TOKEN_KEY);
    if (!saved) return;

    this.token = saved;
    this.dbg('PAGE LOAD: session restore hua', { jwt: this.jwtInfo(saved) });

    try {
      const u = localStorage.getItem(USER_KEY);
      if (u) {
        this.user = JSON.parse(u);
        this.userSubject.next(this.user);
      }
    } catch {}
  }
}