import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  PLATFORM_ID,
  inject,
  isDevMode,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { Observable, Subscription, catchError, map, of, tap } from 'rxjs';
import {
  DropdownItem,
  GrantCardData,
  GrantDetailView,
  InsularAreaGrantsRequest,
  SortKey,
  SortOption,
} from '../../../datatype';
import { LATEST_SORT_OPTIONS } from '../../core/mock-data';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { daysBetween, friendlyUrl, mapDetail, todayStr } from '../../core/grant-utils';
import { NotiPopupService } from '../../core/notipopup';
import { Table } from '../../layout/table/table';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';

interface InsularFilter {
  areas: DropdownItem[];
}

/* ===== InsularArea/GetInsularAreas (POST) response (is file ke liye local types) ===== */
interface ApiGrantItem {
  grantIndex: number;
  grantTitle: string;
  postDate: string; // "July 19, 2024"
  deadLineDate: string; // "July 12, 2027"
  grantType: string;
  grantSize: string;
  donorAgency: string;
  grantLogoImage?: string;
  shortIntro?: string;
  friendlyUrltext: string;
  wpIndex?: number;
}

interface ApiGrantsResponse {
  status: number;
  message: string;
  successCode: number;
  result?: { item1: ApiGrantItem[]; item2: number };
}

// "July 19, 2024" -> "2024-07-19"
function toIso(s?: string): string {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function cleanText(s?: string): string {
  return (s ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapApiGrant(g: ApiGrantItem): GrantCardData {
  const posted = toIso(g.postDate);
  const ageDays = posted ? (Date.now() - new Date(posted).getTime()) / 86400000 : 999;

  return {
    id: g.grantIndex,
    title: cleanText(g.grantTitle),
    donor: cleanText(g.donorAgency),
    amount: g.grantSize || 'Not Available',
    state: '',
    category: g.grantType || 'Grant',
    deadline: toIso(g.deadLineDate),
    posted,
    type: g.grantType as GrantCardData['type'],
    description: cleanText(g.shortIntro),
    isNew: ageDays <= 7,
    icon: 'bi-globe-americas',
    tone: 'orange',
    isFav: false,
    image: g.grantLogoImage,
    url: (g.friendlyUrltext ?? '').trim(),
  };
}

@Component({
  selector: 'app-grant-insular-area',
  imports: [FormsModule, DatePipe, Table, Pagination, Buttons, CompareButton],
  templateUrl: './grant-insular-area.html',
  styleUrl: './grant-insular-area.scss',
})
export class GrantInsularArea implements OnInit {
  constructor(
    private router: Router,
    private api: Api,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
    private noti: NotiPopupService,
    private host: ElementRef<HTMLElement>,
  ) {}

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private destroyRef = inject(DestroyRef);

  // TODO: user ka IP kahin se lena
  private readonly userIp = '115.247.76.82';

  private memberId = 0;

  private get memberKey(): string {
    return this.auth.getMemberKey();
  }

  sortOptions: SortOption[] = LATEST_SORT_OPTIONS;
  today: string = todayStr();

  /* =====================================================
     LIST STATE
     ===================================================== */
  cards: GrantCardData[] = [];
  pagedCards: GrantCardData[] = [];
  totalItems = 0;
  loading = false;
  error = '';
  private listSub?: Subscription;

  /* =====================================================
     FILTERS
     ===================================================== */
  draft: InsularFilter = { areas: [] };
  applied: InsularFilter = { areas: [] };
  sortKey: SortKey = 'newest';
  currentPage = 1;
  pageSize = 10;
  filtersOpen = false;

  /* =====================================================
     INSULAR AREA DROPDOWN
     ===================================================== */
  areas: DropdownItem[] = [];
  areaOpen = false;
  areaSearch = '';
  areasLoading = false;
  areasError = '';
  private areaSub?: Subscription;

  /* =====================================================
     SELECTION + DETAIL
     ===================================================== */
  selectedId: number | string | null = null;
  detailOpen = false;
  detail: GrantDetailView | null = null;
  detailLoading = false;
  detailError = false;
  detailErrMsg = '';
  private detailCache = new Map<number | string, GrantDetailView>();
  private listScroll = 0;

  /* =====================================================
     SAVE / REMOVE (BOOKMARK) STATE
     ===================================================== */
  private saving = new Set<number | string>();
  private favoriteIds = new Map<number | string, number>();
  private favKnown = new Map<number | string, boolean>();

  ngOnInit(): void {
    if (!this.isBrowser) return;

    this.loadAreas();

    // Pehle numeric memberId resolve hogi, phir list load (warna payload me memberId "0" jaata)
    this.resolveMemberId()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadGrants());
  }

  // memberId number nahi mila to cookie ki encrypted key ko decrypt karke nikaalo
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
     INSULAR AREAS API (GET, payload nahi jaata)
     ===================================================== */
  loadAreas(): void {
    this.areaSub?.unsubscribe();
    this.areasLoading = true;
    this.areasError = '';
    this.cdr.markForCheck();

    this.areaSub = this.api
      .getInsularAreas()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.areas = (res?.result ?? []) as DropdownItem[];
          this.areasLoading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Insular areas API error:', err);
          this.areas = [];
          this.areasError = 'Could not load insular areas.';
          this.areasLoading = false;
          this.cdr.markForCheck();
        },
      });
  }

  get areaLabel(): string {
    const n = this.draft.areas.length;
    if (!n) return 'All insular areas';
    if (n === 1) return this.draft.areas[0].name;
    return `${n} insular areas selected`;
  }

  get filteredAreas(): DropdownItem[] {
    const q = this.areaSearch.trim().toLowerCase();
    return q ? this.areas.filter((a) => a.name.toLowerCase().includes(q)) : this.areas;
  }

  toggleArea(): void {
    this.areaOpen = !this.areaOpen;
  }

  isAreaSelected(a: DropdownItem): boolean {
    return this.draft.areas.some((x) => x.id === a.id);
  }

  toggleAreaItem(a: DropdownItem): void {
    this.draft.areas = this.isAreaSelected(a)
      ? this.draft.areas.filter((x) => x.id !== a.id)
      : [...this.draft.areas, a];
  }

  clearAreas(): void {
    this.draft.areas = [];
  }

  // Dropdown ke bahar click par band
  @HostListener('document:click', ['$event'])
  onDocClick(e: Event): void {
    if (!this.areaOpen) return;
    const el = this.host.nativeElement.querySelector('.ia-area');
    if (el && !el.contains(e.target as Node)) {
      this.areaOpen = false;
      this.cdr.markForCheck();
    }
  }

  /* =====================================================
     LIST API  ->  POST /InsularArea/GetInsularAreas
     Response: { successCode, result: { item1: [...], item2: total } }
     ===================================================== */
  loadGrants(): void {
    this.listSub?.unsubscribe();

    const f = this.applied;
    this.today = todayStr();
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    // Sample ke hisaab se: numeric memberId, US-DASHBOARD, Local, areas = naam ki list
    const payload = {
      pageIndex: this.currentPage,
      pageSize: this.pageSize,
      userIp: this.userIp,
      memberId: String(this.memberId),
      platform: 'US-DASHBOARD',
      viewType: 'Local',
      areas: f.areas.map((a) => a.name),
    } as unknown as InsularAreaGrantsRequest;

    this.listSub = this.api
      .getGrantsByInsularAreas(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (raw) => {
          const res = raw as unknown as ApiGrantsResponse;

          if (res?.successCode !== 1 || !res.result) {
            this.cards = [];
            this.pagedCards = [];
            this.totalItems = 0;
            this.selectedId = null;
            this.detail = null;
            this.detailOpen = false;
            this.error = res?.message || 'Could not load grants. Please try again.';
            this.loading = false;
            this.cdr.markForCheck();
            return;
          }

          this.cards = (res.result.item1 ?? []).map((g) => {
            const card = mapApiGrant(g);
            card.isFav = this.favKnown.get(card.id) ?? this.favoriteIds.has(card.id);
            return card;
          });
          this.sortCards();

          // item2 = total records
          this.totalItems = Number(res.result.item2) || this.cards.length;

          this.loading = false;

          this.selectedId = this.pagedCards[0]?.id ?? null;
          this.detail = null;
          this.detailOpen = false;

          if (!this.isMobile) {
            this.loadDetail(this.selected);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Insular area list API error:', err);
          this.cards = [];
          this.pagedCards = [];
          this.totalItems = 0;
          this.selectedId = null;
          this.detail = null;
          this.detailOpen = false;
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

  private dbg(msg: string): string {
    return isDevMode() ? msg : '';
  }

  /* =====================================================
     FAVORITE SYNC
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

  /* =====================================================
     SAVE / REMOVE (BOOKMARK)
     ===================================================== */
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
    // memberId ek baar ngOnInit me 0 mila ho to save ke time dubara check
    const memberId = this.memberId || (this.memberId = this.auth.getMemberId());
    if (!memberId) {
      this.showToast('Please log in to save grants.', true);
      return;
    }

    this.saving.add(g.id);
    g.isFav = true;
    this.cdr.markForCheck();

    this.api
      .addBookmark({
        memberId,
        bookmarkId: 0,
        referenceId: Number(g.id),
        recordType: 'Funding opportunity',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.delete(g.id);

          if (res?.successCode === 1) {
            const favId = res.result?.favoriteId;
            if (favId) this.favoriteIds.set(g.id, favId);
            this.favKnown.set(g.id, true);
            this.api.clearCache();
            this.showToast(res.message || 'Saved successfully');
          } else {
            g.isFav = false;
            this.showToast(res?.message || 'Could not save this grant. Please try again.', true);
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
      console.error('favoriteId missing for grant', g.id);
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

  // Same toast 1.5 sec ke andar dobara na dikhe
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
     SORT + SELECTION
     ===================================================== */
  private sortCards(): void {
    this.pagedCards = [...this.cards].sort((a, b) => {
      switch (this.sortKey) {
        case 'deadline':
          return (a.deadline ?? '').localeCompare(b.deadline ?? '');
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

  get activeFilterCount(): number {
    return this.applied.areas.length;
  }

  /* =====================================================
     DATE HELPERS
     ===================================================== */
  deadlineOf(g: GrantCardData): string {
    return this.detail ? this.detail.deadline : g.deadline;
  }

  isOngoing(): boolean {
    return !!this.detail?.ongoing;
  }

  isClosingSoon(g: GrantCardData): boolean {
    return !this.isOngoing() && daysBetween(this.deadlineOf(g) || this.today, this.today) <= 10;
  }

  /* =====================================================
     MOBILE helper
     ===================================================== */
  private get isMobile(): boolean {
    return (
      this.isBrowser &&
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1000px)').matches
    );
  }

  toggleFilters(): void {
    this.filtersOpen = !this.filtersOpen;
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
  onSearch(): void {
    this.applied = { areas: [...this.draft.areas] };
    this.currentPage = 1;
    this.filtersOpen = false;
    this.areaOpen = false;
    this.loadGrants();
  }

  onReset(): void {
    this.draft = { areas: [] };
    this.applied = { areas: [] };
    this.areaSearch = '';
    this.areaOpen = false;
    this.currentPage = 1;
    this.loadGrants();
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