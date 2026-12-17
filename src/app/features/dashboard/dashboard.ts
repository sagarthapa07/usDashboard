import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { SavedGrants, isAlreadySaved, parseSavedGrants, slugKey } from '../../core/bookmarks';
import { Membership } from '../../core/membership';
import { NotiPopupService } from '../../core/notipopup';
import { GrantsPagingItem } from '../../../datatype';
import { MENU_ROUTES } from '../../core/mock-data';
import { RecentlyViewed } from '../recently-viewed/recently-viewed';

interface CalCell {
  date: string; // 'yyyy-mm-dd' (Deadline Calendar page ko ye bheja jata hai)
  day: number;
  inMonth: boolean;
  isToday: boolean;
  hasDeadline: boolean;
}

// Membership card ka poora data (API ke member se banta hai)
interface MembershipView {
  name: string; // member ka naam
  plan: string; // "GrantsforUS Member Plan"
  note: string; // "$9.99 auto-renewal" ('' = koi note nahi)
  expiry: Date;
  daysLeft: number;
  daysAgo: number;
  percent: number; // bar me bacha hua time (0-100)
  active: boolean;
  expired: boolean;
  renewSoon: boolean;
  statusLabel: string; // badge ka text
}

// Dashboard APIs ko ye platform / viewType chahiye
const DASH_PLATFORM = 'US-DASHBOARD';
const DASH_VIEW_TYPE = 'Local';

const FALLBACK_IMG = 'png/grant-default.png';

// Bookmark API ka recordType (grants ke liye)
const BOOKMARK_TYPE = 'Funding opportunity';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, DatePipe, DecimalPipe, RecentlyViewed],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit, AfterViewInit, OnDestroy {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);
  private api = inject(Api);
  private auth = inject(Auth);
  private memberLock = inject(Membership);
  private router = inject(Router);
  private noti = inject(NotiPopupService);
  private host = inject(ElementRef<HTMLElement>);

  /* =====================================================
    MEMBERSHIP LOCK
    - Expired => sirf Dashboard chalega.
    - Leftbar sab disable, grant details band, Dashboard ke click block.
    - Sirf Manage Plan (payment) aur View Invoice chalenge.
    ===================================================== */
  locked = signal(this.memberLock.isLocked());

  private setLock(v: boolean): void {
    if (!this.isBrowser) return;
    this.locked.set(v);
    this.memberLock.setLock(v); // leftbar + route guard isi se chalte hain
  }

  /* =====================================================
    ENDLESS GRANTS LIST
    - Sentinel screen se PREFETCH_PX door ho tab hi agla page mangwa lo.
    - Page load par sirf EK baar API chalti hai. Agla page sirf scroll / resize par.
    ===================================================== */
  readonly pageSize = 20;
  private readonly PREFETCH_PX = 600;

  // Login ke baad cookie se plain member id (jaise "36"). API ko string chahiye.
  private get memberId(): string {
    const id = this.auth.getMemberId();
    return id ? String(id) : '';
  }

  grants = signal<GrantsPagingItem[]>([]);
  total = signal(0);
  loading = signal(false);
  hasMore = signal(true);
  error = signal(false);
  featured = computed(() => this.grants()[0] ?? null);
  sideGrants = computed(() => this.grants().slice(1, 4));
  listGrants = computed(() => this.grants().slice(4));

  private pageIndex = 1;
  private reqSeq = 0; // purani request ka response naye search ko overwrite na kare
  private searchText = '-';

  // Hero ke AI search box ki value
  aiQuery = '';

  // Hero ke "Popular" chips + grants list ke filter chips (ek hi list)
  readonly topics = ['All', 'Education', 'Healthcare', 'Clean Energy', 'Research', 'Rural'];
  activeChip = signal('All');

  @ViewChild('sentinel') sentinel?: ElementRef<HTMLElement>;

  /* =====================================================
    SAVE / REMOVE GRANT (bookmark)
    1) Page khulte hi GetBookmarks se pata chalta hai kaun si grants pehle se saved hain.
    2) Saved grant par click => RemoveBookmark. Nahi saved => Bookmark/AddBookmark.
    3) Click par button turant toggle (optimistic). API fail ho to wapas purani state.
    4) Request chal rahi ho to usi grant par dobara click ignore.
    ===================================================== */
  // Server ki saved list (GetBookmarks)
  private saved = signal<SavedGrants>({ ids: new Map(), slugs: new Map() });

  // Is page par save / remove kiya hua status. Server list se upar yahi chalta hai.
  private changed = signal<Map<number, boolean>>(new Map());

  // grant id -> AddBookmark se mila bookmark id (remove ke liye)
  private bookmarkIds = new Map<number, number>();

  // Template isi se puchta hai ki grant saved hai ya nahi
  isFav(g: GrantsPagingItem): boolean {
    const id = Number(g.recIndex);
    const s = this.saved();
    return this.changed().get(id) ?? (s.ids.has(id) || s.slugs.has(slugKey(g.url)));
  }

  // GetBookmarks ka jawab aa gaya ya nahi (tab tak save/remove band)
  private bookmarksReady = signal(false);

  private busyIds = new Set<number>();

  // GET /Bookmark/GetBookmarks?MemberId=36
  private loadBookmarks(): void {
    const id = this.auth.getMemberId();
    if (!id) {
      this.bookmarksReady.set(true);
      return;
    }

    this.api.getBookmarks(id).subscribe({
      next: (res: any) => {
        const saved = parseSavedGrants(res);
        if (saved) this.saved.set(saved);
        else console.error('GetBookmarks: list nahi mili', res?.message);
        this.bookmarksReady.set(true);
      },
      error: (err) => {
        console.error('GetBookmarks error:', err);
        // API fail hui to bhi user ko save karne do (saved status pata nahi chali)
        this.bookmarksReady.set(true);
      },
    });
  }

  // Remove ke liye bookmark id: save ka jawab -> saved list -> grant detail
  private findBookmarkId(g: GrantsPagingItem, memberId: number): Observable<number> {
    const id = Number(g.recIndex);
    const slug = slugKey(g.url);
    const s = this.saved();
    const known = this.bookmarkIds.get(id) || s.ids.get(id) || s.slugs.get(slug) || 0;
    if (known || !slug) return of(known);

    this.api.clearCache(); // purana detail na mile
    return this.api
      .getUsGrantDetail({ friendlyURL: g.url, memberId, referenceId: 0 })
      .pipe(
        map((res) => {
          const r = res?.result ?? res;
          return Number(r?.favoriteId ?? r?.bookmarkId) || 0;
        }),
        catchError(() => of(0)),
      );
  }

  toggleFav(g: GrantsPagingItem): void {
    // Expired: save/remove bhi band
    if (this.locked()) {
      this.showMemPopup.set(true);
      return;
    }

    const id = Number(g.recIndex);
    if (this.busyIds.has(id)) return;

    // Saved status abhi load nahi hua: duplicate save na ho
    if (!this.bookmarksReady()) {
      this.noti.info('Please wait, checking saved status...');
      return;
    }

    const memberId = this.auth.getMemberId();
    if (!memberId) {
      this.noti.error('Please log in to save grants.');
      return;
    }

    const wasSaved = this.isFav(g);

    this.setFav(id, !wasSaved); // turant UI update
    this.busyIds.add(id);

    const req$: Observable<any> = wasSaved
      ? this.findBookmarkId(g, memberId).pipe(
          switchMap((bookmarkId) =>
            this.api.removeBookmark({
              bookmarkId,
              referenceId: id,
              memberId,
              recordType: BOOKMARK_TYPE,
            }),
          ),
        )
      : this.api.addBookmark({
          bookmarkId: 0,
          memberId: String(memberId),
          referenceId: id,
          recordType: BOOKMARK_TYPE,
        } as any);

    req$.subscribe({
      next: (res: any) => {
        this.busyIds.delete(id);

        // Server ke paas pehle se saved hai: error nahi, button saved hi rehne do
        if (!wasSaved && res?.successCode !== 1 && isAlreadySaved(res)) {
          this.loadBookmarks(); // bookmark id lao, taaki remove chal sake
          this.noti.info('Already saved');
          return;
        }

        if (res?.successCode !== 1) {
          this.setFav(id, wasSaved); // wapas purani state
          this.noti.error(res?.message || this.favError(wasSaved));
          return;
        }

        if (wasSaved) {
          this.bookmarkIds.delete(id);
          this.noti.success('Removed successfully');
        } else {
          const favId = Number(res?.result?.favoriteId ?? res?.result?.bookmarkId ?? 0);
          if (favId) this.bookmarkIds.set(id, favId);
          else this.loadBookmarks(); // id nahi mili to list dobara lo, taaki remove chal sake
          this.noti.success('Saved successfully');
        }

        this.api.clearCache(); // details page par purana saved status na dikhe
        this.loadCounts(); // Saved grants ka count refresh
      },
      error: () => {
        this.busyIds.delete(id);
        this.setFav(id, wasSaved); // wapas purani state
        this.noti.error(this.favError(wasSaved));
      },
    });
  }

  private setFav(id: number, saved: boolean): void {
    this.changed.update((m) => new Map(m).set(id, saved));
  }

  private favError(removing: boolean): string {
    return `Could not ${removing ? 'remove' : 'save'} this grant. Please try again.`;
  }

  /* =====================================================
    STICKY SIDE COLUMNS (left + right)
    - Column ki height naap ke sticky "top" set hota hai.
    - Column chhota ho  => topbar ke neeche chipak jata hai.
    - Column lamba ho   => scroll hoke uska LAST card screen ke bottom tak aata hai
                            aur wahin ruk jata hai (andar koi scrollbar nahi).
    ===================================================== */
  @ViewChild('side') side?: ElementRef<HTMLElement>;
  @ViewChild('leftCol') leftCol?: ElementRef<HTMLElement>;
  private readonly STICKY_GAP = 16; // topbar ke neeche aur bottom me chhoti jagah
  private ro?: ResizeObserver;

  // Topbar ki height global --topbarHeight se aati hai
  private stickyTop(): number {
    if (!this.isBrowser) return 76;
    const v = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--topbarHeight'),
    );
    return (Number.isNaN(v) ? 60 : v) + this.STICKY_GAP;
  }

  private updateSticky = (): void => {
    if (!this.isBrowser) return;
    const vh = window.innerHeight;
    const base = this.stickyTop();
    for (const ref of [this.side, this.leftCol]) {
      const el = ref?.nativeElement;
      if (!el) continue;
      const h = el.offsetHeight;
      if (!h) continue;
      const top = Math.min(base, vh - h - this.STICKY_GAP);
      el.style.top = `${Math.round(top)}px`;
    }
  };

  /* =====================================================
    BACK TO TOP
    ===================================================== */
  showTop = signal(false);
  private scroller: HTMLElement | null = null; // null = window scroll
  private ticking = false;

  // Page ka scroll (window ho ya koi inner container) dono pakadta hai
  private onScroll = (e: Event): void => {
    if (!this.isBrowser) return;
    const t = e.target as any;
    const isPage =
      t === document || (t instanceof HTMLElement && t.contains(this.host.nativeElement));
    if (!isPage) return; // sidebar / dusre boxes ka scroll ignore

    this.scroller = t === document ? null : t;

    if (this.ticking) return;
    this.ticking = true;
    requestAnimationFrame(() => {
      this.ticking = false;
      const top = this.scroller ? this.scroller.scrollTop : window.scrollY;
      this.showTop.set(top > 400);
      this.checkPrefetch();
    });
  };

  private onResize = (): void => {
    this.updateSticky();
    this.checkPrefetch();
  };

  scrollToTop(): void {
    if (!this.isBrowser) return;
    if (this.scroller) this.scroller.scrollTo({ top: 0, behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* =====================================================
    MEMBERSHIP
    1) POST ${web}/Member/GetMemberByEmailId  -> registeredMember
       (seletectedPlan, expiryDate, extendedExpiryDate, memberStatus)
    2) Fail ho ya email na ho to GET ${web}/Member/GetMemberById?memberId=..
       -> memberSessionData (plan, expiry, memberStatus)
    ===================================================== */
  membership = signal<MembershipView | null>(null);
  membershipLoading = signal(true);

  private loadMembership(): void {
    const id = this.auth.getMemberId();
    const email = this.auth.getMember()?.email || this.auth.getUser()?.email || '';

    if (!id && !email) {
      this.membershipLoading.set(false);
      return;
    }

    this.membershipLoading.set(true);

    // GetMemberById (fallback)
    const byId = (): void => {
      if (!id) {
        this.setMembership(null);
        return;
      }
      this.api.getMemberById(id).subscribe({
        next: (res: any) => {
          const s = res?.memberSessionData;
          this.setMembership(
            res?.successCode === 1 && s
              ? this.buildMembership(s.name, s.plan, [s.expiry], s.memberStatus)
              : null,
          );
        },
        error: (err) => {
          console.error('GetMemberById error:', err);
          this.setMembership(null);
        },
      });
    };

    if (!email) {
      byId();
      return;
    }

    // GetMemberByEmailId (profile)
    this.api.getMemberByEmail(email).subscribe({
      next: (res: any) => {
        const m = res?.registeredMember;
        if (res?.successCode === 1 && m) {
          this.setMembership(
            this.buildMembership(
              `${m.firstName ?? ''} ${m.lastName ?? ''}`.trim(),
              m.seletectedPlan,
              [m.expiryDate, m.extendedExpiryDate],
              m.memberStatus,
            ),
          );
        } else {
          byId();
        }
      },
      error: (err) => {
        console.error('GetMemberByEmailId error:', err);
        byId();
      },
    });
  }

  private setMembership(v: MembershipView | null): void {
    this.membership.set(v);
    this.membershipLoading.set(false);
    // Membership data mila to hi lock badlo. API fail ho to purani lock state rehne do.
    if (v) this.setLock(v.expired);
    this.maybeShowMemPopup(v);
  }
  showMemPopup = signal(false);
  private readonly POPUP_KEY = 'memPopupSeen';

  private maybeShowMemPopup(v: MembershipView | null): void {
    if (!this.isBrowser || !v) return;
    if (!v.expired && !v.renewSoon) return;

    try {
      if (sessionStorage.getItem(this.POPUP_KEY)) return;
    } catch {
      /* storage block ho to bhi popup dikha do */
    }
    this.showMemPopup.set(true);
  }

  closeMemPopup(): void {
    this.showMemPopup.set(false);
    try {
      sessionStorage.setItem(this.POPUP_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  payNow(): void {
    this.closeMemPopup();
    this.go(this.routes.managePlan);
  }

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.showMemPopup()) this.closeMemPopup();
  }
  // "2026-12-13T00:00:00" -> Date (aadhi raat, local time). Galat ho to null.
  private parseDate(v: unknown): Date | null {
    const s = String(v ?? '').trim();
    if (!s) return null;
    const d = new Date(s);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  // plan: "GrantsforUS Member Plan - $9.99 auto-renewal", expiries: jo bhi dates mili, status: "ACTIVE"
  private buildMembership(
    nameText: unknown,
    planText: unknown,
    expiries: unknown[],
    statusText: unknown,
  ): MembershipView | null {
    // Extended expiry ho to wo (jo bhi baad ki date ho)
    const dates = expiries.map((d) => this.parseDate(d)).filter((d): d is Date => !!d);
    if (!dates.length) return null;
    const expiry = new Date(Math.max(...dates.map((d) => d.getTime())));

    const DAY = 86400000;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Membership 1 saal ki hoti hai => start = expiry - 1 saal
    const start = new Date(expiry.getFullYear() - 1, expiry.getMonth(), expiry.getDate());
    const totalDays = Math.round((expiry.getTime() - start.getTime()) / DAY); // 365 ya 366
    const daysLeft = Math.round((expiry.getTime() - today.getTime()) / DAY);

    // "GrantsforUS Member Plan - $9.99 auto-renewal" -> naam + note
    const full = String(planText ?? '').trim();
    const cut = full.indexOf(' - ');
    const plan = (cut > -1 ? full.slice(0, cut) : full) || 'Membership';
    const note = cut > -1 ? full.slice(cut + 3).trim() : '';

    const status = String(statusText ?? '')
      .trim()
      .toLowerCase();
    const expired = daysLeft < 0;
    const active = status === 'active' && !expired;

    return {
      name: String(nameText ?? '').trim() || 'Member',
      plan,
      note,
      expiry,
      daysLeft,
      daysAgo: Math.abs(daysLeft),
      // bar me bacha hua time dikhta hai
      percent: Math.max(0, Math.min(100, (daysLeft / totalDays) * 100)),
      active,
      expired,
      renewSoon: !expired && daysLeft <= 60, // 60 din bache to renewal warning
      statusLabel: active
        ? 'Active'
        : expired
          ? 'Expired'
          : status
            ? status.charAt(0).toUpperCase() + status.slice(1)
            : 'Inactive',
    };
  }

  /* =====================================================
    DASHBOARD COUNTS (API: GET ${web}/Member/MemberDashboardCount?memberId=..)
    Response: { successCode: 1, dashboardCounts: { favoriteCount, stateCount, areaCount } }
    ===================================================== */
  dashCounts = signal({ favorite: 0, state: 0, area: 0 });

  private loadCounts(): void {
    const id = this.auth.getMemberId();
    if (!id) return;

    this.api.getMemberDashboardCount(id).subscribe({
      next: (res: any) => {
        const c = res?.dashboardCounts;
        if (res?.successCode !== 1 || !c) return;
        this.dashCounts.set({
          favorite: Number(c.favoriteCount) || 0,
          state: Number(c.stateCount) || 0,
          area: Number(c.areaCount) || 0,
        });
      },
      error: (err) => console.error('MemberDashboardCount error:', err),
    });
  }

  /* =====================================================
    DUMMY DATA (jab API aaye tab replace karna)
    ===================================================== */
  today = new Date();

  // Today at a Glance: har tile click par apne page par jata hai (route = MENU_ROUTES se)
  // "New grants" aur "Closing soon" abhi dummy hain (inki API nahi mili).
  glance = computed(() => {
    const c = this.dashCounts();
    return [
      {
        label: 'New grants',
        value: 207,
        icon: 'bi-file-earmark-text',
        tone: 'blue',
        route: MENU_ROUTES['latest'], // /latest  (Latest Grants)
      },
      {
        label: 'Closing soon',
        value: 86,
        icon: 'bi-clock',
        tone: 'red',
        route: MENU_ROUTES['upcoming'], // /grants/upcoming-deadline
      },
      {
        label: 'Saved grants',
        value: c.favorite, // API: favoriteCount
        icon: 'bi-bookmark',
        tone: 'green',
        route: MENU_ROUTES['mg'], // /my-grants
      },
      {
        label: 'Alerts set',
        value: c.state + c.area, // API: stateCount + areaCount
        icon: 'bi-bell',
        tone: 'orange',
        route: MENU_ROUTES['ag'], // /alert-grants
      },
    ];
  });

  alerts = [
    {
      title: 'New grant matches your profile',
      sub: 'Clean Energy Grant Program',
      time: '2h ago',
      tone: 'blue',
    },
    {
      title: 'Deadline approaching!',
      sub: 'EPA Grant (Dec 15, 2026)',
      time: '4h ago',
      tone: 'orange',
    },
    {
      title: 'New funding opportunity',
      sub: 'Health Innovation Grants',
      time: '1d ago',
      tone: 'purple',
    },
  ];

  // Routes sidebar ke MENU_ROUTES se hi aate hain, to dono hamesha sync rahenge
  quickLinks = [
    { label: 'AI Grant Search', icon: 'bi-search', route: MENU_ROUTES['adv'] }, // /advanced-search
    { label: 'Grant Map', icon: 'bi-geo-alt-fill', route: MENU_ROUTES['map'] }, // /grants/map
    { label: 'Deadline Calendar', icon: 'bi-calendar-check', route: MENU_ROUTES['cal'] }, // /grants/deadline-calendar
    { label: 'Saved Grants', icon: 'bi-bookmark-fill', route: MENU_ROUTES['mg'] }, // /my-grants
    { label: 'Alerts', icon: 'bi-bell-fill', route: MENU_ROUTES['ag'] }, // /alert-grants
    { label: 'Resources', icon: 'bi-book-fill', route: MENU_ROUTES['lib'] }, // /sample-proposals
  ];

  readonly routes = {
    managePlan: MENU_ROUTES['pay'], // /update-payment (membership-plans route tere project me hai hi nahi)
    invoices: MENU_ROUTES['inv'], // /my-invoices
    resources: MENU_ROUTES['lib'], // /sample-proposals
    alerts: MENU_ROUTES['ag'], // /alert-grants
  };

  /* =====================================================
    CALENDAR
    ===================================================== */
  readonly weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  viewDate = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  // Jin dino par grant ka deadline hai (loaded grants se)
  private deadlineKeys = computed(() => {
    const s = new Set<string>();
    for (const g of this.grants()) {
      if (g.deadline) s.add(g.deadline.slice(0, 10));
    }
    return s;
  });

  calCells = computed<CalCell[]>(() => {
    const vd = this.viewDate();
    const y = vd.getFullYear();
    const m = vd.getMonth();
    const first = new Date(y, m, 1).getDay();
    const start = new Date(y, m, 1 - first);
    const keys = this.deadlineKeys();
    const now = new Date();
    const cells: CalCell[] = [];

    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const key = `${d.getFullYear()}-${this.p2(d.getMonth() + 1)}-${this.p2(d.getDate())}`;
      cells.push({
        date: key,
        day: d.getDate(),
        inMonth: d.getMonth() === m,
        isToday:
          d.getDate() === now.getDate() &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear(),
        hasDeadline: keys.has(key),
      });
    }
    return cells;
  });

  shiftMonth(n: number): void {
    const v = this.viewDate();
    this.viewDate.set(new Date(v.getFullYear(), v.getMonth() + n, 1));
  }

  // Calendar me kisi din par click => Deadline Calendar page, ussi date ke saath
  // URL: /grants/deadline-calendar?date=2026-11-30
  openDay(c: CalCell): void {
    this.go(MENU_ROUTES['cal'], { date: c.date });
  }

  private p2(n: number): string {
    return n < 10 ? '0' + n : '' + n;
  }

  /* =====================================================
    LIFECYCLE
    ===================================================== */
  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.loadMore(); // page khulte hi sirf pehla page
    this.loadMembership();
    this.loadCounts();
    this.loadBookmarks(); // kaun si grants pehle se saved hain
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;

    // capture=true: kisi bhi element ka scroll pakadne ke liye
    document.addEventListener('scroll', this.onScroll, true);
    window.addEventListener('resize', this.onResize);

    // Column ki height badle (membership warning aaye, fonts load hon etc.) to sticky dobara calculate
    this.ro = new ResizeObserver(() => this.updateSticky());
    [this.side, this.leftCol].forEach((r) => r && this.ro!.observe(r.nativeElement));
    this.updateSticky();
  }

  ngOnDestroy(): void {
    if (!this.isBrowser) return;
    document.removeEventListener('scroll', this.onScroll, true);
    window.removeEventListener('resize', this.onResize);
    this.ro?.disconnect();
  }

  /* =====================================================
    API: GRANTS LIST (POST ${web}/USGrants/GetUsGrantsPaging)
    Request : { pageIndex, pageSize, memberId:"36", Platform, UserIP, ViewType, searchText, recType, searchType }
    Response: { successCode: 1, item1: [...grants], item2: total }
    ===================================================== */

  // "May 30, 2027" -> "2027-05-30" (date pipe, calendar aur daysLeft isi format par chalte hain)
  private toIso(v: unknown): string {
    const d = new Date(String(v ?? '').trim());
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${this.p2(d.getMonth() + 1)}-${this.p2(d.getDate())}`;
  }

  // Naye API ka grant -> template jis shape ko padhta hai (recIndex, title, deadline, url ...)
  private mapGrant(r: any): GrantsPagingItem {
    return {
      recIndex: r.grantIndex,
      title: r.grantTitle ?? '',
      deadline: this.toIso(r.deadLineDate),
      url: r.friendlyUrltext ?? '',
      description: r.shortIntro ?? '',
      imageUrl: r.grantLogoImage ?? '',
      category: r.grantType ?? '',
      postedDate: r.postDate ?? '',
      grantSize: r.grantSize ?? '',
      donorAgency: r.donorAgency ?? '',
    } as unknown as GrantsPagingItem;
  }

  // Sentinel bottom se PREFETCH_PX ke andar aa gaya to agla page mangwao
  private checkPrefetch(): void {
    if (!this.isBrowser) return;
    const el = this.sentinel?.nativeElement;
    if (!el || this.loading() || !this.hasMore() || this.error()) return;

    const distance = el.getBoundingClientRect().top - window.innerHeight;
    if (distance < this.PREFETCH_PX) this.loadMore();
  }

  loadMore(): void {
    if (this.loading() || !this.hasMore() || this.error()) return;

    // Member id cookie se na mile to API bulane ka fayda nahi
    if (!this.memberId) {
      this.error.set(true);
      return;
    }

    this.loading.set(true);
    const id = this.reqSeq;

    const payload: any = {
      pageIndex: this.pageIndex,
      pageSize: this.pageSize,
      memberId: this.memberId,
      Platform: DASH_PLATFORM,
      UserIP: '',
      ViewType: DASH_VIEW_TYPE,
      searchText: this.searchText,
      recType: 'OP',
      searchType: '-',
    };

    this.api.getUsGrantsPaging(payload).subscribe({
      next: (res: any) => {
        if (id !== this.reqSeq) return; // naya search aa chuka hai, ye response ignore

        if (res?.successCode !== 1) {
          this.loading.set(false);
          this.error.set(true);
          return;
        }

        const list: any[] = res?.item1 ?? [];
        const total = Number(res?.item2) || 0;

        // duplicate na ho (recIndex se check)
        const seen = new Set(this.grants().map((g) => g.recIndex));
        const fresh = list.map((r) => this.mapGrant(r)).filter((g) => !seen.has(g.recIndex));

        this.grants.update((a) => [...a, ...fresh]);
        this.total.set(total);
        this.pageIndex++;

        // Kuch naya nahi aaya, ya page chhota aaya, ya total pura ho gaya = aage data nahi
        this.hasMore.set(
          fresh.length > 0 && list.length >= this.pageSize && this.grants().length < total,
        );
        this.loading.set(false);
        // Yahan se agla page auto-call nahi hota. Sirf scroll / resize par hoga.
      },
      error: (err) => {
        if (id !== this.reqSeq) return;
        console.error('GetUsGrantsPaging error:', err);
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  retry(): void {
    this.error.set(false);
    this.loadMore();
  }

  // Hero ka "Search with AI" button / Enter
  onSearch(): void {
    const q = this.aiQuery.trim();
    this.searchText = q || '-';

    // Filter chip sync: topic match ho to wahi active, warna koi nahi, khali ho to "All"
    this.activeChip.set(q ? (this.topics.includes(q) ? q : '') : 'All');

    this.reqSeq++; // purani requests ko invalid karo
    this.pageIndex = 1;
    this.grants.set([]);
    this.hasMore.set(true);
    this.error.set(false);
    this.loading.set(false);
    this.loadMore();
  }

  // Hero ke "Popular" chips aur grants ke filter chips
  pickTopic(t: string): void {
    this.aiQuery = t === 'All' ? '' : t;
    this.onSearch();
  }

  /* =====================================================
    CARD HELPERS
    ===================================================== */
  daysLeft(g: GrantsPagingItem): number | null {
    if (!g.deadline) return null;
    const ms = new Date(g.deadline).getTime() - new Date().setHours(0, 0, 0, 0);
    return Math.ceil(ms / 86400000);
  }

  deadlineLabel(g: GrantsPagingItem): string {
    const d = this.daysLeft(g);
    if (d === null) return '';
    if (d < 0) return 'Expired';
    if (d === 0) return 'Today';
    if (d <= 7) return d + (d === 1 ? ' day left' : ' days left');
    return '';
  }

  isUrgent(g: GrantsPagingItem): boolean {
    const d = this.daysLeft(g);
    return d !== null && d >= 0 && d <= 7;
  }

  // ---- Card ke extra fields ----
  private pick(g: any, keys: string[]): any {
    for (const k of keys) {
      const v = g?.[k];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return '';
  }

  private fallbackFor(_g: GrantsPagingItem): string {
    return FALLBACK_IMG;
  }

  img(g: GrantsPagingItem): string {
    const raw = String(
      this.pick(g, [
        'imageUrl',
        'image',
        'imagePath',
        'thumbnail',
        'thumbnailUrl',
        'logo',
        'logoUrl',
        'photo',
      ]),
    ).trim();

    return raw || this.fallbackFor(g);
  }
  onImgError(ev: Event, g: GrantsPagingItem): void {
    const el = ev.target as HTMLImageElement;
    console.warn('[IMG FAIL]', { grant: g.recIndex, failedSrc: el.src });
    if (el.src.endsWith(FALLBACK_IMG)) {
      console.error('[IMG FAIL] Default image bhi load nahi hui:', el.src);
      return;
    }
    el.src = this.fallbackFor(g);
  }

  // HTML tags hata ke 2-line description
  desc(g: GrantsPagingItem): string {
    const t = String(
      this.pick(g, ['description', 'shortDescription', 'summary', 'overview', 'synopsis']),
    );
    return t
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  category(g: GrantsPagingItem): string {
    return String(this.pick(g, ['category', 'grantType', 'type'])) || 'Grant';
  }

  location(g: GrantsPagingItem): string {
    return String(this.pick(g, ['location', 'stateName', 'state', 'country'])) || 'United States';
  }

  // "New" badge: field ho to wahi, warna 14 din se nayi grant
  isNew(g: GrantsPagingItem): boolean {
    if (this.pick(g, ['isNew', 'newGrant'])) return true;
    const d = this.pick(g, [
      'postedDate',
      'createdDate',
      'publishedDate',
      'addedDate',
      'dateAdded',
      'publishDate',
    ]);
    if (!d) return false;
    const ms = Date.now() - new Date(d).getTime();
    return !isNaN(ms) && ms >= 0 && ms <= 14 * 86400000;
  }

  clean(t: string): string {
    return (t || '').trim();
  }

  view(g: GrantsPagingItem): void {
    // Expired: grant nahi khulegi, popup dikhao
    if (this.locked()) {
      this.showMemPopup.set(true);
      return;
    }
    this.router.navigate(['/grant', g.url]);
  }

  go(route: string, queryParams?: Record<string, string>): void {
    // Expired: sirf Manage Plan / Invoice jaane do, baaki sab block
    const allowed = [this.routes.managePlan, this.routes.invoices];
    if (this.locked() && !allowed.includes(route)) {
      this.showMemPopup.set(true);
      return;
    }
    this.router
      .navigate([route], { queryParams })
      .then((ok) => {
        if (!ok) console.warn('Navigation nahi hua:', route);
      })
      .catch((err) => console.error('Route nahi mila:', route, err));
  }
}