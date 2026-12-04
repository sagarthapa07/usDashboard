import {
  AfterViewInit,
  Component,
  ElementRef,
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
import { Observable } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { NotiPopupService, NotiType } from '../../core/notipopup';
import {
  AddBookmarkRequest,
  GrantsPagingItem,
  RegisteredMember,
  RemoveBookmarkRequest,
} from '../../../datatype';
import { MENU_ROUTES } from '../../core/mock-data';

interface CalCell {
  date: string; // 'yyyy-mm-dd' (Deadline Calendar page ko ye bheja jata hai)
  day: number;
  inMonth: boolean;
  isToday: boolean;
  hasDeadline: boolean;
}

// Membership card ka poora data (API ke member se banta hai)
interface MembershipView {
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

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit, AfterViewInit, OnDestroy {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  private noti = inject(NotiPopupService);
  private host = inject(ElementRef<HTMLElement>);

  /* =====================================================
    ENDLESS GRANTS LIST
    - Sentinel screen se PREFETCH_PX door ho tab hi agla page mangwa lo.
    - Page load par sirf EK baar API chalti hai. Agla page sirf scroll / resize par.
    ===================================================== */
  readonly pageSize = 20;
  private readonly PREFETCH_PX = 600;

  // TODO: baad me ye Auth cookie se lena (abhi static)
  private memberId = 'q4kvSpcHhvH7Ldy5EfUsZA||';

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
    - Click par button turant toggle (optimistic).
    - API fail ho to wapas purani state + error popup.
    - Request chal rahi ho to usi grant par dobara click ignore.
    ===================================================== */
  favIds = signal<Set<number>>(new Set());
  private busyIds = new Set<number>();

  toggleFav(g: GrantsPagingItem): void {
    const id = g.recIndex;
    if (this.busyIds.has(id)) return;

    const wasSaved = this.favIds().has(id);
    const title = this.short(this.clean(g.title));
    const payload = this.bookmarkPayload(g);

    this.setFav(id, !wasSaved); // turant UI update
    this.busyIds.add(id);

    const req$: Observable<any> = wasSaved
      ? this.api.removeBookmark(payload as RemoveBookmarkRequest)
      : this.api.addBookmark(payload as AddBookmarkRequest);

    req$.subscribe({
      next: (res: any) => {
        this.busyIds.delete(id);

        if (this.isFailed(res)) {
          this.setFav(id, wasSaved); // wapas purani state
          this.notify(
            'error',
            wasSaved ? 'Could not remove' : 'Could not save',
            res?.message || 'Something went wrong. Please try again.',
          );
          return;
        }

        if (wasSaved) {
          this.notify('info', 'Removed', `"${title}" removed from your saved grants.`);
        } else {
          this.notify('success', 'Saved', `"${title}" added to your saved grants.`);
        }
      },
      error: () => {
        this.busyIds.delete(id);
        this.setFav(id, wasSaved); // wapas purani state
        this.notify(
          'error',
          wasSaved ? 'Could not remove' : 'Could not save',
          'Network problem. Please try again.',
        );
      },
    });
  }

  private setFav(id: number, saved: boolean): void {
    const s = new Set(this.favIds());
    if (saved) s.add(id);
    else s.delete(id);
    this.favIds.set(s);
  }

  // TODO: AddBookmarkRequest / RemoveBookmarkRequest ke fields jaise datatype.ts me hain
  // waise yaha badal lena (abhi andaaze se).
  private bookmarkPayload(g: GrantsPagingItem): any {
    return {
      memberId: this.memberId,
      recIndex: g.recIndex,
      recType: 'OP',
    };
  }

  // Response me status 0 / success:false jaisa saaf fail ho tabhi error maano
  private isFailed(res: any): boolean {
    return res?.status === 0 || res?.successCode === 0 || res?.success === false;
  }

  // Popup dikhana (NotiPopupService ke methods: success / error / info / warning)
  private notify(type: NotiType, title: string, message: string): void {
    this.noti[type](title, message);
  }

  // Lamba title popup me kaat do
  private short(t: string, max = 60): string {
    return t.length > max ? t.slice(0, max - 1) + '…' : t;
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
    MEMBERSHIP (API: GET ${environment.core}/Member/GetMemberByEmail?email=..)
    - plan name  : seletectedPlan
    - expiry     : expiryDate / extendedExpiryDate me se jo baad ki ho
    - status     : memberStatus ("Active" ...)
    - bar        : 1 saal ke plan me se kitna time bacha
    ===================================================== */
  membership = signal<MembershipView | null>(null);
  membershipLoading = signal(true);

  private loadMembership(): void {
    const email = this.auth.getMember()?.email || this.auth.getUser()?.email || '';
    if (!email) {
      this.membershipLoading.set(false);
      return;
    }

    this.membershipLoading.set(true);

    // Response: { status: 1, member: {...} }
    this.api.getMemberProfileByEmail(email).subscribe({
      next: (res) => {
        const m = res?.member;
        this.membership.set(res?.status === 1 && m ? this.buildMembership(m) : null);
        this.membershipLoading.set(false);
      },
      error: (err) => {
        console.error('GetMemberByEmail error:', err);
        this.membership.set(null);
        this.membershipLoading.set(false);
      },
    });
  }

  // "2026-12-13T00:00:00" -> Date (aadhi raat, local time). Galat ho to null.
  private parseDate(v: unknown): Date | null {
    const s = String(v ?? '').trim();
    if (!s) return null;
    const d = new Date(s);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  private buildMembership(m: RegisteredMember): MembershipView | null {
    // Extended expiry ho to wo (jo bhi baad ki date ho)
    const dates = [this.parseDate(m.expiryDate), this.parseDate(m['extendedExpiryDate'])].filter(
      (d): d is Date => !!d,
    );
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
    const full = String(m.seletectedPlan ?? '').trim();
    const cut = full.indexOf(' - ');
    const plan = (cut > -1 ? full.slice(0, cut) : full) || 'Membership';
    const note = cut > -1 ? full.slice(cut + 3).trim() : '';

    const status = String(m.memberStatus ?? '')
      .trim()
      .toLowerCase();
    const expired = daysLeft < 0;
    const active = status === 'active' && !expired;

    return {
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
    DUMMY DATA (jab API aaye tab replace karna)
    ===================================================== */
  today = new Date();

  // Today at a Glance: har tile click par apne page par jata hai (route = MENU_ROUTES se)
  glance = [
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
      value: 4,
      icon: 'bi-bookmark',
      tone: 'green',
      route: MENU_ROUTES['mg'], // /my-grants  (favorites chahiye to MENU_ROUTES['fav'])
    },
    {
      label: 'New alerts',
      value: 3,
      icon: 'bi-bell',
      tone: 'orange',
      route: MENU_ROUTES['ag'], // /alert-grants
    },
  ];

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
    API
    ===================================================== */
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

    this.loading.set(true);
    const id = this.reqSeq;

    this.api
      .getUsGrantsPaging({
        pageIndex: this.pageIndex,
        pageSize: this.pageSize,
        userIp: '',
        memberId: this.memberId,
        platform: 'NEW',
        viewType: 'LOCAL',
        searchText: this.searchText,
        recType: 'OP',
      })
      .subscribe({
        next: (res) => {
          if (id !== this.reqSeq) return; // naya search aa chuka hai, ye response ignore

          const list = res?.result ?? [];
          const total = res?.recordCount ?? 0;

          // duplicate na ho (recIndex se check)
          const seen = new Set(this.grants().map((g) => g.recIndex));
          const fresh = list.filter((g) => !seen.has(g.recIndex));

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
        error: () => {
          if (id !== this.reqSeq) return;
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
  // NOTE: GrantsPagingItem me field ke naam alag ho to sirf neeche ki keys list badal dena.
  private pick(g: any, keys: string[]): any {
    for (const k of keys) {
      const v = g?.[k];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return '';
  }

  img(g: GrantsPagingItem): string {
    return String(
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
    );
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

  onImgError(ev: Event): void {
    (ev.target as HTMLImageElement).style.display = 'none';
  }

  view(g: GrantsPagingItem): void {
    this.router.navigate(['/grant', g.url]);
  }

  go(route: string, queryParams?: Record<string, string>): void {
    this.router
      .navigate([route], { queryParams })
      .then((ok) => {
        if (!ok) console.warn('Navigation nahi hua:', route);
      })
      .catch((err) => console.error('Route nahi mila:', route, err));
  }
}