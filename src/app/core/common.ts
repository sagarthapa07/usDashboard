import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import * as CryptoJS from 'crypto-js';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class Common {
  private isBrowser: boolean;

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);

    // NAYA: purani cookies hatao, taaki server par na jayein
    ['gfu_token', 'gfu_member'].forEach((k) => this.removeBrowserCookie(k));
  }

  /* =====================================================
     SESSION STORAGE
     Method ke naam purane hain (auth.ts na badalna pade),
     par data ab cookie ki jagah localStorage me rehta hai.
     ===================================================== */
  private cookieDomain(): string {
    if (!this.isBrowser) return '';

    const raw = String((environment as any).domain ?? '').trim();
    if (!raw) return '';

    const domain = raw
      .replace(/^[a-z]+:\/\//i, '')
      .replace(/[/?#].*$/, '')
      .replace(/:\d+$/, '')
      .replace(/^\./, '')
      .toLowerCase();

    if (!domain) return '';

    const host = location.hostname.toLowerCase();
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    if (host === 'localhost' || isIp) return '';
    if (host !== domain && !host.endsWith('.' + domain)) return '';

    return domain;
  }

  setCookie(key: string, value: unknown, expires: number | Date): boolean {
    if (!this.isBrowser) return false;

    const exp = typeof expires === 'number' ? Date.now() + expires * 86400000 : expires.getTime();

    try {
      localStorage.setItem(key, JSON.stringify({ value, exp }));
      return true;
    } catch {
      return false;
    }
  }

  getCookie(key: string): any {
    if (!this.isBrowser) return null;

    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;

      const item = JSON.parse(raw);
      if (!item?.exp || item.exp < Date.now()) {
        localStorage.removeItem(key);
        return null;
      }
      return item.value;
    } catch {
      return null;
    }
  }

  deleteCookie(key: string): void {
    if (!this.isBrowser) return;

    try {
      localStorage.removeItem(key);
    } catch {}
    this.removeBrowserCookie(key);
  }

  deleteAllCookie(): void {
    if (!this.isBrowser) return;

    ['gfu_token', 'gfu_member', 'gfu_user'].forEach((k) => this.deleteCookie(k));

    document.cookie
      .split('; ')
      .map((c) => c.split('=')[0])
      .filter(Boolean)
      .forEach((name) => this.removeBrowserCookie(name));
  }

  // Browser ki asli cookie hatata hai (har domain variant se)
  private removeBrowserCookie(name: string): void {
    if (!this.isBrowser) return;

    const base = `${name}=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/`;
    const host = location.hostname;
    const root = host.split('.').slice(-2).join('.');

    document.cookie = base;
    [host, root, this.cookieDomain()]
      .filter(Boolean)
      .forEach((d) => (document.cookie = `${base}; domain=${d}`));
  }

  /* ---------- PURANA COOKIE CODE (comment kiya hai) ---------- */
  // setCookie(key: string, value: unknown, expires: number | Date): boolean {
  //   if (!this.isBrowser) return false;
  //
  //   const date = typeof expires === 'number' ? new Date(Date.now() + expires * 86400000) : expires;
  //
  //   let cookie =
  //     `${encodeURIComponent(key)}=${encodeURIComponent(JSON.stringify(value))}` +
  //     `; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
  //
  //   const domain = this.cookieDomain();
  //   if (domain) cookie += `; domain=${domain}`;
  //   if (location.protocol === 'https:') cookie += '; Secure';
  //
  //   document.cookie = cookie;
  //   return true;
  // }
  //
  // getCookie(key: string): any {
  //   if (!this.isBrowser) return null;
  //
  //   const name = encodeURIComponent(key) + '=';
  //   const found = document.cookie.split('; ').find((c) => c.startsWith(name));
  //   if (!found) return null;
  //
  //   try {
  //     return JSON.parse(decodeURIComponent(found.substring(name.length)));
  //   } catch {
  //     return null;
  //   }
  // }
  //
  // deleteCookie(key: string): void {
  //   if (!this.isBrowser) return;
  //
  //   const base = `${encodeURIComponent(key)}=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/`;
  //   document.cookie = base;
  //
  //   const domain = this.cookieDomain();
  //   if (domain) {
  //     document.cookie = `${base}; domain=${domain}`;
  //   }
  // }
  //
  // deleteAllCookie(): void {
  //   if (!this.isBrowser) return;
  //
  //   document.cookie
  //     .split('; ')
  //     .map((c) => decodeURIComponent(c.split('=')[0]))
  //     .filter(Boolean)
  //     .forEach((name) => this.deleteCookie(name));
  // }

  /* =====================================================
     ENCRYPT / DECRYPT
     ===================================================== */
  // Passphrase wala AES (key = koi bhi string)
  encrypt(key: string, value: unknown): string {
    return CryptoJS.AES.encrypt(JSON.stringify(value), key).toString();
  }
  decrypt(key: string, value: string): string {
    try {
      const bytes = CryptoJS.AES.decrypt(value, key);
      return bytes.toString(CryptoJS.enc.Utf8);
    } catch {
      return '';
    }
  }

  private aesEncrypt(data: string): string {
    const key = CryptoJS.enc.Utf8.parse(environment.cookieKey);
    const iv = CryptoJS.enc.Utf8.parse('');
    return CryptoJS.AES.encrypt(data, key, {
      keySize: 128 / 8,
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    }).toString();
  }

  // Normal base64 output
  encryptData(data: string): string | null {
    try {
      return this.aesEncrypt(data);
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  // URL-safe output: "=" -> "|", "/" -> "!", "+" -> "-"  (login password + memberId ke liye)
  encryptData1(data: string): string | null {
    try {
      return this.aesEncrypt(data).replace(/=/g, '|').replace(/\//g, '!').replace(/\+/g, '-');
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  // encryptData1 ka ulta
  decryptData(encryptedText: string): string | null {
    const text = encryptedText.replace(/\|/g, '=').replace(/!/g, '/').replace(/-/g, '+');

    try {
      const key = CryptoJS.enc.Utf8.parse(environment.cookieKey);
      const iv = CryptoJS.enc.Utf8.parse('');
      return CryptoJS.AES.decrypt(text.trim(), key, {
        keySize: 128 / 8,
        iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      }).toString(CryptoJS.enc.Utf8);
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  /* =====================================================
     DATE (America/New_York)
     ===================================================== */
  getCurrentYear(): string {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
    }).format(new Date());
  }

  // YYYY-MM-DD
  getCurrentDate(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }
}