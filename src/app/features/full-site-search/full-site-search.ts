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
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import { GrantCardData, GrantDetailView, SortKey, SortOption } from '../../../datatype';
import { LATEST_SORT_OPTIONS } from '../../core/mock-data';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { daysBetween, friendlyUrl, mapDetail, todayStr } from '../../core/grant-utils';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { NotiPopupService } from '../../core/notipopup';
import { Table } from '../../layout/table/table';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';

@Component({
  selector: 'app-full-site-search',
  imports: [FormsModule, DatePipe, Table, Pagination, Buttons, CompareButton],
  templateUrl: './full-site-search.html',
  styleUrl: './full-site-search.scss',
})
export class FullSiteSearch implements OnInit {
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private api: Api,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
    private noti: NotiPopupService,
  ) {}

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private destroyRef = inject(DestroyRef);

  // TODO: user ka IP kahin se lena (Latest page jaisa)
  private readonly userIp = '115.247.76.82';
  private memberId = 0;

  private get memberKey(): string {
    return this.auth.getMemberKey();
  }

  sortOptions: SortOption[] = LATEST_SORT_OPTIONS;
  today: string = todayStr();

  /* ---------- SEARCH + LIST STATE ---------- */
  searchText = ''; // input box ki value
  query = ''; // jo search actually chali hai (URL ?q=)
  cards: GrantCardData[] = [];
  pagedCards: GrantCardData[] = [];
  totalItems = 0;
  loading = false;
  error = '';
  sortKey: SortKey = 'newest';
  currentPage = 1;
  pageSize = 10;
  private listSub?: Subscription;

  /* ---------- SELECTION + DETAIL ---------- */
  selectedId: number | string | null = null;
  detailOpen = false;
  detail: GrantDetailView | null = null;
  detailLoading = false;
  detailError = false;
  detailErrMsg = '';
  private detailCache = new Map<number | string, GrantDetailView>();
  private listScroll = 0;

  /* ---------- SAVE / REMOVE ---------- */
  private saving = new Set<number | string>();
  private favoriteIds = new Map<number | string, number>();
  private favKnown = new Map<number | string, boolean>();

  ngOnInit(): void {
    if (!this.isBrowser) return;

    // memberId resolve -> phir URL ke ?q= par har badlav par search
    this.resolveMemberId()
      .pipe(
        switchMap(() => this.route.queryParamMap),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((p) => {
        this.query = (p.get('q') ?? '').trim();
        this.searchText = this.query;
        this.currentPage = 1;
        this.loadGrants();
      });
  }

  private resolveMemberId(): Observable<number> {
    if (this.memberId) return of(this.memberId);

    const fromAuth = this.auth.getMemberId();
    if (fromAuth) {
      this.memberId = fromAuth;
      return of(fromAuth);
    }

    const key = this.memberKey;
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
     SEARCH API (GetUsGrantsPaging)
     Response: { successCode: 1, item1: [...grants], item2: total }
     ===================================================== */
  loadGrants(): void {
    this.listSub?.unsubscribe();
    this.today = todayStr();
    this.error = '';

    // Keyword nahi hai to API call nahi
    if (!this.query) {
      this.cards = [];
      this.pagedCards = [];
      this.totalItems = 0;
      this.selectedId = null;
      this.detail = null;
      this.detailOpen = false;
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    this.listSub = this.api
      .getUsGrantsPaging({
        pageIndex: this.currentPage,
        pageSize: this.pageSize,
        userIp: this.userIp,
        memberId: this.memberKey,
        platform: 'NEW',
        viewType: 'LOCAL',
        searchText: this.query,
        recType: 'OP',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          if (res?.successCode !== 1) {
            this.cards = [];
            this.pagedCards = [];
            this.totalItems = 0;
            this.error = res?.message || 'Could not load results. Please try again.';
            this.loading = false;
            this.cdr.markForCheck();
            return;
          }

          // Naya response: item1 / item2 (purana result / recordCount bhi chalega)
          const body = res?.result && !Array.isArray(res.result) ? res.result : res;
          const list: any[] = body?.item1 ?? (Array.isArray(res?.result) ? res.result : []);

          this.cards = list.map((g) => {
            const card = this.mapToCard(g);
            card.isFav = this.favKnown.get(card.id) ?? this.favoriteIds.has(card.id);
            return card;
          });
          this.sortCards();

          // item2 = total records. Na mile to kam se kam is page ke count tak
          this.totalItems = Number(body?.item2 ?? res?.recordCount) || this.cards.length;
          this.loading = false;

          this.selectedId = this.pagedCards[0]?.id ?? null;
          this.detail = null;
          this.detailOpen = false;

          if (!this.isMobile) this.loadDetail(this.selected);
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Search API error:', err);
          this.cards = [];
          this.pagedCards = [];
          this.totalItems = 0;
          this.selectedId = null;
          this.detail = null;
          this.detailOpen = false;
          this.error = 'Could not load results. Please try again.';
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  // "June 18, 2026" -> "2026-06-18" (galat / "Ongoing" ho to '')
  private toIso(v: unknown): string {
    const d = new Date(`${String(v ?? '').trim()} 12:00:00`);
    if (isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
  }

  // Search API item -> table/card ka GrantCardData
  // Item: grantIndex, grantTitle, postDate, deadLineDate, grantType, grantSize,
  //       donorAgency, grantLogoImage, shortIntro, friendlyUrltext
  private mapToCard(g: any): GrantCardData {
    const types = ['Grant', 'Program', 'Fellowship', 'Scholarship', 'Events', 'Training'];
    const type = String(g.grantType ?? 'Grant').trim() || 'Grant';

    return {
      id: g.grantIndex,
      title: String(g.grantTitle ?? '')
        .replace(/^"+/, '')
        .trim(),
      donor: String(g.donorAgency ?? '').trim() || 'Not Available',
      amount: g.grantSize || 'Not Available',
      state: '',
      category: type,
      deadline: this.toIso(g.deadLineDate),
      posted: this.toIso(g.postDate),
      type: (types.includes(type) ? type : 'Grant') as GrantCardData['type'],
      description: String(g.shortIntro ?? '').trim(),
      image: g.grantLogoImage ?? '',
      url: g.friendlyUrltext ?? '',
      icon: 'bi-geo-alt',
      tone: 'blue',
    };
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
          this.applyFavFromDetail(g, res);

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
              this.detailErrMsg = this.dbg('result missing');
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

  private dbg(msg: string): string {
    return isDevMode() ? msg : '';
  }

  /* =====================================================
     FAVORITE SYNC + SAVE / REMOVE
     ===================================================== */
  isFavKnown(g: GrantCardData): boolean {
    return !this.memberId || this.favKnown.has(g.id);
  }

  private applyFavFromDetail(g: GrantCardData, raw: any): void {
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

    const favId = Number(r.favoriteId ?? r.bookmarkId ?? 0);
    if (r.isFavorite && favId) this.favoriteIds.set(g.id, favId);
    if (!r.isFavorite) this.favoriteIds.delete(g.id);
  }

  toggleSave(g: GrantCardData): void {
    if (this.saving.has(g.id)) return;

    if (!this.isFavKnown(g)) {
      this.noti.info('Please wait, checking saved status...');
      return;
    }

    if (g.isFav) {
      this.removeGrant(g);
    } else {
      this.saveGrant(g);
    }
  }

  private saveGrant(g: GrantCardData): void {
    this.saving.add(g.id);
    g.isFav = true;
    this.cdr.markForCheck();

    this.resolveMemberId()
      .pipe(
        switchMap((memberId) =>
          memberId
            ? this.api.addBookmark({
                memberId,
                bookmarkId: 0,
                referenceId: Number(g.id),
                recordType: 'Funding opportunity',
              })
            : of(null),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          this.saving.delete(g.id);

          if (res === null) {
            g.isFav = false;
            this.showToast('Please log in to save grants.', true);
          } else if (res.successCode === 1) {
            const favId = res.result?.favoriteId;
            if (favId) this.favoriteIds.set(g.id, favId);
            this.favKnown.set(g.id, true);
            this.api.clearCache();
            this.showToast(res.message || 'Saved successfully');
          } else {
            g.isFav = false;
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
    if (!favoriteId) {
      this.showToast('Could not remove this grant. Please refresh the page and try again.', true);
      return;
    }

    this.saving.add(g.id);
    g.isFav = false;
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
            g.isFav = true;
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

  private lastToast = '';
  private lastToastAt = 0;
  private showToast(msg: string, err = false): void {
    const now = Date.now();
    if (msg === this.lastToast && now - this.lastToastAt < 1500) return;
    this.lastToast = msg;
    this.lastToastAt = now;
    if (err) this.noti.error(msg);
    else this.noti.success(msg);
  }

  /* =====================================================
     SORT + SELECTION + DATES
     ===================================================== */
  private sortCards(): void {
    this.pagedCards = [...this.cards].sort((a, b) => {
      switch (this.sortKey) {
        case 'deadline':
          return a.deadline.localeCompare(b.deadline);
        case 'title':
          return a.title.localeCompare(b.title);
        default:
          return (b.posted ?? '').localeCompare(a.posted ?? '');
      }
    });
  }

  get selected(): GrantCardData | null {
    const page = this.pagedCards;
    return page.find((c) => c.id === this.selectedId) ?? page[0] ?? null;
  }

  deadlineOf(g: GrantCardData): string {
    return this.detail ? this.detail.deadline : g.deadline;
  }

  isOngoing(): boolean {
    return !!this.detail?.ongoing;
  }

  isExpired(g: GrantCardData): boolean {
    const d = this.deadlineOf(g);
    return !this.isOngoing() && !!d && d < this.today;
  }

  isClosingSoon(g: GrantCardData): boolean {
    return !this.isOngoing() && daysBetween(this.deadlineOf(g) || this.today, this.today) <= 10;
  }

  private get isMobile(): boolean {
    return (
      this.isBrowser &&
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1000px)').matches
    );
  }

  closeDetail(): void {
    this.detailOpen = false;
    if (this.isBrowser) {
      setTimeout(() => window.scrollTo({ top: this.listScroll }), 0);
    }
  }

  /* =====================================================
     EVENTS
     ===================================================== */
  // Search button / Enter: URL badlo (subscription search chalayegi)
  onSearch(): void {
    const q = this.searchText.trim();
    if (!q) return;
    if (q === this.query) {
      this.currentPage = 1;
      this.loadGrants(); // same keyword: URL nahi badlega, to khud reload
      return;
    }
    this.router.navigate(['/search'], { queryParams: { q } });
  }

  onReset(): void {
    this.searchText = '';
    this.router.navigate(['/search']);
  }

  onSort(v: SortKey): void {
    this.sortKey = v;
    this.sortCards();
  }

  onSelect(g: GrantCardData): void {
    if (this.isMobile) {
      this.onView(g);
      return;
    }
    this.selectedId = g.id;
    this.detailOpen = true;
    this.loadDetail(g);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadGrants();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadGrants();
  }

  onView(g: GrantCardData): void {
    this.router.navigate(['/grant', friendlyUrl(g.url) || g.id]);
  }

  onApply(): void {
    if (this.detail?.linkUrl) {
      window.open(this.detail.linkUrl, '_blank', 'noopener');
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.isMobile && this.selected && !this.detail && !this.detailLoading) {
      this.loadDetail(this.selected);
    }
  }
}