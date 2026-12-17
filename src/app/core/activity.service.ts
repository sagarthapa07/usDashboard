import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import {
  DropdownItem,
  RecentItem,
  RecentType,
  WorkCard,
  WorkPage,
  WorkState,
} from '../../datatype';
import { ACTIVITY_PREFIX, Auth } from './auth';
import { RECENT_TYPES, WORK_PAGES } from './mock-data';
// import { Api } from './api'; // FUTURE API: ye line kholna

export const RECENT_MAX = 20;
const KEEP_DAYS = 30; // itne din purani history apne aap hat jati hai
const WRITE_DELAY = 400; // scroll / drag par har baar disk par na likhe

type WorkStates = Partial<Record<WorkPage, WorkState>>;

/* =====================================================
   RECENTLY VIEWED + CONTINUE WHERE YOU LEFT OFF
   - Data sirf LocalStorage me, har member ki alag key:
       gfu_activity_recent_<memberId>   -> RecentItem[]
       gfu_activity_work_<memberId>     -> { latest: {...}, map: {...} }
   - API ka response, token, email, password yahan kabhi save nahi hota.
   - Server par save karna ho to is file me "FUTURE API" dhundo (methods core/api.ts me hain).
   ===================================================== */
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private auth = inject(Auth);
  private router = inject(Router);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  // private api = inject(Api); // FUTURE API: ye line kholna

  private owner = ''; // memory me kis member ka data hai
  private pageOwner = ''; // jo page khula hai wo kis member ne khola tha
  private storageOk = true; // false = LocalStorage band / full, tab sirf memory me chalega

  private recentList = signal<RecentItem[]>([]);
  private workStates = signal<WorkStates>({});

  // Jo page state abhi disk par likhni baaki hai (null = hatani hai)
  private pending = new Map<WorkPage, WorkState | null>();
  private timer?: ReturnType<typeof setTimeout>;

  /* ---------- Components ke liye ---------- */
  readonly recent = this.recentList.asReadonly();

  // "Removed" toast (shared/undo-toast). null = toast band
  readonly undo = signal<{ text: string; run: () => void } | null>(null);

  // Sabse naya kaam pehle
  readonly work = computed<WorkCard[]>(() =>
    Object.entries(this.workStates())
      .map(([page, w]) => ({ ...w, page: page as WorkPage }))
      .sort((a, b) => b.savedAt - a.savedAt),
  );

  constructor() {
    if (!this.isBrowser) return;

    this.sync();
    this.pageOwner = this.owner;

    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      this.sync();
      this.pageOwner = this.owner;
    });

    // Login / logout: bacha hua data purane member ki key me likho, phir naye ka load karo
    this.auth.user$.subscribe(() => {
      this.flush();
      this.sync();
    });

    // Doosre tab me history badli, logout hua ya account badla
    window.addEventListener('storage', (e) => {
      if (e.key && !e.key.startsWith('gfu_')) return;
      this.sync();
      this.load();
    });

    window.addEventListener('pagehide', () => this.flush());
  }

  /* =====================================================
     RECENTLY VIEWED
     ===================================================== */
  // Detail page ka data aate hi bulana. Dobara khola to wahi record sabse upar aata hai.
  viewed(item: Omit<RecentItem, 'viewedAt'>): void {
    const clean = toRecent({ ...item, viewedAt: Date.now() });
    if (!clean || !this.canWrite()) return;
    this.saveRecent([clean, ...this.currentRecent().filter((r) => !same(r, clean))]);
    // FUTURE API: this.api.addRecentlyViewed({ memberId: this.owner, ...clean }).subscribe();
  }

  removeRecent(item: RecentItem): void {
    if (!this.canWrite()) return;
    this.saveRecent(this.currentRecent().filter((r) => !same(r, item)));
    this.undo.set({ text: 'Removed from history', run: () => this.restoreRecent([item]) });
    // FUTURE API: this.api.removeRecentlyViewed(this.owner, item.type, item.id).subscribe();
  }

  clearRecent(): void {
    if (!this.canWrite()) return;
    const old = this.currentRecent();
    this.saveRecent([]);
    this.undo.set({ text: 'History cleared', run: () => this.restoreRecent(old) });
    // FUTURE API: this.api.clearRecentlyViewed(this.owner).subscribe();
  }

  // Undo: purane time ke saath wapas. Beech me dobara khula record nahi badalta.
  private restoreRecent(old: RecentItem[]): void {
    if (this.canWrite()) this.saveRecent([...this.currentRecent(), ...old]);
  }

  /* =====================================================
     CONTINUE WHERE YOU LEFT OFF
     ===================================================== */
  // Page ki abhi ki state yaad rakho
  remember(page: WorkPage, work: Omit<WorkState, 'savedAt'>): void {
    if (!this.canWrite()) return;
    this.setWork(page, { ...work, savedAt: Date.now() });
  }

  // Card ka × : hatao, par Undo ka mauka do
  dismiss(card: WorkCard): void {
    const { page, ...old } = card;
    if (!this.canWrite()) return;
    this.forget(page);
    this.undo.set({
      text: 'Resume card dismissed',
      run: () => {
        if (this.canWrite() && !this.workStates()[page]) this.setWork(page, old);
      },
    });
  }

  // Filter reset hua
  forget(page: WorkPage): void {
    if (!this.canWrite() || !this.workStates()[page]) return;
    this.setWork(page, null);
  }

  // Resume button se aaye ho (?resume=1) to pichli state, warna null.
  // Ye user ke browser se aati hai, isliye har value neeche wale helpers (num, oneOf...) se lagana.
  resume(page: WorkPage, route: ActivatedRoute): Record<string, unknown> | null {
    if (!this.isBrowser || !route.snapshot.queryParamMap.has('resume')) return null;
    this.sync();
    return (this.workStates()[page]?.state as Record<string, unknown>) ?? null;
  }

  // Page render hone ke baad purani jagah par le jao. Images aane tak page chhota ho sakta hai,
  // isliye thodi der koshish karta hai. User khud scroll kare to ruk jata hai.
  restoreScroll(y: number): void {
    if (!this.isBrowser || y <= 0) return;
    const path = location.pathname;
    const until = Date.now() + 3000;
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    let stopped = false;
    const stop = () => {
      stopped = true;
      inputs.forEach((n) => window.removeEventListener(n, stop));
    };
    inputs.forEach((n) => window.addEventListener(n, stop, { passive: true }));

    const step = () => {
      if (stopped || location.pathname !== path) return stop();
      window.scrollTo({ top: y, behavior: 'instant' });
      if (Math.abs(window.scrollY - y) > 2 && Date.now() < until) setTimeout(step, 100);
      else stop();
    };
    step();
  }

  /* =====================================================
     MEMBER
     ===================================================== */
  private lastKey = '';
  private lastId = '';

  // Scroll par baar-baar chalta hai, isliye decrypt sirf key badalne par
  private memberId(): string {
    const key = this.auth.getMemberKey();
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.lastId = key ? String(this.auth.getMemberId() || key) : '';
    }
    return this.lastId;
  }

  private sync(): void {
    const id = this.memberId();
    if (id === this.owner) return;
    this.flush(); // purane member ka bacha hua data usi ki key me
    this.owner = id;
    this.undo.set(null); // purane member ka Undo naye member par na chale
    this.load();
  }

  // Login ho, aur khula hua page isi member ka ho
  // (doosre tab me account badla to purane page ka data naye member me na jaye)
  private canWrite(): boolean {
    if (!this.isBrowser) return false;
    this.sync();
    return !!this.owner && this.owner === this.pageOwner;
  }

  private load(): void {
    this.recentList.set(toRecentList(this.read(this.recentKey())));
    this.workStates.set(this.withPending(toWorkStates(this.read(this.workKey()))));
    // FUTURE API: LocalStorage ki jagah server se lana ho to
    // if (!this.owner) return;
    // this.api.getRecentlyViewed(this.owner).subscribe((res) => this.recentList.set(toRecentList(res?.result)));
    // this.api.getContinueActivity(this.owner).subscribe((res) => this.workStates.set(toWorkStates(res?.result)));
  }

  /* =====================================================
     LOCAL STORAGE (band, full ya kharab data par bhi page nahi tutta)
     ===================================================== */
  private recentKey(): string {
    return `${ACTIVITY_PREFIX}recent_${this.owner}`;
  }

  private workKey(): string {
    return `${ACTIVITY_PREFIX}work_${this.owner}`;
  }

  private read(key: string): unknown {
    if (!this.isBrowser || !this.owner) return null;
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null');
    } catch {
      return null;
    }
  }

  private write(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      this.storageOk = true;
    } catch {
      this.storageOk = false;
    }
  }

  // Doosre tab ne beech me kuch joda ho to wo na mite, isliye pehle disk se padho
  private currentRecent(): RecentItem[] {
    return this.storageOk ? toRecentList(this.read(this.recentKey())) : this.recentList();
  }

  private saveRecent(list: RecentItem[]): void {
    const next = toRecentList(list);
    this.recentList.set(next);
    this.write(this.recentKey(), next);
  }

  private setWork(page: WorkPage, value: WorkState | null): void {
    this.pending.set(page, value);
    this.workStates.update((w) => this.withPending(w));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), WRITE_DELAY);
  }

  private withPending(states: WorkStates): WorkStates {
    const next = { ...states };
    for (const [page, value] of this.pending) {
      if (value) next[page] = value;
      else delete next[page];
    }
    return next;
  }

  private flush(): void {
    clearTimeout(this.timer);
    if (!this.pending.size) return;
    const saved = this.storageOk ? toWorkStates(this.read(this.workKey())) : this.workStates();
    const next = this.withPending(saved);
    this.pending.clear();
    if (this.owner) this.write(this.workKey(), next);
    // FUTURE API: this.api.saveContinueActivity({ memberId: this.owner, work: next }).subscribe();
  }
}

/* =====================================================
   SAVED DATA KI JAANCH
   LocalStorage koi bhi badal sakta hai, isliye galat record chupchap hata diya jata hai
   ===================================================== */
const same = (a: RecentItem, b: RecentItem) => a.type === b.type && a.id === b.id;

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

// Sirf apni website ka path ("https://..." ya "//site" nahi)
const isOwnPath = (v: string) => /^\/[a-z0-9]/i.test(v);

const isFresh = (time: unknown): time is number =>
  typeof time === 'number' &&
  time > Date.now() - KEEP_DAYS * 86_400_000 &&
  time < Date.now() + 86_400_000;

function toRecent(v: unknown): RecentItem | null {
  if (!isObject(v)) return null;
  const id = String(v['id'] ?? '').trim();
  const title = text(v['title']);
  const url = text(v['url'], 1000);
  const type = v['type'] as RecentType;
  const viewedAt = v['viewedAt'];
  if (!id || !title || !isOwnPath(url) || !Object.hasOwn(RECENT_TYPES, type)) return null;
  return isFresh(viewedAt) ? { id, title, type, url, viewedAt } : null;
}

// Naya pehle, duplicate nahi, 30 din se purane nahi, max 20
function toRecentList(v: unknown): RecentItem[] {
  const all = (Array.isArray(v) ? v : [])
    .map(toRecent)
    .filter((x) => x !== null)
    .sort((a, b) => b.viewedAt - a.viewedAt);
  return all.filter((x, i) => all.findIndex((y) => same(x, y)) === i).slice(0, RECENT_MAX);
}

function toWorkStates(v: unknown): WorkStates {
  const out: WorkStates = {};
  if (!isObject(v)) return out;
  for (const page of Object.keys(WORK_PAGES) as WorkPage[]) {
    const w = v[page];
    if (!isObject(w)) continue;
    const { savedAt, state } = w;
    const url = text(w['url'], 1000);
    if (!isFresh(savedAt) || !isObject(state) || !isOwnPath(url)) continue;
    out[page] = { url, detail: text(w['detail']), note: text(w['note'], 60), savedAt, state };
  }
  return out;
}

/* ---------- Pages resume karte waqt inse value padhte hain ---------- */
export function text(v: unknown, max = 300): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export function num(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && v >= min && v <= max ? v : fallback;
}

// Page number / page size jaisi poori ginti
export function whole(v: unknown, fallback: number, max = 100_000): number {
  return Math.floor(num(v, 1, max, fallback));
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

export function texts(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
}

export function ids(v: unknown): (string | number)[] {
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string' || typeof x === 'number') : [];
}

export function dropdownItems(v: unknown): DropdownItem[] {
  return (Array.isArray(v) ? v : [])
    .filter((x) => isObject(x) && typeof x['name'] === 'string' && ids([x['id']]).length === 1)
    .map((x) => ({ id: x.id, name: x.name }));
}

// "2026-12-16", warna ''
export function isoDate(v: unknown): string {
  const s = text(v, 10);
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : NaN);
  // 31 February jaisi date JS March bana deta hai, isliye wapas mila kar dekho
  return !isNaN(d.getTime()) && d.toISOString().startsWith(s) ? s : '';
}

// Card par: ["Texas", "California", "Ohio"] -> "Texas +2"
export function shortList(names: string[]): string {
  return names.length > 1 ? `${names[0]} +${names.length - 1}` : (names[0] ?? '');
}

// "Just now", "5m ago", "3h ago", "2d ago"
export function timeAgo(time: number): string {
  const min = Math.floor((Date.now() - time) / 60_000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min}m ago`;
  if (min < 1440) return `${Math.floor(min / 60)}h ago`;
  return `${Math.floor(min / 1440)}d ago`;
}
