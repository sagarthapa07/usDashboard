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
import { ActivatedRoute, Router } from '@angular/router';
import {
  Observable,
  Subscription,
  catchError,
  distinctUntilChanged,
  forkJoin,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import {
  DropdownItem,
  GrantCardData,
  GrantDetailView,
  SortKey,
  SortOption,
  StateCountyGrantsRequest,
} from '../../../datatype';
import { LATEST_SORT_OPTIONS, MENU_ROUTES } from '../../core/mock-data';
import {
  ActivityService,
  dropdownItems,
  oneOf,
  shortList,
  whole,
} from '../../core/activity.service';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { daysBetween, friendlyUrl, mapDetail, todayStr } from '../../core/grant-utils';
import { CompareButton } from '../../shared/compare-button/compare-button';
import { NotiPopupService } from '../../core/notipopup';
import { Table } from '../../layout/table/table';
import { Pagination } from '../../shared/pagination/pagination';
import { Buttons } from '../../shared/buttons/buttons';
import { FilterDropdown } from '../../shared/filter-dropdown/filter-dropdown';

interface StateCountyFilter {
  state: DropdownItem[];
  county: DropdownItem[];
}

/* ===== GetGrantsByStateCounty response (is file ke liye local types) ===== */
interface ApiGrantItem {
  grantIndex: number;
  grantTitle: string;
  postDate: string; // "November 19, 2026"
  deadLineDate: string; // "December 09, 2026"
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

// "November 19, 2026" -> "2026-11-19"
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
    icon: 'bi-geo-alt',
    tone: 'teal',
    isFav: false,
    image: g.grantLogoImage,
    url: (g.friendlyUrltext ?? '').trim(),
  };
}

@Component({
  selector: 'app-grant-by-state',
  imports: [FormsModule, DatePipe, Table, Pagination, Buttons, FilterDropdown, CompareButton],
  templateUrl: './grant-by-state.html',
  styleUrl: './grant-by-state.scss',
})
export class GrantByState implements OnInit {
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private api: Api,
    private auth: Auth,
    private cdr: ChangeDetectorRef,
    private noti: NotiPopupService,
    private host: ElementRef<HTMLElement>,
  ) {}

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private destroyRef = inject(DestroyRef);
  private activity = inject(ActivityService);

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
  draft: StateCountyFilter = { state: [], county: [] };
  applied: StateCountyFilter = { state: [], county: [] };
  sortKey: SortKey = 'newest';
  currentPage = 1;
  pageSize = 10;
  filtersOpen = false;

  /* =====================================================
     COUNTY DROPDOWN
     ===================================================== */
  counties: DropdownItem[] = []; // selected states ke saare counties
  countyOpen = false;
  countySearch = '';
  countyLoading = false;
  countyError = '';
  private countySub?: Subscription;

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

  /* =====================================================
     CONTINUE WHERE YOU LEFT OFF
     ===================================================== */
  // Dashboard ke "Continue Browsing" se aaye ho to pichli state wapas lagao
  private restore(): void {
    const s = this.activity.resume('states', this.route);
    if (!s) return;
    const state = dropdownItems(s['state']);
    const county = state.length ? dropdownItems(s['county']) : [];
    this.applied = { state, county };
    this.draft = { state: [...state], county: [...county] };
    this.sortKey = oneOf(s['sortKey'], ['newest', 'deadline', 'title'], 'newest');
    this.currentPage = whole(s['page'], 1);
    this.pageSize = whole(s['pageSize'], 10, 100);
    if (state.length) this.onStateChange(this.draft.state); // county dropdown bharo
  }

  private remember(): void {
    const f = this.applied;
    const detail = [f.state, f.county].map((l) => shortList(l.map((x) => x.name))).filter(Boolean);

    this.activity.remember('states', {
      url: MENU_ROUTES['states-counties'],
      detail: detail.join(' · ') || 'All states',
      note: `Page ${this.currentPage}`,
      state: {
        state: f.state,
        county: f.county,
        sortKey: this.sortKey,
        page: this.currentPage,
        pageSize: this.pageSize,
      },
    });
  }

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.restore();
    let first = true;

    // ?state=Alaska jaisa param padhna (map se aata hai). Param badle to dobara chalega.
    this.route.queryParamMap
      .pipe(
        map((p) => p.get('state')?.trim() ?? ''),
        distinctUntilChanged(),
        // memberId pehle resolve, phir (state ho to) state dhundo
        switchMap((name) =>
          this.resolveMemberId().pipe(
            switchMap(() => (name ? this.findStateByName(name) : of(null))),
            map((item) => ({ name, item })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ name, item }) => {
        if (item) {
          this.preselectState(item);
        } else if (name) {
          console.warn('State not found in States API for:', name);
        }
        // Pehli baar me restore() wala page number rehne do
        if (!first || item) this.currentPage = 1;
        first = false;
        this.loadGrants();
        if (item) this.remember();
      });
  }

  /* =====================================================
     MAP SE AAYI STATE KO PEHLE SE SELECT KARNA
     ===================================================== */

  // Naam ko normalize karo: "State of Iowa", "Iowa ", "iowa" sab same
  private normState(s: string): string {
    const n = s
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .replace(/^stateof/, '');
    const alias: Record<string, string> = {
      washingtondc: 'districtofcolumbia',
      dc: 'districtofcolumbia',
    };
    return alias[n] ?? n;
  }
  private findStateByName(name: string): Observable<DropdownItem | null> {
    const q = name.trim().toLowerCase();
    return this.api.getStates().pipe(
      map((res) => {
        const c = res.countries.find((x) => x.countryname.toLowerCase() === q);
        return c ? { id: c.countryid, name: c.countryname } : null;
      }),
      catchError(() => of(null)),
    );
  }

  // Filter me state laga do (draft + applied dono) aur us state ke saare counties laao
  private preselectState(item: DropdownItem): void {
    this.draft = { state: [item], county: [] };
    this.applied = { state: [item], county: [] };
    this.countyOpen = false;
    this.onStateChange([item]); // counties API yahin se call hoti hai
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
     COUNTY: state badalne par counties API se laao
     ===================================================== */
  onStateChange(items: DropdownItem[]): void {
    this.draft.state = items ?? [];
    this.countySub?.unsubscribe();
    this.countySearch = '';
    this.countyError = '';

    // State hata di to county bhi saaf
    if (!this.draft.state.length) {
      this.counties = [];
      this.draft.county = [];
      this.countyOpen = false;
      this.countyLoading = false;
      this.cdr.markForCheck();
      return;
    }

    this.countyLoading = true;
    this.cdr.markForCheck();

    // Har selected state ke counties alag API call se, phir merge
    const calls = this.draft.state.map((s) =>
      this.api.getUSStateCounties(s.id).pipe(
        map((res) => (res?.result ?? []) as DropdownItem[]),
        catchError(() => of(null)),
      ),
    );

    this.countySub = forkJoin(calls)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lists) => {
        const failed = lists.some((l) => l === null);
        const merged = lists.flatMap((l) => l ?? []);

        // Duplicate hatao + naam se sort
        const seen = new Set<string | number>();
        this.counties = merged
          .filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)))
          .sort((a, b) => a.name.localeCompare(b.name));

        // Jo county ab list me nahi hai, usse selection se hatao
        this.draft.county = this.draft.county.filter((c) => seen.has(c.id));

        this.countyError = failed && !this.counties.length ? 'Could not load counties.' : '';
        this.countyLoading = false;
        this.cdr.markForCheck();
      });
  }

  get countyLabel(): string {
    if (!this.draft.state.length) return 'Select state first';
    const n = this.draft.county.length;
    if (!n) return 'All counties';
    if (n === 1) return this.draft.county[0].name;
    return `${n} counties selected`;
  }

  get filteredCounties(): DropdownItem[] {
    const q = this.countySearch.trim().toLowerCase();
    return q ? this.counties.filter((c) => c.name.toLowerCase().includes(q)) : this.counties;
  }

  toggleCounty(): void {
    if (!this.draft.state.length) return;
    this.countyOpen = !this.countyOpen;
  }

  isCountySelected(c: DropdownItem): boolean {
    return this.draft.county.some((x) => x.id === c.id);
  }

  toggleCountyItem(c: DropdownItem): void {
    this.draft.county = this.isCountySelected(c)
      ? this.draft.county.filter((x) => x.id !== c.id)
      : [...this.draft.county, c];
  }

  clearCounties(): void {
    this.draft.county = [];
  }

  // County menu ke bahar click par band
  @HostListener('document:click', ['$event'])
  onDocClick(e: Event): void {
    if (!this.countyOpen) return;
    const el = this.host.nativeElement.querySelector('.st-county');
    if (el && !el.contains(e.target as Node)) {
      this.countyOpen = false;
      this.cdr.markForCheck();
    }
  }

  /* =====================================================
     LIST API  ->  POST /USGrants/GetGrantsByStateCounty
     Response: { successCode, result: { item1: [...], item2: total } }
     ===================================================== */
  loadGrants(): void {
    this.listSub?.unsubscribe();

    const f = this.applied;
    this.today = todayStr();
    this.loading = true;
    this.error = '';
    this.cdr.markForCheck();

    // Sample ke hisaab se: numeric memberId, US-DASHBOARD, Local, states/counties = naam ki list
    const payload = {
      pageIndex: this.currentPage,
      pageSize: this.pageSize,
      userIp: this.userIp,
      memberId: String(this.memberId),
      platform: 'US-DASHBOARD',
      viewType: 'Local',
      states: f.state.map((s) => s.name),
      counties: f.county.map((c) => c.name),
    } as unknown as StateCountyGrantsRequest;

    this.listSub = this.api
      .getGrantsByStateCounty(payload)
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
          console.error('State/County list API error:', err);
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
    if (this.saving.has(g.id)) return;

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

          // null = memberId mila hi nahi (user logged in nahi hai)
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
    const f = this.applied;
    return [f.state.length, f.county.length].filter(Boolean).length;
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
    this.applied = { state: [...this.draft.state], county: [...this.draft.county] };
    this.currentPage = 1;
    this.filtersOpen = false;
    this.countyOpen = false;
    this.loadGrants();
    this.remember();
  }

  onReset(): void {
    this.draft = { state: [], county: [] };
    this.applied = { state: [], county: [] };
    this.counties = [];
    this.countySearch = '';
    this.countyOpen = false;
    this.countySub?.unsubscribe();
    this.currentPage = 1;
    this.loadGrants();
    this.activity.forget('states');
  }

  onSort(v: SortKey): void {
    this.sortKey = v;
    this.sortCards();
    this.remember();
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
    this.remember();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadGrants();
    this.remember();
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
