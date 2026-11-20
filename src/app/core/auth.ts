import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthTokenResponse, MemberCookie } from '../../datatype';
import { environment } from '../../environments/environments';
import { Common } from './common';

const TOKEN_KEY = 'gfu_token';
const MEMBER_KEY = 'gfu_member'; // { memberId (encrypted), name, email }
const USER_KEY = 'gfu_user';

const SESSION_DAYS = 7; // cookie stays this many days (even after JWT expires)
const NETWORK_ERROR = 'Request did not reach the server (CORS / URL / network).';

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

  private readonly loginUrl = `${environment.accountsUrl}/authenticate`;
  private readonly refreshUrl = `${environment.accountsUrl}/refresh-token`;
  private readonly revokeUrl = `${environment.accountsUrl}/revoke-token`;

  constructor(
    private common: Common,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.restore();
  }

  /* ---------- Public ---------- */

  // If the cookie exists, the user is logged in. If not, clear memory too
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

  // Member data from cookie: { memberId (encrypted), name, email }
  getMember(): MemberCookie | null {
    const c = this.common.getCookie(MEMBER_KEY);
    if (!c) return null;

    // The old cookie was just a string (encrypted key). It should still work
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

  // Encrypted member key (list APIs need this)
  getMemberKey(): string {
    return this.getMember()?.memberId ?? '';
  }

  getMemberId(): number {
    return 139118;
  }

  getPlanId(): string {
    return this.getMember()?.planId ?? '';
  }

  // "NEW" / "APP" etc. (from cookie). Defaults to NEW if not in cookie
  getPlatform(): string {
    return this.getMember()?.platform || 'NEW';
  }

  // Login: sends the encrypted password, saves token + member data in cookie
  async login(email: string, password: string): Promise<void> {
    const encrypted = this.common.encryptData1(password);
    if (!encrypted) throw new Error('Password encryption failed. Please check environment.cookieKey.');

    const res = await this.post(this.loginUrl, {
      email,
      password: encrypted,
      RefURL: '',
      userIP: '',
    });

    this.saveToken(res);
  }

  // Get a new token. If multiple calls arrive together, only one request is sent
  refresh(): Promise<string> {
    if (!this.refreshing) {
      this.refreshing = this.post(this.refreshUrl)
        .then((res) => this.saveToken(res))
        .finally(() => (this.refreshing = null));
    }
    return this.refreshing;
  }

  // Used by the interceptor (on 401).
  // Backend rejected refresh -> logout. Network / server error -> no logout.
  async refreshSession(): Promise<string> {
    try {
      return await this.refresh();
    } catch (e: any) {
      console.warn('Refresh failed:', e?.status, e?.message); // debug, remove later
      const serverDown = e?.message === NETWORK_ERROR || e?.status >= 500;
      if (!serverDown) await this.logout();
      throw e;
    }
  }

  // Logout: clear everything (all cookies + storage), notify backend, then full reload to login page
  async logout(): Promise<void> {
    if (this.loggingOut) return;
    this.loggingOut = true;

    const jwt = this.token;
    this.clear();

    if (this.isBrowser && jwt) {
      try {
        await this.post(this.revokeUrl, {}, jwt, 3000);
      } catch {
        // continue logout even if revoke fails
      }
    }

    if (this.isBrowser) window.location.replace('/login');
  }

  /* ---------- Private ---------- */

  // All POST calls go through here
  private async post(url: string, body?: object, jwt?: string, timeoutMs = 15000): Promise<any> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (jwt) headers['Authorization'] = `Bearer ${jwt}`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: body ? JSON.stringify(body) : undefined,
        credentials: 'include', // for the backend's refreshToken cookie
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new Error(NETWORK_ERROR);
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err: any = new Error(data?.message || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // Extract jwt + member + user from the response and save them
  private saveToken(res: AuthTokenResponse): string {
    const jwt = res?.tokenResponse?.jwtToken;
    if (res?.status !== 1 || !jwt) throw new Error(res?.message || 'Login failed');

    this.token = jwt;
    this.common.setCookie(TOKEN_KEY, jwt, SESSION_DAYS);

    // If the refresh response has no sessionVariable, don't overwrite the old member/user
    const session = (res as any).sessionVariable;
    console.log('[login] sessionVariable:', session);
    this.saveMember(session);
    this.saveUser(session);

    return jwt;
  }

  // Build member cookie from sessionVariable: memberId (encrypted) + name + email
  private saveMember(s: any): void {
    if (!s?.memberId) return;

    const raw = String(s.memberId);
    const memberId = /^\d+$/.test(raw) ? (this.common.encryptData1(raw) ?? raw) : raw;

    // If the refresh response has no planId/platform, keep the old cookie values
    const old = this.getMember();

    const member: MemberCookie = {
      memberId,
      name: s.name ?? '',
      email: s.email ?? '',
      planId: s.planId ?? old?.planId ?? '',
      platform: s.platform ?? old?.platform ?? '',
    };
    this.common.setCookie(MEMBER_KEY, member, SESSION_DAYS);
  }

  // Build the topbar user from sessionVariable
  private saveUser(s: any): void {
    if (!s?.name) return;

    this.user = {
      name: s.name,
      email: s.email ?? '',
      plan: s.plan ?? '',
      country: s.country ?? '',
      expiry: s.expiry ?? '',
      initials: this.initialsOf(s.name),
    };

    try {
      localStorage.setItem(USER_KEY, JSON.stringify(this.user));
    } catch {}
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

  // On logout: clear memory + all cookies + localStorage + sessionStorage
  private clear(): void {
    this.token = null;
    this.user = null;

    if (this.isBrowser) {
      this.common.deleteAllCookie();
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch {}
    }
  }

  // On page reload, restore token from cookie and user from localStorage
  private restore(): void {
    if (!this.isBrowser) return;

    const saved: string | null = this.common.getCookie(TOKEN_KEY);
    if (!saved) return;

    this.token = saved;

    try {
      const u = localStorage.getItem(USER_KEY);
      if (u) this.user = JSON.parse(u);
    } catch {}
  }
}