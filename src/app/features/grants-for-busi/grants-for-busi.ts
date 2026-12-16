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
import { Router } from '@angular/router';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { Subscription } from 'rxjs';
import {
  DropdownItem,
  GrantCardData,
  GrantDetailView,
  SortKey,
  SortOption,
  EntitiesGrantsRequest,
  GrantAudience,
} from '../../../datatype';
import { BIZ_SORT_OPTIONS } from '../../core/mock-data';
import { Auth } from '../../core/auth';
import { daysBetween, friendlyUrl, mapDetail, todayStr } from '../../core/grant-utils';
import { NotiPopupService } from '../../core/notipopup';
import { Table } from '../../layout/table/table';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';
import { FilterDropdown } from '../../shared/filter-dropdown/filter-dropdown';
import { DatePicker } from '../../shared/date-picker/date-picker';
import { Api } from '../../core/api';

interface BizFilter {
  state: DropdownItem[];
  area: DropdownItem[];
  from: string;
  to: string;
}

/* ===== USEntitiesSearch response (is file ke liye local types) ===== */
interface EntityGrantItem {
  grantIndex: number;
  grantTitle: string;
  postDate: string; // "November 01, 2022"
  deadLineDate: string; // "November 23, 2027"
  grantType: string;
  grantSize: string;
  donorAgency: string;
  grantLogoImage?: string;
  shortIntro?: string;
  friendlyUrltext: string;
  wpIndex?: number;
}

interface EntityGrantsResponse {
  status: number;
  message: string;
  successCode: number;
  result?: { item1: EntityGrantItem[]; item2: number };
}

// "November 01, 2022" -> "2022-11-01"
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

function mapEntityGrant(g: EntityGrantItem): GrantCardData {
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
    icon: 'bi-briefcase',
    tone: 'green',
    isFav: false,
    image: g.grantLogoImage,
    url: (g.friendlyUrltext ?? '').trim(),
  };
}

@Component({
  selector: 'app-grants-for-busi',
  imports: [FormsModule, DatePipe, Table, Pagination, Buttons, FilterDropdown, DatePicker, CompareButton],
  templateUrl: './grants-for-busi.html',
  styleUrl: './grants-for-busi.scss',
})
export class GrantsForBUSI implements OnInit {
  constructor(
    private router: Router,
    private api: Api,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
    private noti: NotiPopupService,
  ) {}

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private destroyRef = inject(DestroyRef);

  // Is page ki audience
  private readonly audience: GrantAudience = 'business';

  // TODO: user ka IP kahin se lena
  private readonly userIp = '115.247.76.82';

  // Cookie se: numeric id -> list + detail + bookmark API
  private memberId = 0;

  sortOptions: SortOption[] = BIZ_SORT_OPTIONS;

  today: string = todayStr();

  /* ===== LIST STATE ===== */
  cards: GrantCardData[] = [];
  pagedCards: GrantCardData[] = [];
  totalItems = 0;
  loading = false;
  error = '';

  private listSub?: Subscription;

  /* ===== FILTERS ===== */
  draft: BizFilter = { state: [], area: [], from: '', to: '' };
  applied: BizFilter = { state: [], area: [], from: '', to: '' };
  sortKey: SortKey = 'newest';
  currentPage = 1;
  pageSize = 10;
  filtersOpen = false;

  /* ===== SELECTION + DETAIL ===== */
  selectedId: number | string | null = null;
  detailOpen = false; // template / CSS me use hota hai
  detail: GrantDetailView | null = null;
  detailLoading = false;
  detailError = false;
  detailErrMsg = '';
  private detailCache = new Map<number | string, GrantDetailView>();
  private listScroll = 0;

  /* ===== SAVE / REMOVE (BOOKMARK) STATE ===== */
  private saving = new Set<number | string>();
  private favoriteIds = new Map<number | string, number>();
  private favKnown = new Map<number | string, boolean>();

  ngOnInit(): void {
    if (this.isBrowser) {
      this.memberId = this.auth.getMemberId();
      this.loadGrants();
    }
  }

  /* =====================================================
     LIST API  ->  POST /USGrants/USEntitiesSearch
     Response: { successCode, result: { item1: [...], item2: total } }
     ===================================================== */
  loadGrants(): void {
    this.listSub?.unsubscribe();

    const f = this.applied;
    this.today = todayStr();
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    const payload: EntitiesGrantsRequest = {
      pageIndex: this.currentPage,
      pageSize: this.pageSize,
      userIp: this.userIp,
      memberId: String(this.memberId),
      platform: 'US-DASHBOARD',
      viewType: 'Local',
      entityType: this.audience,
    };

    // Filters sirf tab bhejo jab chune ho
    if (f.state.length) payload.countries = f.state.map((s) => ({ id: s.id, name: s.name }));
    if (f.area.length) payload.issues = f.area.map((a) => ({ id: a.id, name: a.name }));
    if (f.from) payload.fromDate = f.from;
    if (f.to) payload.toDate = f.to;

    this.listSub = this.api
      .getEntityGrants(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (raw) => {
          const res = raw as unknown as EntityGrantsResponse;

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
            const card = mapEntityGrant(g);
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

          // Mobile par detail panel nahi dikhta, to API call mat karo
          if (!this.isMobile) {
            this.loadDetail(this.selected);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('List API error:', err);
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
      console.warn('Detail: friendlyURL empty, g.url =', g.url);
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
     FAVORITE SYNC (detail API ke "isFavorite" se)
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
     SAVE / REMOVE (BOOKMARK) API
     ===================================================== */
  toggleSave(g: GrantCardData): void {
    this.toggleBookmark(g);
  }

  private toggleBookmark(g: GrantCardData): void {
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
    const memberId = this.memberId;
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

  private showToast(msg: string, err = false): void {
    if (err) {
      this.noti.error(msg);
    } else {
      this.noti.success(msg);
    }
  }

  /* =====================================================
     SORT + SELECTION
     ===================================================== */
  // Sort sirf current page ke grants par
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
    const f = this.applied;
    return [f.state.length, f.area.length, f.from, f.to].filter(Boolean).length;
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
     MOBILE helpers
     ===================================================== */
  private get isMobile(): boolean {
    return (
      this.isBrowser &&
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 900px)').matches
    );
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.isMobile && this.selected && !this.detail && !this.detailLoading) {
      this.loadDetail(this.selected);
    }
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
    this.applied = { ...this.draft };
    this.currentPage = 1;
    this.filtersOpen = false;
    this.loadGrants();
  }

  onReset(): void {
    this.draft = { state: [], area: [], from: '', to: '' };
    this.applied = { ...this.draft };
    this.currentPage = 1;
    this.loadGrants();
  }

  onAdvanced(): void {
    console.log('Advanced Search'); // TODO: advanced search page ka route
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
    if (this.isBrowser && this.detail?.linkUrl) {
      window.open(this.detail.linkUrl, '_blank', 'noopener');
    }
  }
}