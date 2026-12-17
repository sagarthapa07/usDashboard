import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  PLATFORM_ID,
  inject,
  isDevMode,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CompareButton } from '../../shared/compare-button/compare-button';
import {
  EMPTY,
  Observable,
  Subscription,
  catchError,
  from,
  map,
  mergeMap,
  of,
  switchMap,
  tap,
} from 'rxjs';
import {
  CalCell,
  CalFilter,
  CalSortKey,
  CalSortOption,
  CalViewOption,
  GrantCardData,
  GrantDetailView,
  Urgency,
  ViewMode,
} from '../../../datatype';
import { ActivityService, isoDate, num, oneOf, whole } from '../../core/activity.service';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { MENU_ROUTES } from '../../core/mock-data';
import {
  daysBetween,
  fmt,
  friendlyUrl,
  mapDetail,
  maxAmount,
  parse,
  todayStr,
} from '../../core/grant-utils';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';
import { DatePicker } from '../../shared/date-picker/date-picker';
import { NotiPopupService } from '../../core/notipopup';

// Naye API ko ye platform / viewType chahiye
const API_PLATFORM = 'US-DASHBOARD';
const API_VIEW_TYPE = 'Local';

// Post date ke itne din ke andar ho to "NEW" badge
const NEW_DAYS = 7;
const FALLBACK_IMG = '/png/grant-default.png';

@Component({
  selector: 'app-deadline-calendar',
  imports: [FormsModule, DatePipe, NgTemplateOutlet, Pagination, Buttons, DatePicker, CompareButton],
  templateUrl: './deadline-calendar.html',
  styleUrl: './deadline-calendar.scss',
})
export class DeadlineCalendar implements OnInit {
  constructor(
    private router: Router,
    private api: Api,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
    private noti: NotiPopupService,
  ) {}

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private destroyRef = inject(DestroyRef);
  private activity = inject(ActivityService);
  private route = inject(ActivatedRoute);

  // TODO: user ka IP kahin se lena (production se pehle zaroor badlo)
  private readonly userIp = '115.247.76.82';

  // Cookie se ek baar (ngOnInit me) padhte hain, template ke har change detection me nahi
  private memberId = 0; // numeric id -> list + detail + bookmark API
  private memberKey = ''; // encrypted key (sirf memberId resolve karne ke fallback me kaam aata hai)

  private readonly tones = [
    'blue',
    'red',
    'indigo',
    'gold',
    'pink',
    'slate',
    'green',
    'purple',
    'teal',
    'orange',
  ];

  /* =====================================================
     STATIC DATA
     ===================================================== */
  weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Sort sirf current page ke grants par chalta hai (API ek din ka data deti hai)
  sortOptions: CalSortOption[] = [
    { key: 'newest', label: 'Newest posted' },
    { key: 'funding', label: 'Funding (High to Low)' },
    { key: 'title', label: 'Title: A to Z' },
  ];

  // Order: List, Grid, Calendar
  views: CalViewOption[] = [
    { key: 'list', label: 'List' },
    { key: 'grid', label: 'Grid' },
    { key: 'calendar', label: 'Calendar' },
  ];

  /* =====================================================
     PAGE STATE
     ===================================================== */
  // NOTE: ye draft / applied / selectedDate se pehle declare hona zaroori hai.
  today: string = todayStr();

  draft: CalFilter = { date: this.today };
  applied: CalFilter = { date: this.today };

  // Jis din ke grants dikh rahe hain (calendar me highlight bhi yahi hota hai)
  selectedDate: string = this.today;

  viewMode: ViewMode = 'list'; // default: List
  sortKey: CalSortKey = 'newest';

  // View ke hisaab se default page size: Grid 4 columns hai to 12 (3 poori rows),
  // List / Calendar me 10
  private readonly PAGE_SIZE: Record<ViewMode, number> = { list: 10, grid: 12, calendar: 10 };

  currentPage = 1;
  pageSize = 10; // default view List hai

  // Calendar jo mahina dikha raha hai
  viewYear = parse(this.today).getFullYear();
  viewMonth = parse(this.today).getMonth(); // 0 = Jan

  // monthLabel + cells buildCalendar() me ek baar compute hote hain
  monthLabel = '';
  cells: CalCell[] = [];

  filtersOpen = false; // mobile par filter bar

  /* =====================================================
     LIST STATE
     ===================================================== */
  cards: GrantCardData[] = [];
  pagedCards: GrantCardData[] = [];
  totalItems = 0;
  // true se start, taaki SSR par "No grants" empty state flash na ho
  loading = true;
  error = '';

  // Purani list request cancel karne ke liye
  private listSub?: Subscription;

  /* =====================================================
     SELECTION + DETAIL (List / Calendar view)
     ===================================================== */
  selectedId: number | string | null = null;
  detailOpen = false; // template / CSS me use hota hai
  detail: GrantDetailView | null = null;
  detailLoading = false;
  detailError = false;
  detailErrMsg = ''; // sirf dev build me bharta hai (isDevMode)
  private detailCache = new Map<number | string, GrantDetailView>();
  private listScroll = 0;

  /* =====================================================
     SAVE / REMOVE (BOOKMARK) STATE
     ===================================================== */
  private saving = new Set<number | string>();

  // grant id -> favoriteId. Remove isi se hota hai.
  private favoriteIds = new Map<number | string, number>();

  // Server se pata chali favorite state (id -> true/false)
  private favKnown = new Map<number | string, boolean>();

  // Jin grants ka favorite-state re-fetch chal raha hai
  private refreshing = new Set<number | string>();

  // Grid ki favorite-sync calls (cancel karne ke liye)
  private syncSub?: Subscription;

  /* =====================================================
     CONTINUE WHERE YOU LEFT OFF
     ===================================================== */
  // Dashboard ke "Continue Browsing" se aaye ho to pichli state wapas lagao
  private restore(): void {
    const s = this.activity.resume('calendar', this.route);
    if (!s) return this.openUrlDate();
    const date = isoDate(s['date']) || this.today;
    this.selectedDate = date;
    this.draft = { date };
    this.applied = { date };
    this.viewYear = num(s['year'], 1900, 2200, parse(date).getFullYear());
    this.viewMonth = num(s['month'], 0, 11, parse(date).getMonth());
    this.viewMode = oneOf(s['view'], ['list', 'grid', 'calendar'], 'list');
    this.sortKey = oneOf(s['sortKey'], ['newest', 'funding', 'title'], 'newest');
    this.pageSize = whole(s['pageSize'], this.PAGE_SIZE[this.viewMode], 100);
    this.currentPage = whole(s['page'], 1);
  }

  // Dashboard ke calendar se aaye ho (?date=2027-01-20) to wahi din kholo
  private openUrlDate(): void {
    const date = isoDate(this.route.snapshot.queryParamMap.get('date'));
    if (!date) return;
    this.selectedDate = date;
    this.draft = { date };
    this.applied = { date };
    this.viewYear = parse(date).getFullYear();
    this.viewMonth = parse(date).getMonth();
  }

  private remember(): void {
    const view = this.views.find((v) => v.key === this.viewMode)?.label;
    this.activity.remember('calendar', {
      url: MENU_ROUTES['cal'],
      detail: `${this.monthLabel} · ${view} view`,
      note: parse(this.selectedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      state: {
        date: this.selectedDate,
        year: this.viewYear,
        month: this.viewMonth,
        view: this.viewMode,
        sortKey: this.sortKey,
        page: this.currentPage,
        pageSize: this.pageSize,
      },
    });
  }

  ngOnInit(): void {
    this.restore();
    this.buildCalendar();

    if (this.isBrowser) {
      this.memberKey = this.auth.getMemberKey();

      // memberId pehle resolve hoga, phir list load
      this.resolveMemberId()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.loadGrants());
    }
  }

  /* =====================================================
     MEMBER ID (number) - auth se, nahi mila to cookie key decrypt karke
     ===================================================== */
  private resolveMemberId(): Observable<number> {
    if (this.memberId) return of(this.memberId);

    const fromAuth = this.auth.getMemberId();
    if (fromAuth) {
      this.memberId = fromAuth;
      return of(fromAuth);
    }

    const key = this.memberKey || this.auth.getMemberKey();
    if (!key) return of(0);

    return this.api.decryptData(key).pipe(
      map((res) => Number(res?.data) || 0),
      tap((id) => {
        if (id) this.memberId = id;
      }),
      catchError(() => of(0)),
    );
  }

  /* =====================================================
     NAYE API KA RESPONSE -> CARD
     Response item: grantIndex, grantTitle, postDate, deadLineDate, grantType,
     grantSize, donorAgency, grantLogoImage, shortIntro, friendlyUrltext
     ===================================================== */
  private p2(n: number): string {
    return n < 10 ? '0' + n : '' + n;
  }

  // "December 09, 2026" -> "2026-12-09". Galat ho to ''
  private toIso(v: unknown): string {
    const d = new Date(String(v ?? '').trim());
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${this.p2(d.getMonth() + 1)}-${this.p2(d.getDate())}`;
  }

  private isRecent(iso: string): boolean {
    if (!iso) return false;
    const ms = Date.now() - new Date(iso).getTime();
    return !isNaN(ms) && ms >= 0 && ms <= NEW_DAYS * 86400000;
  }

  // String id se stable colour (har baar same grant ka same colour)
  private toneFor(key: string): string {
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return this.tones[h % this.tones.length];
  }

  // "Title (Texas)" / "Title - Connecticut" se state nikalo, warna USA
  private stateFromTitle(title: string): string {
    const m =
      title.match(/\(([^)]+)\)\s*$/) ??
      title.match(/\s(?:in|-)\s+([A-Z][A-Za-z ]+?)(?:\s+\d{4})?$/);
    return m ? m[1].trim() : 'USA';
  }

  private mapCard(r: any): GrantCardData {
    const posted = this.toIso(r.postDate);
    const title = String(r.grantTitle ?? '').trim();
    const type = String(r.grantType ?? 'Grant').trim() || 'Grant';

    return {
      id: r.grantIndex,
      title,
      url: r.friendlyUrltext ?? '',
      deadline: this.toIso(r.deadLineDate),
      posted,
      donor: String(r.donorAgency ?? '').trim(),
      amount: r.grantSize ?? '',
      type,
      category: type,
      state: this.stateFromTitle(title),
      description: String(r.shortIntro ?? '').trim(),
      image: r.grantLogoImage ?? '',
      isNew: this.isRecent(posted),
      isFav: false,
      icon: 'bi-geo-alt',
      tone: this.toneFor(String(r.grantIndex)),
    } as unknown as GrantCardData;
  }

  /* =====================================================
     LIST API
     Request : { pageIndex, pageSize, memberId:"36", Platform, UserIP, ViewType, dateVal:"20261209" }
     Response: { successCode: 1, result: { item1: [...grants], item2: total } }
     ===================================================== */
  loadGrants(): void {
    this.listSub?.unsubscribe();
    this.syncSub?.unsubscribe();

    this.today = todayStr();
    this.buildCalendar(); // midnight cross ho to "today" highlight sahi rahe
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    const date = this.selectedDate;

    this.listSub = this.resolveMemberId()
      .pipe(
        switchMap((memberId) => {
          const payload: any = {
            pageIndex: this.currentPage,
            pageSize: this.pageSize,
            memberId: memberId ? String(memberId) : '',
            Platform: API_PLATFORM,
            UserIP: this.userIp,
            ViewType: API_VIEW_TYPE,
            dateVal: date.replace(/-/g, ''), // "2026-11-17" -> "20261117"
          };
          return this.api.getCalendarGrants(payload);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res: any) => {
          // Beech me user ne dusra din chun liya to ye response ignore
          if (date !== this.selectedDate) return;

          if (res?.successCode !== 1) {
            this.cards = [];
            this.pagedCards = [];
            this.totalItems = 0;
            this.selectedId = null;
            this.detail = null;
            this.error = res?.message || 'Could not load grants. Please try again.';
            this.loading = false;
            this.cdr.markForCheck();
            return;
          }

          // Is API me data "result" ke andar hai (seedha aaye to wo bhi chalega)
          const body = res?.result ?? res;
          const list: any[] = body?.item1 ?? [];

          this.cards = list.map((r) => {
            const card = this.mapCard(r);
            card.isFav = this.favKnown.get(card.id) ?? this.favoriteIds.has(card.id);
            return card;
          });
          this.sortCards();

          // item2 = total records
          this.totalItems = Number(body?.item2) || 0;
          this.loading = false;

          // Naye page / din par pehli grant select
          this.selectedId = this.pagedCards[0]?.id ?? null;
          this.detail = null;
          this.detailError = false;
          this.detailErrMsg = '';
          this.detailOpen = false;
          if (this.viewMode !== 'grid') {
            // Mobile par detail panel dikhta hi nahi (tap par seedha details page khulta hai),
            // to extra API call mat karo.
            if (!this.isMobile) this.loadDetail(this.selected);
          } else {
            this.syncFavorites(this.cards);
          }

          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Calendar API error:', err);
          if (date !== this.selectedDate) return;
          this.cards = [];
          this.pagedCards = [];
          this.totalItems = 0;
          this.selectedId = null;
          this.detail = null;
          this.error = 'Could not load grants. Please try again.';
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  /* =====================================================
     DETAIL API
     ===================================================== */
  loadDetail(g: GrantCardData | null): void {
    if (!g || !this.isBrowser) return;

    const cached = this.detailCache.get(g.id);
    if (cached) {
      this.detail = cached;
      this.detailLoading = false;
      this.detailError = false;
      this.cdr.markForCheck();
      return;
    }

    const slug = friendlyUrl(g.url);
    if (!slug) {
      this.detail = null;
      this.detailLoading = false;
      this.detailError = true;
      this.detailErrMsg = this.dbg('friendlyURL empty');
      this.cdr.markForCheck();
      return;
    }

    this.detail = null;
    this.detailLoading = true;
    this.detailError = false;
    this.detailErrMsg = '';
    this.cdr.markForCheck();

    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          // Favorite state hamesha apply karo
          this.applyFavFromDetail(g, res);

          // Beech me user ne dusri grant select kar li to ye response ignore
          if (this.selected?.id !== g.id) {
            this.cdr.markForCheck();
            return;
          }

          try {
            const wrapped = res?.result ? res : res?.grantTitle ? { result: res } : res;
            const view = mapDetail(wrapped);
            if (view) {
              this.detailCache.set(g.id, view);
              this.detail = view;
              this.detailError = false;
            } else {
              this.detailError = true;
              this.detailErrMsg = this.dbg(
                'result missing: keys = ' + Object.keys(res ?? {}).join(', '),
              );
            }
          } catch (e: any) {
            console.error('mapDetail crashed:', e);
            this.detailError = true;
            this.detailErrMsg = this.dbg('mapDetail crash: ' + (e?.message ?? e));
          }

          this.detailLoading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Detail API error:', err);
          if (this.selected?.id !== g.id) return;
          this.detailError = true;
          this.detailErrMsg = this.dbg(`HTTP ${err?.status} ${err?.message ?? ''}`);
          this.detailLoading = false;
          this.cdr.markForCheck();
        },
      });
  }

  retryDetail(): void {
    this.loadDetail(this.selected);
  }

  // Debug text sirf dev build me user ko dikhta hai
  private dbg(msg: string): string {
    return isDevMode() ? msg : '';
  }

  /* =====================================================
     FAVORITE SYNC (detail API ke "isFavorite" se)
     ===================================================== */
  // Logged-out user (memberId nahi) ko block nahi karte.
  isFavKnown(g: GrantCardData): boolean {
    return !this.memberId || this.favKnown.has(g.id);
  }

  private applyFavFromDetail(g: GrantCardData, raw: any): void {
    // Save/remove chal raha hai: optimistic UI ko mat chhedo
    if (this.saving.has(g.id)) return;

    const known = this.favKnown.get(g.id);
    if (known !== undefined) {
      g.isFav = known;
      return;
    }

    const r = raw?.result ?? raw;
    if (!r || typeof r.isFavorite !== 'boolean') return;

    g.isFav = r.isFavorite;
    this.favKnown.set(g.id, r.isFavorite);

    // ⚠️ favoriteId ka field naam apne real response ke hisaab se confirm karo
    const favId = Number(r.favoriteId ?? r.bookmarkId ?? 0);
    if (r.isFavorite && favId) this.favoriteIds.set(g.id, favId);
    if (!r.isFavorite) this.favoriteIds.delete(g.id);
  }

  // Grid ke cards ki favorite state. Har grant ke liye ek baar, max 4 parallel calls.
  private syncFavorites(list: GrantCardData[]): void {
    this.syncSub?.unsubscribe();
    if (!this.isBrowser || !this.memberId) return;

    const pending = list.filter((g) => !this.favKnown.has(g.id) && !!friendlyUrl(g.url));
    if (!pending.length) return;

    this.syncSub = from(pending)
      .pipe(
        mergeMap(
          (g) =>
            this.api
              .getUsGrantDetail({
                friendlyURL: friendlyUrl(g.url),
                memberId: this.memberId,
                referenceId: 0,
              })
              .pipe(
                map((res) => ({ g, res })),
                catchError(() => EMPTY), // fail ho to click par refreshFav() dobara try karega
              ),
          4,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ g, res }) => {
        this.applyFavFromDetail(g, res);
        this.cdr.markForCheck();
      });
  }

  // Favorite state pata nahi ho (detail API fail hui thi) to click par dobara fetch
  private refreshFav(g: GrantCardData): void {
    if (this.refreshing.has(g.id)) return;
    const slug = friendlyUrl(g.url);
    if (!slug) {
      this.noti.error('Could not check saved status. Please refresh the page.');
      return;
    }

    this.refreshing.add(g.id);
    this.noti.info('Checking saved status, please try again...');

    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.refreshing.delete(g.id);
          this.applyFavFromDetail(g, res);
          this.cdr.markForCheck();
        },
        error: () => {
          this.refreshing.delete(g.id);
          this.noti.error('Could not check saved status. Please refresh the page.');
        },
      });
  }

  /* =====================================================
     SAVE / REMOVE (BOOKMARK) API
     ===================================================== */
  // Grid view ka heart
  toggleFav(g: GrantCardData, event: Event): void {
    event.stopPropagation();
    this.toggleBookmark(g);
  }

  // Details panel ka Save button
  toggleSave(g: GrantCardData): void {
    this.toggleBookmark(g);
  }

  private toggleBookmark(g: GrantCardData): void {
    if (this.saving.has(g.id)) return; // request chal rahi hai

    // Server se state pata nahi: already-saved grant dobara save na ho jaye
    if (!this.isFavKnown(g)) {
      this.refreshFav(g);
      return;
    }

    if (g.isFav) {
      this.removeGrant(g);
    } else {
      this.saveGrant(g);
    }
  }

  private saveGrant(g: GrantCardData): void {
    if (this.saving.has(g.id)) return;

    this.saving.add(g.id);
    g.isFav = true; // turant UI me saved dikhao
    this.cdr.markForCheck();

    this.resolveMemberId()
      .pipe(
        switchMap((memberId) =>
          memberId
            ? this.api.addBookmark({
                memberId,
                bookmarkId: 0,
                referenceId: Number(g.id), // g.id = grantIndex
                recordType: 'Funding opportunity',
              })
            : of(null),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          this.saving.delete(g.id);

          // null = memberId mila hi nahi (user logged in nahi hai)
          if (res === null) {
            g.isFav = false;
            this.showToast('Please log in to save grants.', true);
          } else if (res.successCode === 1) {
            const favId = res.result?.favoriteId;
            if (favId) this.favoriteIds.set(g.id, favId);
            this.favKnown.set(g.id, true);
            this.api.clearCache(); // details page par purana isFavorite na dikhe
            this.showToast(res.message || 'Saved successfully');
          } else {
            g.isFav = false; // server ne mana kiya to wapas
            this.showToast(res.message || 'Could not save this grant. Please try again.', true);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Bookmark add error:', err);
          this.saving.delete(g.id);
          g.isFav = false;
          this.showToast('Could not save this grant. Please try again.', true);
          this.cdr.markForCheck();
        },
      });
  }

  private removeGrant(g: GrantCardData): void {
    const favoriteId = this.favoriteIds.get(g.id);

    // favoriteId nahi mili (save response me nahi aayi thi) to detail API se uthao, phir remove
    if (!favoriteId) {
      this.resolveFavoriteIdThenRemove(g);
      return;
    }

    this.saving.add(g.id);
    g.isFav = false; // turant UI se hatao
    this.cdr.markForCheck();

    this.api
      .removeBookmark({
        bookmarkId: favoriteId,
        referenceId: Number(g.id),
        memberId: this.memberId,
        recordType: 'Funding opportunity',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.delete(g.id);

          if (res?.successCode === 1) {
            this.favoriteIds.delete(g.id);
            this.favKnown.set(g.id, false);
            this.api.clearCache();
            this.showToast(res.message || 'Removed successfully');
          } else {
            g.isFav = true; // server ne mana kiya to wapas saved
            this.showToast(res?.message || 'Could not remove this grant. Please try again.', true);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Bookmark remove error:', err);
          this.saving.delete(g.id);
          g.isFav = true;
          this.showToast('Could not remove this grant. Please try again.', true);
          this.cdr.markForCheck();
        },
      });
  }

  // favoriteId detail API se lao, mile to remove chalao (sirf ek baar try, loop nahi)
  private resolveFavoriteIdThenRemove(g: GrantCardData): void {
    const slug = friendlyUrl(g.url);
    if (!slug || this.refreshing.has(g.id)) {
      this.showToast('Could not remove this grant. Please refresh the page and try again.', true);
      return;
    }

    this.refreshing.add(g.id);
    this.api
      .getUsGrantDetail({ friendlyURL: slug, memberId: this.memberId, referenceId: 0 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          this.refreshing.delete(g.id);
          const r = res?.result ?? res;
          const favId = Number(r?.favoriteId ?? r?.bookmarkId ?? 0);
          if (favId) {
            this.favoriteIds.set(g.id, favId);
            this.removeGrant(g);
          } else {
            console.error('favoriteId missing for grant', g.id);
            this.showToast(
              'Could not remove this grant. Please refresh the page and try again.',
              true,
            );
          }
        },
        error: () => {
          this.refreshing.delete(g.id);
          this.showToast('Could not remove this grant. Please try again.', true);
        },
      });
  }

  // Right side notification popup (<app-noti-popup /> app.html me ek baar lagana hai).
  // Same toast 1.5 sec ke andar dobara na dikhe.
  private lastToast = '';
  private lastToastAt = 0;
  private showToast(msg: string, err = false): void {
    const now = Date.now();
    if (msg === this.lastToast && now - this.lastToastAt < 1500) return;
    this.lastToast = msg;
    this.lastToastAt = now;

    if (err) {
      this.noti.error(msg);
    } else {
      this.noti.success(msg);
    }
  }

  /* =====================================================
     DATE / URGENCY HELPERS
     ===================================================== */
  daysLeft(g: GrantCardData): number {
    return daysBetween(g.deadline || this.today, this.today);
  }

  // Past date par neutral (u3). Baaki: 7 din tak red, 15 din tak orange, baaki blue
  urgency(g: GrantCardData): Urgency {
    const d = this.daysLeft(g);
    if (d < 0) return 'u3';
    return d <= 7 ? 'u1' : d <= 15 ? 'u2' : 'u3';
  }

  // Past date par "Closed", aaj "Today"
  leftLabel(g: GrantCardData): string {
    const d = this.daysLeft(g);
    if (d < 0) return 'Closed';
    if (d === 0) return 'Today';
    return d === 1 ? '1 day left' : `${d} days left`;
  }

  // Detail ke hisaab se deadline (ongoing ho to '')
  deadlineOf(g: GrantCardData): string {
    return this.detail ? this.detail.deadline : g.deadline;
  }

  isOngoing(): boolean {
    return !!this.detail?.ongoing;
  }

  // urgency ke red rule (<= 7 din) ke saath same, aur past date par false
  isClosingSoon(g: GrantCardData): boolean {
    if (this.isOngoing()) return false;
    const d = daysBetween(this.deadlineOf(g) || this.today, this.today);
    return d >= 0 && d <= 7;
  }

  /* =====================================================
     SORT + SELECTION
     ===================================================== */
  private sortCards(): void {
    this.pagedCards = [...this.cards].sort((a, b) => {
      switch (this.sortKey) {
        case 'funding':
          return maxAmount(b.amount) - maxAmount(a.amount);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return (Date.parse(b.posted ?? '') || 0) - (Date.parse(a.posted ?? '') || 0);
      }
    });
  }

  get selected(): GrantCardData | null {
    const page = this.pagedCards;
    return page.find((c) => c.id === this.selectedId) ?? page[0] ?? null;
  }

  get activeFilterCount(): number {
    return this.applied.date && this.applied.date !== this.today ? 1 : 0;
  }

  /* =====================================================
     CALENDAR
     ===================================================== */
  // monthLabel + cells ek baar compute (mahina / today badalne par), har CD me nahi
  private buildCalendar(): void {
    this.monthLabel = new Date(this.viewYear, this.viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const today = this.today;
    const offset = new Date(this.viewYear, this.viewMonth, 1).getDay();
    const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
    const out: CalCell[] = [];

    for (let i = 0; i < offset; i++) {
      out.push({ date: '', day: null, isToday: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const date = fmt(new Date(this.viewYear, this.viewMonth, d));
      out.push({ date, day: d, isToday: date === today });
    }
    this.cells = out;
  }

  prevMonth(): void {
    this.shiftMonth(-1);
  }

  nextMonth(): void {
    this.shiftMonth(1);
  }

  private shiftMonth(by: number): void {
    const d = new Date(this.viewYear, this.viewMonth + by, 1);
    this.viewYear = d.getFullYear();
    this.viewMonth = d.getMonth();
    this.buildCalendar();
    this.remember();
  }

  goToday(): void {
    this.pickDate(todayStr());
  }

  // Calendar me din par click -> us din ki API
  selectDay(cell: CalCell): void {
    if (!cell.day || cell.date === this.selectedDate) return;
    this.pickDate(cell.date);

    setTimeout(() =>
      document.getElementById('dc-day')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }

  // Ek jagah se date badalne ka kaam: state sync + API
  private pickDate(date: string): void {
    this.selectedDate = date;
    this.draft = { date };
    this.applied = { date };

    const d = parse(date);
    this.viewYear = d.getFullYear();
    this.viewMonth = d.getMonth();
    this.buildCalendar();

    this.currentPage = 1;
    this.loadGrants();
    this.remember();
  }

  /* =====================================================
     MOBILE helpers
     ===================================================== */
  // Mobile/tablet: agar detail panel hidden hai ya list ke neeche aa gaya hai (side-by-side nahi),
  // to mobile maano. Is tarah .scss ka breakpoint kuch bhi ho, ye sahi chalega.
  private get isMobile(): boolean {
    if (!this.isBrowser || typeof window === 'undefined') return false;

    const list = document.querySelector('app-deadline-calendar .dc-list') as HTMLElement | null;
    const aside = document.querySelector('app-deadline-calendar .dc-detail') as HTMLElement | null;

    if (list && aside) {
      const l = list.getBoundingClientRect();
      const d = aside.getBoundingClientRect();
      const hidden = d.width === 0 || d.height === 0; // display: none
      const sideBySide = d.left >= l.right - 1; // desktop: panel list ke right me
      return hidden || !sideBySide;
    }

    // Panel abhi render nahi hua (jaise list load hote waqt): width se andaza
    return window.matchMedia('(max-width: 1000px)').matches;
  }

  toggleFilters(): void {
    this.filtersOpen = !this.filtersOpen;
  }

  closeDetail(): void {
    this.detailOpen = false;
    setTimeout(() => window.scrollTo({ top: this.listScroll }), 0);
  }

  /* =====================================================
     EVENTS
     ===================================================== */
  setView(v: ViewMode): void {
    this.viewMode = v;
    this.detailOpen = false;

    // View badalne par us view ka page size lagao (Grid = 12, List / Calendar = 10)
    const size = this.PAGE_SIZE[v];
    if (size !== this.pageSize) {
      this.pageSize = size;
      this.currentPage = 1;
      this.loadGrants(); // load hone ke baad detail / favorite sync apne aap hota hai
      this.remember();
      return;
    }
    this.remember();

    if (v === 'grid') {
      // Grid me heart ki sahi state chahiye
      this.syncFavorites(this.cards);
    } else if (!this.detail && !this.isMobile) {
      // List / Calendar view me detail panel chahiye (mobile par tap se seedha details page khulta hai)
      this.loadDetail(this.selected);
    }
  }

  onSearch(): void {
    this.filtersOpen = false;
    this.pickDate(this.draft.date || todayStr());
  }

  onReset(): void {
    this.pickDate(todayStr());
    this.activity.forget('calendar');
  }

  onAdvanced(): void {
    console.log('Advanced Search'); // TODO: advanced search page ka route
  }

  onSort(v: CalSortKey): void {
    this.sortKey = v;
    this.sortCards();
    this.remember();
  }

  // List / Calendar view: row click
  onSelect(g: GrantCardData): void {
    // Mobile: preview/detail panel nahi, seedha full details page
    if (this.isMobile) {
      this.onView(g);
      return;
    }

    // Desktop: pehle jaisa right side preview panel
    this.selectedId = g.id;
    this.loadDetail(g);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadGrants();
    this.remember();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadGrants();
    this.remember();
  }

  imageSrc(g: GrantCardData): string {
    const raw = String(g?.image ?? '').trim();
    const bad = !raw || ['null', 'undefined'].includes(raw.toLowerCase());
    return bad ? FALLBACK_IMG : raw;
  }
  // Image load fail ho to icon fallback dikhega
  onImgError(ev: Event): void {
    const el = ev.target as HTMLImageElement;
    if (el.dataset['fallback'] === '1') return;
    el.dataset['fallback'] = '1';
    el.src = FALLBACK_IMG;
  }

  // Full details page (Grid card click, "View Full Details" button, aur mobile par row tap)
  onView(g: GrantCardData): void {
    this.router.navigate(['/grant', friendlyUrl(g.url) || g.id]);
  }

  onApply(): void {
    if (this.detail?.linkUrl) {
      window.open(this.detail.linkUrl, '_blank', 'noopener');
    }
  }

  // Mobile se desktop size par aane par selected grant ki detail load karo
  @HostListener('window:resize')
  onResize(): void {
    if (
      !this.isMobile &&
      this.viewMode !== 'grid' &&
      this.selected &&
      !this.detail &&
      !this.detailLoading
    ) {
      this.loadDetail(this.selected);
    }
  }
}
