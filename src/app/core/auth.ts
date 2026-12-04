import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { AuthTokenResponse, MemberCookie, SessionVariable } from '../../datatype';
import { environment } from '../../environments/environment';
import { Common } from './common';

const TOKEN_KEY = 'gfu_token';
const MEMBER_KEY = 'gfu_member'; // { memberId (encrypted), name, email, planId, platform }
const USER_KEY = 'gfu_user';

const SESSION_DAYS = 7; // cookie stays this many days (even after JWT expires)

// All user-facing messages (English only)
export const NETWORK_ERROR =
  'Unable to reach the server. Please check your internet connection and try again.';
export const TIMEOUT_ERROR = 'The request took too long. Please try again.';
const BAD_CREDENTIALS = 'Incorrect email or password. Please try again.';
const TOO_MANY = 'Too many attempts. Please wait a moment and try again.';
const SERVER_ERROR = 'Something went wrong on our side. Please try again later.';
const LOGIN_FAILED = 'Unable to sign in. Please try again.';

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

  // Login: core API. Refresh / revoke: accounts API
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
    this.restore();
  }

  /* ---------- Public ---------- */

  // Cookie hai to user logged in hai. Nahi hai to memory bhi saaf
  isLoggedIn(): boolean {
    if (!this.isBrowser) return !!this.token;

    const saved: string | null = this.common.getCookie(TOKEN_KEY);
    if (!saved) {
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

    try {
      return await this.refresh();
    } catch (e: any) {
      // Doosre tab ne pehle hi refresh kar diya? Cookie me naya token hai to wahi use karo
      const latest: string | null = this.common.getCookie(TOKEN_KEY);
      if (latest && latest !== startToken) {
        this.token = latest;
        return latest;
      }

      // Logout sirf tab jab server ne clearly bola ho ki session invalid hai:
      // 400 / 401 / 403, ya 200 ke saath status != 1.
      // Network, timeout, 429, 404, 5xx par logout NAHI (user ko error milega, session bacha rahega).
      const status = e?.status;
      const sessionInvalid =
        status === 400 || status === 401 || status === 403 || e?.invalidSession === true;

      if (sessionInvalid) await this.logout();
      throw e;
    }
  }

  async logout(): Promise<void> {
    if (this.loggingOut) return;
    this.loggingOut = true;

    try {
      const jwt = this.token;
      this.clear();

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
        this.token = latest;
        return latest;
      }

      const res = await this.post(this.refreshUrl);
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
      throw new Error(timedOut ? TIMEOUT_ERROR : NETWORK_ERROR);
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err: any = new Error(data?.message || `HTTP ${res.status}`);
      err.status = res.status;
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
      throw err;
    }

    this.token = jwt;
    this.common.setCookie(TOKEN_KEY, jwt, SESSION_DAYS);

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

    try {
      const u = localStorage.getItem(USER_KEY);
      if (u) {
        this.user = JSON.parse(u);
        this.userSubject.next(this.user);
      }
    } catch {}
  }
}