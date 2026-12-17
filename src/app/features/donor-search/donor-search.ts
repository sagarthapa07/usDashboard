import { CurrencyPipe, DatePipe, DecimalPipe, DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  Inject,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { ActivityService, oneOf, text, texts, whole } from '../../core/activity.service';
import { Api } from '../../core/api';
import { ACTIVITY_PREFIX, Auth } from '../../core/auth';
import { Buttons } from '../../shared/buttons/buttons';
import { DonorFilter } from '../../shared/donor-filter/donor-filter';
import {
  DonorChip,
  DonorChipKey,
  DonorDetail,
  DonorFilterValue,
  DonorItem,
  DonorOpportunities,
  DonorPopularSearch,
  DonorQuery,
  DonorSortKey,
} from '../../../datatype';
import {
  DONOR_COLORS,
  DONOR_DEFAULT_PAGE_SIZE,
  DONOR_PAGE_SIZES,
  DONOR_PAGE_TEXT,
  DONOR_POPULAR,
  DONOR_SORT_OPTIONS,
  MENU_ROUTES,
} from '../../core/mock-data';

interface PageButton {
  label: string;
  page: number | null; // null = "…"
}

@Component({
  selector: 'app-donor-search',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, FormsModule, RouterLink, Buttons, DonorFilter],
  templateUrl: './donor-search.html',
  styleUrl: './donor-search.scss',
})
export class DonorSearch {
  private activity = inject(ActivityService);
  private route = inject(ActivatedRoute);
  private api = inject(Api);
  private auth = inject(Auth);

  /* ----- Static data (mock-data se) ----- */
  text = DONOR_PAGE_TEXT;
  sortOptions = DONOR_SORT_OPTIONS;
  pageSizes = DONOR_PAGE_SIZES;
  popular = DONOR_POPULAR;

  /* ----- Donor API se (backend/donor-service) ----- */
  facets = signal<{ states: string[]; focus: string[]; areas: string[] }>({ states: [], focus: [], areas: [] });
  pageItems = signal<DonorItem[]>([]);
  total = signal(0);
  loading = signal(true);
  failed = signal(false);
  private tries = signal(0); // Retry

  saved = signal<Set<string>>(new Set());

  keyword = signal('');
  filter = signal<DonorFilterValue>({ countries: [], focuses: [], areas: [] });
  savedOnly = signal(false);
  sort = signal<DonorSortKey>('newest');
  view = signal<'list' | 'grid'>('grid');
  page = signal(1);
  pageSize = signal(DONOR_DEFAULT_PAGE_SIZE);

  /* ----- Drawer ----- */
  drawerOpen = signal(false);
  drawerMode = signal<'donor' | 'tutorial'>('donor');
  activeDonor = signal<DonorItem | null>(null);
  detail = signal<DonorDetail | null>(null); // similar donors
  openGrants = signal<DonorOpportunities | 'loading' | 'error' | null>(null);
  copied = signal(false);

  /* ----- Search + filter + sort + page: sab API karti hai ----- */
  private query = computed<DonorQuery & { tries: number }>(() => ({
    q: this.keyword().trim(),
    states: this.filter().countries,
    focus: this.filter().focuses,
    areas: this.filter().areas,
    ids: this.savedOnly() ? [...this.saved()] : null,
    sort: this.sort(),
    page: this.page(),
    pageSize: this.pageSize(),
    tries: this.tries(),
  }));

  /* ----- Pagination ----- */
  totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  currentPage = computed(() => Math.min(this.page(), this.totalPages()));
  rangeFrom = computed(() => (this.currentPage() - 1) * this.pageSize() + 1);
  rangeTo = computed(() => Math.min(this.currentPage() * this.pageSize(), this.total()));

  pageButtons = computed<PageButton[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const out: PageButton[] = [];
    for (let i = 1; i <= total; i++) {
      if (i <= 3 || i === total || Math.abs(i - current) < 1) {
        out.push({ label: String(i), page: i });
      } else if (out[out.length - 1]?.page !== null) {
        out.push({ label: '…', page: null });
      }
    }
    return out;
  });

  /* ----- Active filter chips ----- */
  chips = computed<DonorChip[]>(() => {
    const f = this.filter();
    const list: DonorChip[] = [];
    if (this.keyword().trim()) list.push({ key: 'keyword', label: `Keyword: ${this.keyword().trim()}` });
    if (f.countries.length) list.push({ key: 'countries', label: `Based in: ${f.countries.join(', ')}` });
    if (f.focuses.length) list.push({ key: 'focuses', label: `Focus: ${f.focuses.join(', ')}` });
    if (f.areas.length) list.push({ key: 'areas', label: f.areas.join(', ') });
    if (this.savedOnly()) list.push({ key: 'saved', label: 'Saved only' });
    return list;
  });

  constructor(
    private host: ElementRef<HTMLElement>,
    @Inject(DOCUMENT) private doc: Document,
  ) {
    this.readSaved();
    this.restore();
    this.api.getDonorFacets().pipe(takeUntilDestroyed(), catchError(() => of(null))).subscribe((f) => f && this.facets.set(f));

    toObservable(this.query)
      .pipe(
        debounceTime(250), // likhte waqt har akshar par API nahi
        map((q) => JSON.stringify(q)),
        distinctUntilChanged(),
        tap(() => this.loading.set(true)),
        switchMap((key) => {
          const { tries, ...q } = JSON.parse(key);
          return this.api.getDonors(q).pipe(catchError(() => of(null)));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        this.failed.set(!res);
        this.pageItems.set(res?.items ?? []);
        this.total.set(res?.total ?? 0);
        this.loading.set(false);
      });

    // Recently Viewed se aaye ho (?donor=ein-562618866) to wahi donor khol do
    const id = this.route.snapshot.queryParamMap.get('donor');
    if (id) {
      this.api
        .getDonor(id)
        .pipe(takeUntilDestroyed(), catchError(() => of(null)))
        .subscribe((d) => d && this.openDonor(d));
    }

    // Search / filter / page badalte hi yaad rakho (page khulne wali pehli baar chhodkar)
    let first = true;
    effect(() => {
      const state = {
        keyword: this.keyword(),
        filter: this.filter(),
        savedOnly: this.savedOnly(),
        sort: this.sort(),
        view: this.view(),
        page: this.page(),
        pageSize: this.pageSize(),
      };
      if (first) {
        first = false;
        return;
      }
      untracked(() => this.remember(state));
    });
  }

  /* ---------- Continue where you left off ---------- */
  private restore(): void {
    const s = this.activity.resume('donors', this.route) as any;
    if (!s) return;
    this.keyword.set(text(s.keyword));
    this.filter.set({
      countries: texts(s.filter?.countries),
      focuses: texts(s.filter?.focuses),
      areas: texts(s.filter?.areas),
    });
    this.savedOnly.set(s.savedOnly === true);
    this.sort.set(oneOf(s.sort, ['newest', 'az', 'za', 'country'], 'newest'));
    this.view.set(oneOf(s.view, ['list', 'grid'], 'grid'));
    this.pageSize.set(DONOR_PAGE_SIZES.includes(s.pageSize) ? s.pageSize : DONOR_DEFAULT_PAGE_SIZE);
    this.page.set(whole(s.page, 1));
  }

  private remember(state: object): void {
    const detail = this.chips().map((c) => c.label);
    if (!detail.length && this.page() === 1) {
      this.activity.forget('donors');
      return;
    }
    this.activity.remember('donors', {
      url: MENU_ROUTES['dnr'],
      detail: detail.join(' · ') || 'All donors',
      note: `Page ${this.page()}`,
      state,
    });
  }

  /* ---------- Helpers (template me use) ---------- */
  initials(name: string): string {
    return name
      .replace(/[^A-Za-z ]/g, '')
      .split(' ')
      .filter((w) => w.length > 2 || /^[A-Z]/.test(w))
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  color(d: DonorItem): string {
    const key = d.areas[0] ?? d.name;
    return DONOR_COLORS[(key.charCodeAt(0) + key.charCodeAt(1)) % DONOR_COLORS.length];
  }

  shortUrl(url: string): string {
    return url.replace(/^https?:\/\//, '');
  }

  // Sarkari agency ka shehar API nahi deti
  place(d: Pick<DonorItem, 'kind' | 'city' | 'state'>): string {
    if (d.kind !== 'Private Foundation') return 'United States · Federal';
    return [d.city, d.state].filter(Boolean).join(', ') || 'Information Not Available';
  }

  isSaved(id: string): boolean {
    return this.saved().has(id);
  }

  /* ---------- Search + filters ---------- */
  setKeyword(value: string): void {
    this.keyword.set(value ?? '');
    this.page.set(1);
  }

  applyFilter(value: DonorFilterValue): void {
    this.filter.set(value);
    this.page.set(1);
  }

  pickPopular(p: DonorPopularSearch): void {
    this.keyword.set('');
    this.savedOnly.set(false);
    this.filter.set({ countries: [], focuses: [], areas: [p.area] });
    this.page.set(1);
  }

  removeChip(key: DonorChipKey): void {
    if (key === 'keyword') this.keyword.set('');
    else if (key === 'saved') this.savedOnly.set(false);
    else this.filter.update((f) => ({ ...f, [key]: [] }));
    this.page.set(1);
  }

  resetAll(): void {
    this.keyword.set('');
    this.savedOnly.set(false);
    this.filter.set({ countries: [], focuses: [], areas: [] });
    this.page.set(1);
  }

  /* ---------- Toolbar ---------- */
  toggleSavedOnly(): void {
    this.savedOnly.update((v) => !v);
    this.page.set(1);
  }

  setSort(key: DonorSortKey): void {
    this.sort.set(key);
    this.page.set(1);
  }

  setView(v: 'list' | 'grid'): void {
    this.view.set(v);
  }

  /* ---------- Save (heart) ---------- */
  toggleSaved(id: string, event?: Event): void {
    event?.stopPropagation();
    this.saved.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    try {
      localStorage.setItem(this.savedKey(), JSON.stringify([...this.saved()]));
    } catch {}
  }

  // Har member ke saved donors alag. ACTIVITY_PREFIX wali keys logout par nahi hatti.
  private savedKey(): string {
    return `${ACTIVITY_PREFIX}donors_${this.auth.getMemberId() || this.auth.getMemberKey()}`;
  }

  private readSaved(): void {
    try {
      this.saved.set(new Set(texts(JSON.parse(localStorage.getItem(this.savedKey()) ?? '[]'))));
    } catch {}
  }

  /* ---------- Pagination ---------- */
  goTo(value: number | string | null): void {
    const n = Number(value);
    if (!n || n < 1) return;
    this.page.set(Math.min(n, this.totalPages()));
    this.scrollToTop();
  }

  setPageSize(size: number | string): void {
    this.pageSize.set(Number(size));
    this.page.set(1);
  }

  private scrollToTop(): void {
    const el = this.host.nativeElement;
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth' });
  }

  /* ---------- Drawer ---------- */
  openDonor(d: DonorItem): void {
    this.activeDonor.set(d);
    this.drawerMode.set('donor');
    this.drawerOpen.set(true);
    this.copied.set(false);
    this.detail.set(null);
    this.openGrants.set(d.hasOpportunities ? 'loading' : null);

    const isOpen = () => this.activeDonor()?.id === d.id; // tab tak doosra donor to nahi khul gaya
    this.api.getDonor(d.id).subscribe({ next: (x) => isOpen() && this.detail.set(x), error: () => {} });
    if (d.hasOpportunities) {
      this.api.getDonorOpportunities(d.id).subscribe({
        next: (x) => isOpen() && this.openGrants.set(x),
        error: () => isOpen() && this.openGrants.set('error'),
      });
    }

    this.activity.viewed({
      id: d.id,
      title: d.name,
      type: 'donor',
      url: `${MENU_ROUTES['dnr']}?donor=${d.id}`,
    });
  }

  openSimilar(id: string): void {
    this.api.getDonor(id).subscribe({ next: (d) => this.openDonor(d), error: () => {} });
  }

  retry(): void {
    this.tries.update((n) => n + 1);
  }

  openTutorial(): void {
    this.drawerMode.set('tutorial');
    this.drawerOpen.set(true);
  }

  @HostListener('document:keydown.escape')
  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  copyLink(url: string): void {
    const clipboard = this.doc.defaultView?.navigator?.clipboard;
    clipboard?.writeText(url).catch(() => {});
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }
}