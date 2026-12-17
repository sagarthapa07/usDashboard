import { DatePipe, DecimalPipe, NgTemplateOutlet, PercentPipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, debounceTime, distinctUntilChanged, filter, map, of, switchMap } from 'rxjs';
import {
  AwardQuery,
  AwardSortKey,
  DonorAmountType,
  DonorAnalytics,
  DonorAward,
  DonorAwardDetail,
  DonorAwardPage,
  DonorDetail,
  DonorRecipient,
} from '../../../datatype';
import { ActivityService } from '../../core/activity.service';
import { Api } from '../../core/api';
import { MENU_ROUTES } from '../../core/mock-data';
import { Pagination } from '../../shared/pagination/pagination';
import { AMOUNT_LABELS, AMOUNT_RANGES, NOT_AVAILABLE, STATE_NAMES, areaChart, shortMoney } from './donor-awards.util';

// key = kis sawaal ka jawab hai. status: 0 = theek ya network band, warna HTTP error
interface Load<T> {
  key: string;
  data: T | null;
  failed: boolean;
  status: number;
}

const DOLLARS = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const EMPTY_FILTERS = { q: '', year: '', state: '', category: '', range: 0 };

@Component({
  selector: 'app-donor-awards',
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, PercentPipe, RouterLink, Pagination],
  templateUrl: './donor-awards.html',
  styleUrl: './donor-awards.scss',
})
export class DonorAwards {
  private api = inject(Api);
  private activity = inject(ActivityService);
  private route = inject(ActivatedRoute);

  readonly na = NOT_AVAILABLE;
  readonly ranges = AMOUNT_RANGES;
  readonly labels = AMOUNT_LABELS;
  readonly money = shortMoney;
  readonly searchRoute = MENU_ROUTES['dnr'];

  // "See other funders" se doosre donor par jaane par yahi page naye id ke saath chalta hai
  readonly donorId = toSignal(this.route.paramMap.pipe(map((p) => p.get('donorId') ?? '')), { initialValue: '' });
  private tries = signal(0);

  /* ---------- Donor ---------- */
  private donorLoad = this.load(
    computed(() => ({ id: this.donorId(), tries: this.tries() })),
    ({ id }) => this.api.getDonor(id),
  );
  readonly donor = computed<DonorDetail | null>(() => {
    const d = this.donorLoad().data;
    return d?.id === this.donorId() ? d : null;
  });
  readonly failed = computed(() => this.donorLoad().failed);
  readonly notFound = computed(() => this.donorLoad().status === 404);

  /* ---------- Kaunsi rakam, kaunse saal ---------- */
  readonly type = signal<DonorAmountType>('paid');
  readonly period = signal(''); // '' = saare saal, '2024' ya '2022-2024'

  readonly words = computed(() => AMOUNT_LABELS[this.type()]);
  readonly yearWord = computed(() => (this.donor()?.kind === 'Private Foundation' ? 'Tax year' : 'Fiscal year'));
  readonly span = computed(() => {
    const t = this.donor()?.types.find((x) => x.type === this.type());
    return t ? { from: t.firstYear, to: t.lastYear } : null;
  });
  readonly periods = computed(() => {
    const s = this.span();
    if (!s) return [];
    const years = Array.from({ length: s.to - s.from + 1 }, (_, i) => String(s.to - i));
    const name = (a: number, b: number) => (a === b ? String(a) : `${a}–${b}`);
    const list = [{ value: '', label: name(s.from, s.to) }];
    if (years.length > 3) list.push({ value: `${s.to - 2}-${s.to}`, label: name(s.to - 2, s.to) });
    if (years.length > 1) list.push(...years.map((y) => ({ value: y, label: y })));
    return list;
  });

  private scope = computed(() => {
    const d = this.donor();
    const s = this.span();
    if (!d || !s) return null;
    const [from, to = from] = this.period() ? this.period().split('-').map(Number) : [s.from, s.to];
    return { id: d.id, type: this.type(), from, to };
  });

  /* ---------- Aankde ---------- */
  private statsLoad = this.load(
    computed(() => this.scope() && { ...this.scope()!, tries: this.tries() }),
    ({ id, type, from, to }) => this.api.getDonorAnalytics(id, { type, from, to }),
  );
  readonly stats = computed<DonorAnalytics | null>(() => (this.isMine(this.statsLoad()) ? this.statsLoad().data : null));
  readonly statsFailed = computed(() => this.isMine(this.statsLoad()) && this.statsLoad().failed);

  readonly shareNew = computed(() => {
    const s = this.stats();
    return s?.recipients ? s.firstTime / s.recipients : 0;
  });

  // Chalu fiscal year ke award abhi aa rahe hain
  readonly partialYear = computed(() => {
    const now = new Date();
    return this.donor()?.kind === 'Private Foundation' ? 0 : now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0);
  });

  private chartBox = viewChild<ElementRef<HTMLElement>>('chartBox');
  private chartWidth = signal(720);
  readonly chart = computed(() => areaChart(this.stats()?.years ?? [], this.chartWidth()));
  readonly hover = signal<number | null>(null);

  readonly allStates = signal(false);
  readonly allCategories = signal(false);
  readonly states = computed(() => this.bars(this.stats()?.states.map((s) => ({ ...s, key: s.state, label: this.stateName(s.state) })), this.allStates()));
  readonly categories = computed(() =>
    this.bars(this.stats()?.categories.map((c) => ({ ...c, key: c.category, label: this.categoryName(c.category) })), this.allCategories()),
  );

  /* ---------- Table ---------- */
  readonly filters = signal({ ...EMPTY_FILTERS });
  readonly sort = signal<{ key: AwardSortKey; dir: 'asc' | 'desc' }>({ key: 'year', dir: 'desc' });
  readonly pageNo = signal(1);
  readonly pageSize = signal(10);

  readonly tableQuery = computed<(AwardQuery & { id: string }) | null>(() => {
    const scope = this.scope();
    if (!scope) return null;
    const { range, ...f } = this.filters();
    const { min, max } = AMOUNT_RANGES[range];
    return { ...scope, ...f, min, max, sort: this.sort().key, dir: this.sort().dir, page: this.pageNo(), pageSize: this.pageSize() };
  });
  private tableLoad = this.load(
    computed(() => this.tableQuery() && { ...this.tableQuery()!, tries: this.tries() }),
    ({ id, tries, ...q }) => this.api.getDonorAwards(id, q),
  );
  readonly rows = computed<DonorAwardPage | null>(() => (this.isMine(this.tableLoad()) ? this.tableLoad().data : null));
  readonly rowsFailed = computed(() => this.isMine(this.tableLoad()) && this.tableLoad().failed);
  readonly rowsBusy = computed(() => {
    const q = this.tableQuery();
    return !!q && this.tableLoad().key !== JSON.stringify({ ...q, tries: this.tries() });
  });
  readonly filtered = computed(() => JSON.stringify(this.filters()) !== JSON.stringify(EMPTY_FILTERS));
  readonly years = computed(() => [...(this.stats()?.years ?? [])].reverse());
  readonly csvUrl = computed(() => {
    const q = this.tableQuery();
    if (!q) return null;
    const { id, ...rest } = q;
    return this.api.donorCsvUrl(id, rest);
  });

  /* ---------- Drawer ---------- */
  readonly fullText = signal(false);
  readonly open = signal<{ recipientId: number; name: string; award: DonorAward | null } | null>(null);
  private recipientLoad = this.load(
    computed(() => this.open() && { id: this.donorId(), recipientId: this.open()!.recipientId, tries: this.tries() }),
    ({ id, recipientId }) => this.api.getDonorRecipient(id, recipientId),
  );
  private awardLoad = this.load(
    computed(() => this.open()?.award && { award: this.open()!.award!.id, tries: this.tries() }),
    ({ award }) => this.api.getDonorAward(award),
  );
  readonly recipient = computed<DonorRecipient | null>(() => {
    const r = this.recipientLoad().data;
    return r && r.id === this.open()?.recipientId ? r : null;
  });
  readonly recipientFailed = computed(() => this.recipientLoad().failed);
  readonly awardDetail = computed<DonorAwardDetail | null>(() => {
    const a = this.awardLoad().data;
    return a && a.id === this.open()?.award?.id ? a : null;
  });
  readonly awardFailed = computed(() => this.awardLoad().failed);
  private closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private lastFocus: HTMLElement | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Naya donor: sab kuch shuru se
    effect(() => {
      const d = this.donor();
      untracked(() => {
        this.open.set(null);
        this.period.set('');
        this.resetFilters();
        this.sort.set({ key: 'year', dir: 'desc' });
        if (!d) return;
        this.type.set(d.types[0]?.type ?? d.amountType);
        this.activity.viewed({ id: d.id, title: d.name, type: 'donor', url: `${MENU_ROUTES['dnr']}?donor=${d.id}` });
      });
    });

    // Chart apne dibbe jitna chauda
    effect((onCleanup) => {
      const el = this.chartBox()?.nativeElement;
      if (!el || typeof ResizeObserver === 'undefined') return;
      const watch = new ResizeObserver(([e]) => this.chartWidth.set(Math.max(280, Math.round(e.contentRect.width))));
      watch.observe(el);
      onCleanup(() => watch.disconnect());
    });

    effect(() => {
      if (this.open()) this.closeButton()?.nativeElement.focus();
    });
    destroyRef.onDestroy(() => this.lockScroll(false));
  }

  /* Signal badla -> API -> signal. Purana jawab naye ke baad nahi aata (switchMap). */
  private load<Q extends object, T>(query: () => Q | null | undefined, call: (q: Q) => Observable<T>) {
    return toSignal(
      toObservable(computed(() => (query() ? JSON.stringify(query()) : ''))).pipe(
        debounceTime(120),
        distinctUntilChanged(),
        filter((key) => !!key),
        switchMap((key) =>
          call(JSON.parse(key)).pipe(
            map((data): Load<T> => ({ key, data, failed: false, status: 0 })),
            catchError((e) => of<Load<T>>({ key, data: null, failed: true, status: e?.status ?? 0 })),
          ),
        ),
        takeUntilDestroyed(),
      ),
      { initialValue: { key: '', data: null, failed: false, status: 0 } as Load<T> },
    );
  }

  // Pichle donor ka data naye donor ke page par na dikhe
  private isMine(load: Load<unknown>): boolean {
    return !!load.key && JSON.parse(load.key).id === this.donorId();
  }

  private bars<T extends { total: number; awards: number }>(list: T[] | undefined, all: boolean) {
    const items = list ?? [];
    const total = items.reduce((n, x) => n + x.total, 0) || 1;
    const top = Math.max(...items.map((x) => x.total), 1);
    return {
      count: items.length,
      items: (all ? items : items.slice(0, 7)).map((x) => ({ ...x, width: (x.total / top) * 100, share: x.total / total })),
    };
  }

  /* ---------- Text ---------- */
  stateName(code: string | null): string {
    if (!code) return NOT_AVAILABLE;
    return code === 'OUTSIDE' ? 'Outside the U.S. / not reported' : (STATE_NAMES[code] ?? code);
  }

  categoryName(c: string | null): string {
    return !c ? NOT_AVAILABLE : c === 'NONE' ? 'Not classified' : c;
  }

  place(x: { city: string | null; state: string | null; country: string | null }): string {
    const country = x.country && x.country !== 'US' ? x.country : null;
    return [x.city, x.state, country].filter(Boolean).join(', ') || NOT_AVAILABLE;
  }

  stateText(a: DonorAward): string {
    return a.state ?? (a.country && a.country !== 'US' ? a.country : '');
  }

  donorPlace(d: DonorDetail): string {
    return d.kind === 'Private Foundation' ? this.place({ ...d, country: null }) : 'United States · Federal';
  }

  full(value: number | null | undefined): string {
    return value === null || value === undefined ? NOT_AVAILABLE : DOLLARS.format(value);
  }

  einText(ein: string | null | undefined): string {
    return ein ? `${ein.slice(0, 2)}-${ein.slice(2)}` : NOT_AVAILABLE;
  }

  siteText(url: string): string {
    return url.replace(/^https?:\/\/(www\.)?|\/$/g, '');
  }

  countText(t: { awards: number; firstYear: number; lastYear: number }): string {
    const years = t.firstYear === t.lastYear ? t.firstYear : `${t.firstYear}–${t.lastYear}`;
    return `${t.awards.toLocaleString('en-US')} ${t.awards === 1 ? 'award' : 'awards'}, ${years}`;
  }

  shortSource(a: DonorAward): string {
    return { 'IRS Form 990-PF': 'IRS 990-PF', 'USAspending.gov': 'USAspending', 'NIH RePORTER': 'NIH' }[a.source] ?? a.source;
  }

  // IRS form ka total = humari list + bina list wali rakam ($1 tak ka farak rounding hai)
  matches(f: DonorDetail['filings'][number]): boolean {
    return Math.abs((f.reported ?? 0) - f.itemized - f.unitemized) <= 1;
  }

  sortIcon(key: AwardSortKey): string {
    const s = this.sort();
    return 'bi ' + (s.key !== key ? 'bi-chevron-expand' : s.dir === 'asc' ? 'bi-chevron-up' : 'bi-chevron-down');
  }

  categoryNote(a: DonorAward): string {
    return {
      NTEE: 'IRS category (NTEE) of the recipient',
      purpose: 'Based on the purpose written in the filing',
      program: 'Federal assistance listing',
      mechanism: 'NIH funding mechanism',
      none: '',
    }[a.categorySource ?? 'none'];
  }

  source(url: string): string {
    return this.api.donorSourceUrl(url);
  }

  /* ---------- Actions ---------- */
  retry(): void {
    this.tries.update((n) => n + 1);
  }

  setType(type: DonorAmountType): void {
    this.type.set(type);
    this.setPeriod('');
  }

  setPeriod(value: string): void {
    this.period.set(value);
    this.allStates.set(false);
    this.allCategories.set(false);
    // Chune hue saalon me jo filter ab nahi bachega use hata do
    this.filters.update((f) => ({ ...f, year: '', state: '', category: '' }));
    this.pageNo.set(1);
  }

  setFilter(change: Partial<typeof EMPTY_FILTERS>): void {
    this.filters.update((f) => ({ ...f, ...change }));
    this.pageNo.set(1);
  }

  // State / category ki patti par click = table me wahi filter (dobara click = hatao)
  filterValue(key: 'state' | 'category'): string {
    return this.filters()[key];
  }

  pickBar(key: 'state' | 'category', value: string): void {
    this.setFilter({ [key]: this.filters()[key] === value ? '' : value });
  }

  resetFilters(): void {
    this.filters.set({ ...EMPTY_FILTERS });
    this.pageNo.set(1);
  }

  sortBy(key: AwardSortKey): void {
    const now = this.sort();
    const first = key === 'amount' || key === 'year' ? 'desc' : 'asc';
    this.sort.set({ key, dir: now.key !== key ? first : now.dir === 'asc' ? 'desc' : 'asc' });
    this.pageNo.set(1);
  }

  ariaSort(key: AwardSortKey): 'ascending' | 'descending' | 'none' {
    const s = this.sort();
    return s.key !== key ? 'none' : s.dir === 'asc' ? 'ascending' : 'descending';
  }

  changePageSize(size: number): void {
    this.pageSize.set(size);
    this.pageNo.set(1);
  }

  openAward(a: DonorAward): void {
    this.show({ recipientId: a.recipientId, name: a.name, award: a });
  }

  openRecipient(recipientId: number, name: string): void {
    this.show({ recipientId, name, award: null });
  }

  private show(value: { recipientId: number; name: string; award: DonorAward | null }): void {
    if (!this.open()) this.lastFocus = document.activeElement as HTMLElement | null;
    this.fullText.set(false);
    this.open.set(value);
    this.lockScroll(true);
  }

  @HostListener('document:keydown.escape')
  close(): void {
    if (!this.open()) return;
    this.open.set(null);
    this.lockScroll(false);
    this.lastFocus?.focus();
  }

  private lockScroll(on: boolean): void {
    if (typeof document !== 'undefined') document.body.style.overflow = on ? 'hidden' : '';
  }
}
