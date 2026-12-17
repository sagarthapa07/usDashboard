import { Inject, Injectable, PLATFORM_ID, isDevMode } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { MemberCookie, SessionVariable } from '../../datatype';
import { environment } from '../../environments/environment';
import { Common } from './common';

const TOKEN_KEY = 'gfu_token';
const MEMBER_KEY = 'gfu_member'; // { memberId (encrypted), name, email, planId, platform }
const USER_KEY = 'gfu_user';
// Recently Viewed / Continue ki keys (activity.service.ts). Member ID ke saath banti hain,
// isliye logout par hatani nahi: wahi member dobara login kare to apni history mile.
export const ACTIVITY_PREFIX = 'gfu_activity_';
const LAST_LOGOUT_KEY = 'gfu_last_logout'; // DEBUG: logout ka reason yahan save hota hai

const SESSION_DAYS = 7; // cookie stays this many days (even after JWT expires)
const REFRESH_SKEW_SEC = 30; // JWT expire hone se itne second pehle refresh

// DEBUG: production me false rakho. Console logs sirf tab chalenge jab true ho.
// const DEBUG_AUTH = true;
const DEBUG_AUTH = false;

// Logout ki wajah console me error ban kar dikhti hai. ng serve (localhost) par ON, live par OFF.
const LOG_LOGOUT = isDevMode();

// DEBUG: true hai to logout se pehle `debugger` se page ruk jayega (DevTools khula hona chahiye).
// const BREAK_ON_LOGOUT = true;
const BREAK_ON_LOGOUT = false;

// Sirf localhost (ng serve): login ke saath server "rToken" cookie deta hai, refresh usi se hota hai. Browser
// localhost par doosre domain ki cookie save nahi karta, isliye wahi API proxy.conf.json ke raaste bulate hain.
// Proxy na mile to apne aap seedhi API (environment.web) chalti hai, login kabhi nahi rukta.
const LOCAL_PROXY = isDevMode() ? '/webapi/api' : '';
// Login me clientIP khali nahi hona chahiye. grantsforus.app bhi yahi bhejta hai, wahan refresh isi ke saath chalta hai.
const CLIENT_IP = 'hi';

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

// AuthenticateMember API ka response
interface MemberLoginResponse {
  status: number;
  message: string;
  successCode: number;
  memberSessionData: SessionVariable | null;
  jwtToken: string | null;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private isBrowser: boolean;
  private token: string | null = null;
  private user: AuthUser | null = null;
  private refreshing: Promise<string> | null = null;
  private loggingOut = false;

  // Login + Refresh: web API (dono ek hi server, warna refresh 400 deta hai) | Revoke (logout): accounts API
  private readonly loginUrl = `${environment.web}/Member/AuthenticateMember`;
  private readonly refreshUrl = `${environment.web}/Member/RefreshToken`; // GET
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

  // Interceptor refresh ke baad bhi 401 mile to yahan report karta hai
  report401(url: string, detail?: unknown): void {
    this.dbg('401 refresh ke BAAD bhi aaya (logout nahi kiya)', {
      url,
      detail,
      jwt: this.jwtInfo(this.common.getCookie(TOKEN_KEY)),
    });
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

  // JWT ke andar se exp (milliseconds) nikalo
  private jwtExpMs(token: string | null): number | null {
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
      return null;
    }
  }

  // Token expire ho chuka hai ya hone wala hai?
  private isExpiring(token: string | null, skewSec = REFRESH_SKEW_SEC): boolean {
    const expMs = this.jwtExpMs(token);
    if (!expMs) return false;
    return expMs - Date.now() <= skewSec * 1000;
  }

  // Logout se theek pehle: console me poori detail + debugger
  private breakOnLogout(reason: string, detail?: unknown): void {
    if (!LOG_LOGOUT || !this.isBrowser) return;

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
    console.error('[AUTH] LOGOUT KI WAJAH:', reason, info);
    console.groupEnd();

    if (BREAK_ON_LOGOUT) {
      debugger; // <-- DevTools khula ho to yahin ruk jayega. Call Stack panel dekho.
    }
  }

  // Reason ko localStorage me rakho, taaki redirect ke baad login page par dikh sake
  private rememberLogout(reason: string, detail?: unknown): void {
    if (!LOG_LOGOUT || !this.isBrowser) return;
    try {
      localStorage.setItem(
        LAST_LOGOUT_KEY,
        JSON.stringify({ reason, detail, at: new Date().toLocaleString() }),
      );
    } catch {}
  }

  // Login page par pichle logout ka reason dikhao (redirect ke baad console clear ho jata hai)
  private showLastLogout(): void {
    if (!LOG_LOGOUT || !this.isBrowser) return;
    try {
      const raw = localStorage.getItem(LAST_LOGOUT_KEY);
      if (!raw) return;
      console.error('[AUTH] PICHLE LOGOUT KI WAJAH:', JSON.parse(raw));
      localStorage.removeItem(LAST_LOGOUT_KEY);
    } catch {}
  }

  /* ---------- Public ---------- */

  // Cookie hai to user logged in hai. Nahi hai to memory bhi saaf
  isLoggedIn(): boolean {
    if (!this.isBrowser) return !!this.token;

    const saved: string | null = this.common.getCookie(TOKEN_KEY);
    if (!saved) {
      // Memory me token tha par cookie gayab = cookie delete/expire ho gayi.
      // Ye bhi ek tarah ka logout hai, isliye debugger yahan bhi hit hoga.
      if (this.token && !this.loggingOut) {
        const reason = 'COOKIE GAYAB (memory me token tha)';
        const detail = {
          jwtInMemory: this.jwtInfo(this.token),
          hint: 'Doosre tab ne logout kiya, ya cookie domain/expiry ka issue',
        };
        this.breakOnLogout(reason, detail);
        this.rememberLogout(reason, detail);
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

  // Interceptor request se pehle isse bulata hai
  async getFreshToken(): Promise<string | null> {
    const token = this.getToken();
    if (!token) return null;
    if (!this.isExpiring(token)) return token;

    this.dbg('Token expire hone wala hai, request se pehle refresh', this.jwtInfo(token));
    try {
      return await this.refreshSession(token);
    } catch {
      return this.getToken();
    }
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

  // Login: password encryptData (normal base64) se encrypt hoke jata hai
  async login(email: string, password: string): Promise<void> {
    const encrypted = this.common.encryptData(password);
    if (!encrypted) throw new Error('Unable to process your password. Please contact support.');

    let res: MemberLoginResponse;
    try {
      res = await this.webCall('POST', this.loginUrl, {
        emailId: email,
        password: encrypted,
        clientIP: CLIENT_IP,
      });
    } catch (e: any) {
      throw new Error(this.loginErrorMessage(e));
    }

    this.saveLogin(res);
    this.dbg('LOGIN OK', { jwt: this.jwtInfo(this.token) });
  }

  // Naya token lo (ek time par ek hi request)
  refresh(startToken?: string | null): Promise<string> {
    if (!this.refreshing) {
      this.refreshing = this.refreshWithLock(
        startToken ?? this.common.getCookie(TOKEN_KEY),
      ).finally(() => (this.refreshing = null));
    }
    return this.refreshing;
  }

  // Interceptor 401 par (ya expire hone se pehle) isse bulata hai
  async refreshSession(usedToken?: string | null): Promise<string> {
    const startToken: string | null = usedToken ?? this.common.getCookie(TOKEN_KEY);

    const current: string | null = this.common.getCookie(TOKEN_KEY);
    if (current && startToken && current !== startToken) {
      this.dbg('Refresh ki zarurat nahi, cookie me naya token already hai');
      this.token = current;
      return current;
    }

    this.dbg('REFRESH START', { jwtBeforeRefresh: this.jwtInfo(startToken) });

    try {
      const jwt = await this.refresh(startToken);
      this.dbg('REFRESH OK', { newJwt: this.jwtInfo(jwt) });
      return jwt;
    } catch (e: any) {
      const latest: string | null = this.common.getCookie(TOKEN_KEY);
      if (latest && latest !== startToken) {
        this.dbg('REFRESH fail, par doosre tab ne naya token daal diya - wahi use kiya');
        this.token = latest;
        return latest;
      }

      const status = e?.status;

      // Logout sirf tab jab server ne clearly bola ho ki session invalid hai.
      // Network / CORS fail par nahi: navigator.onLine true hone se server reachable hona pakka nahi hota.
      const sessionInvalid =
        status === 400 ||
        status === 401 ||
        status === 403 ||
        e?.invalidSession === true;

      const detail = {
        httpStatus: status,
        message: e?.message,
        invalidSession: e?.invalidSession === true,
        network: e?.network === true,
        serverResponse: e?.serverRes && {
          status: e.serverRes.status,
          successCode: e.serverRes.successCode,
          message: e.serverRes.message,
        },
        errorName: e?.name,
        refreshCookie: /(^|; )rToken=/.test(document.cookie) ? 'hai' : 'NAHI HAI: logout karke dobara login karo',
        purana_token: this.jwtInfo(startToken),
      };

      if (sessionInvalid) {
        const why =
          e?.invalidSession === true
            ? 'REFRESH: server ne 200 diya par success nahi ya jwtToken missing'
            : `REFRESH: server ne HTTP ${status} diya`;
        await this.logout(why, detail);
      } else {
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
      // DEBUG: clear() se pehle, taaki cookies/token ki state dikhe. Yahin debugger rukega.
      this.breakOnLogout(reason, detail);

      const jwt = this.token;
      this.clear();

      // clear() ne localStorage saaf kar diya, isliye uske BAAD reason save karo
      this.rememberLogout(reason, detail);

      if (this.isBrowser && jwt) {
        try {
          await this.post(this.revokeUrl, {}, jwt, 3000);
        } catch {
          // revoke fail ho to bhi logout chalu rakho
        }
      }

      if (this.isBrowser) window.location.replace('/login');
    } finally {
        // Browser me page redirect ho raha hai, flag true hi rehne do
        // (warna ek saath aayi kai 401 requests se logout/debugger baar baar chalta hai)
      if (!this.isBrowser) this.loggingOut = false;
    }
  }

  /* ---------- Private ---------- */

  // Refresh ek lock ke andar (multiple tabs ek saath refresh na karein)
  private async refreshWithLock(startToken: string | null): Promise<string> {
    const run = async (): Promise<string> => {
      const latest: string | null = this.common.getCookie(TOKEN_KEY);
      if (latest && latest !== startToken) {
        this.dbg('Lock ke andar: doosre tab ne already refresh kar diya, API nahi chali');
        this.token = latest;
        return latest;
      }

      this.dbg('refresh-token API call ja rahi hai', this.refreshUrl);
      // Cookie (rToken) ke saath purana token bhi header me, bilkul grantsforus.app ki tarah
      const res = await this.webCall('GET', this.refreshUrl, undefined, startToken ?? undefined);
      this.dbg('refresh-token API response', {
        status: res?.status,
        successCode: res?.successCode,
        message: res?.message,
        hasJwt: !!(res?.jwtToken ?? res?.tokenResponse?.jwtToken),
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

  // Login / refresh. Localhost par pehle proxy se; wahan se JSON na aaye (proxy nahi chal rahi) to seedhi API
  private async webCall(
    method: 'GET' | 'POST',
    url: string,
    body?: object,
    jwt?: string,
  ): Promise<any> {
    if (LOCAL_PROXY) {
      try {
        const res = await this.send(method, url.replace(environment.web, LOCAL_PROXY), body, jwt);
        if (res) return res;
      } catch (e: any) {
        if (e?.serverRes) throw e; // asli API ka jawab hai, jaise galat password
      }
      this.dbg('Local proxy nahi mili, seedhi API');
    }
    return this.send(method, url, body, jwt);
  }

  private post(url: string, body: object, jwt?: string, timeoutMs?: number): Promise<any> {
    return this.send('POST', url, body, jwt, timeoutMs);
  }

  // Login, refresh, revoke: saari calls yahin se jaati hain
  private async send(
    method: 'GET' | 'POST',
    url: string,
    body?: object,
    jwt?: string,
    timeoutMs = 15000,
  ): Promise<any> {
    const headers: Record<string, string> = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (jwt) headers['Authorization'] = `Bearer ${jwt}`;

    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        credentials: 'include',
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e: any) {
      const timedOut = e?.name === 'TimeoutError' || e?.name === 'AbortError';
      this.dbg(`${method} fail (${timedOut ? 'TIMEOUT' : 'NETWORK'})`, { url, error: e?.name });
      const err: any = new Error(timedOut ? TIMEOUT_ERROR : NETWORK_ERROR);
      err.network = !timedOut; // CORS / network fail (fetch me status nahi hota)
      throw err;
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      this.dbg(`${method} HTTP ${res.status}`, { url, body: data });
      const err: any = new Error(data?.message || `HTTP ${res.status}`);
      err.status = res.status;
      err.serverRes = data;
      throw err;
    }
    return data;
  }

  // LOGIN response: successCode + jwtToken + memberSessionData
  private saveLogin(res: MemberLoginResponse): string {
    const jwt = res?.jwtToken;
    if (res?.successCode !== 1 || !jwt) {
      // Galat email/password ya server ne token nahi diya
      throw new Error(res?.message || BAD_CREDENTIALS);
    }
    return this.persistSession(jwt, res.memberSessionData ?? undefined);
  }

  // Refresh response save karna
  private saveToken(res: any, failMessage = LOGIN_FAILED): string {
    const jwt: string | undefined = res?.jwtToken ?? res?.tokenResponse?.jwtToken;
    const ok = res?.successCode === 1 || res?.status === 1 || res?.status === 200;

    if (!ok || !jwt) {
      const err: any = new Error(res?.message || failMessage);
      err.invalidSession = !!res; // JSON hi nahi aaya (server ka HTML page) to logout nahi
      err.serverRes = res;
      throw err;
    }

    const session: SessionVariable | undefined = res?.memberSessionData ?? res?.sessionVariable;
    const firstName = res?.tokenResponse?.firstName as string | undefined;
    return this.persistSession(jwt, session ?? undefined, firstName);
  }

  // Token cookie, member cookie, topbar user save karo
  private persistSession(jwt: string, session?: SessionVariable, firstName?: string): string {
    this.token = jwt;
    this.common.setCookie(TOKEN_KEY, jwt, SESSION_DAYS);

    // Cookie sach me save hui ya nahi. Na hui to chupchap login-loop hota.
    if (this.isBrowser && !this.common.getCookie(TOKEN_KEY)) {
      this.dbg('COOKIE SAVE NAHI HUI', {
        hint: 'environment.domain check karo (sirf hostname), ya browser me cookies blocked hain',
        host: location.hostname,
        domain: (environment as any).domain,
      });
      throw new Error(COOKIE_BLOCKED);
    }

    // session na ho to purana member/user overwrite mat karo
    this.saveMember(session);
    this.saveUser(session, firstName);

    return jwt;
  }

  // session se member cookie banao: memberId (encrypted) + name + email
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

  // Logout: memory + cookies + localStorage (activity history chhodkar) + sessionStorage saaf
  private clear(): void {
    this.token = null;
    this.user = null;
    this.userSubject.next(null);

    if (this.isBrowser) {
      this.common.deleteAllCookie();
      try {
        Object.keys(localStorage)
          .filter((k) => !k.startsWith(ACTIVITY_PREFIX))
          .forEach((k) => localStorage.removeItem(k));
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
