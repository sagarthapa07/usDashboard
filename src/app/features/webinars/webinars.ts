import { Component, ElementRef, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router } from '@angular/router';
import {
  Subject,
  Subscription,
  catchError,
  debounceTime,
  distinctUntilChanged,
  forkJoin,
  of,
} from 'rxjs';

import {
  LatestWebinarsResponse,
  WebinarApiItem,
  WebinarCard,
  WebinarCategory,
  WebinarSortKey,
  WebinarStatus,
  WebinarStatusFilter,
} from '../../../datatype';
import {
  WEBINAR_CATEGORIES,
  WEBINAR_DEFAULT_PAGE_SIZE,
  WEBINAR_FEATURED_COUNT,
  WEBINAR_FIRST_PAGE_GRID,
  WEBINAR_PAGE_TEXT,
  WEBINAR_ROUTE_DETAIL,
  WEBINAR_SORT_OPTIONS,
  WEBINAR_STATUS_OPTIONS,
} from '../../core/mock-data';
import { Api } from '../../core/api';
import { Pagination } from '../../shared/pagination/pagination';

@Component({
  selector: 'app-webinars',
  imports: [NgTemplateOutlet, Pagination],
  templateUrl: './webinars.html',
  styleUrl: './webinars.scss',
})
export class Webinars implements OnInit, OnDestroy {
  constructor(
    private api: Api,
    private router: Router,
    private host: ElementRef<HTMLElement>,
  ) {
    // Search: user ruk jaye (400ms) tab hi API chalegi
    this.searchSub = this.search$
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => {
        this.page.set(1);
        this.load();
      });
  }

  // Text / config (mock-data.ts se)
  readonly pillLabel = 'Webinar';
  readonly text = WEBINAR_PAGE_TEXT;
  readonly statusOptions = WEBINAR_STATUS_OPTIONS;
  // API me length nahi aati, isliye "Shortest first" hata diya
  readonly sortOptions = WEBINAR_SORT_OPTIONS.filter((o) => o.key !== 'shortest');
  readonly errorText = 'Webinars load nahi ho paye.';
  readonly retryText = 'Retry';

  // Page 1 (bina search) pe baaki pages se kitne item zyada hote hain (3 + 6 - 8 = 1)
  private readonly FIRST_EXTRA =
    WEBINAR_FEATURED_COUNT + WEBINAR_FIRST_PAGE_GRID - WEBINAR_DEFAULT_PAGE_SIZE;

  // Colour themes (category colours ko hi rotate karte hain)
  private readonly themes: WebinarCategory[] = WEBINAR_CATEGORIES.filter(
    (c) => c.key !== 'all',
  ) as WebinarCategory[];

  // Page ki state
  readonly items = signal<WebinarCard[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly query = signal('');
  readonly activeQuery = signal(''); // jis search text ka result abhi dikh raha hai
  readonly page = signal(1);
  readonly pageSize = signal(WEBINAR_DEFAULT_PAGE_SIZE);
  readonly total = signal(0);
  readonly statusFilter = signal<WebinarStatusFilter>('all');
  readonly sort = signal<WebinarSortKey>('newest');

  // Image toot jaye to gradient + icon dikhao
  readonly brokenImgs = signal<string[]>([]);

  // "Aaj" ek baar page khulte hi tay ho jaata hai
  private readonly todayTs = new Date().setHours(0, 0, 0, 0);

  private search$ = new Subject<string>();
  private searchSub: Subscription;
  private loadSub?: Subscription;

  readonly totalCount = computed(() => this.total());

  // <app-pagination> ko total (page 1 pe 1 item extra hai, isliye total me se kam)
  readonly pagerTotal = computed(() =>
    this.activeQuery() ? this.total() : Math.max(0, this.total() - this.FIRST_EXTRA),
  );

  // Status toggle + sort (sirf abhi load hue page ke items par)
  readonly visible = computed(() => {
    const status = this.statusFilter();
    const list = this.items().filter((w) => status === 'all' || w.status === status);
    return [...list].sort((a, b) => {
      switch (this.sort()) {
        case 'oldest':
          return a.postedTs - b.postedTs;
        case 'az':
          return a.title.localeCompare(b.title);
        default:
          return b.postedTs - a.postedTs;
      }
    });
  });

  // Featured block sirf pehle page par, bina search / filter / sort ke
  readonly hasFeatured = computed(
    () =>
      this.page() === 1 &&
      !this.activeQuery() &&
      this.statusFilter() === 'all' &&
      this.sort() === 'newest' &&
      this.visible().length > WEBINAR_FEATURED_COUNT,
  );
  readonly featured = computed(() =>
    this.hasFeatured() ? this.visible().slice(0, WEBINAR_FEATURED_COUNT) : [],
  );
  readonly rest = computed(() =>
    this.hasFeatured() ? this.visible().slice(WEBINAR_FEATURED_COUNT) : this.visible(),
  );
  readonly showFeatured = computed(() => this.featured().length > 0);
  readonly noResults = computed(() => this.visible().length === 0);
  readonly shownCount = computed(() => this.visible().length);

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.loadSub?.unsubscribe();
    this.searchSub.unsubscribe();
  }

  /* ---------- API ---------- */
  load(): void {
    this.loadSub?.unsubscribe(); // purani request cancel
    this.loading.set(true);
    this.error.set(false);

    const q = this.query().trim();
    const size = this.pageSize();
    const p = this.page();

    // Is page ko list me kahan se (start) kitne (len) chahiye
    const firstLen = size + this.FIRST_EXTRA;
    let start: number;
    let len: number;
    if (q) {
      start = (p - 1) * size;
      len = size;
    } else if (p === 1) {
      start = 0;
      len = firstLen;
    } else {
      start = firstLen + (p - 2) * size;
      len = size;
    }

    // API page-number based hai. Jitne API pages is range ko cover karte hain wo mango.
    const firstApiPage = Math.floor(start / size) + 1;
    const lastApiPage = Math.floor((start + len - 1) / size) + 1;
    const apiPages: number[] = [];
    for (let i = firstApiPage; i <= lastApiPage; i++) apiPages.push(i);

    const calls = apiPages.map((idx) =>
      this.api
        .getWebinarArticles({
          ...this.baseInfo(),
          pageIndex: idx,
          pageSize: size,
          searchText: q,
        })
        .pipe(catchError(() => of(null as LatestWebinarsResponse | null))),
    );

    this.loadSub = forkJoin(calls).subscribe((results) => {
      const first = results[0];
      if (!first || first.status !== 1) {
        this.fail();
        return;
      }

      const all: WebinarApiItem[] = results.flatMap((r) =>
        r && r.status === 1 ? (r.articles ?? []) : [],
      );
      const offset = start - (firstApiPage - 1) * size;
      const slice = all.slice(offset, offset + len);

      const pageCount = Math.max(1, first.pageCount ?? 1);

      // Total ka andaza: last API page mil gaya to exact, warna pageCount x size
      let lastOk = 0;
      results.forEach((r, i) => {
        if (r && r.status === 1) lastOk = i;
      });
      const lastRes = results[lastOk];
      const lastIdx = firstApiPage + lastOk;
      const total =
        lastIdx >= pageCount
          ? (pageCount - 1) * size + (lastRes?.articles?.length ?? 0)
          : pageCount * size;

      this.items.set(slice.map((a) => this.toCard(a)));
      this.total.set(total);
      this.activeQuery.set(q);
      this.loading.set(false);
    });
  }

  private fail(): void {
    this.items.set([]);
    this.total.set(0);
    this.error.set(true);
    this.loading.set(false);
  }

  // Har request ka common data
  // TODO: memberId login wali cookie se lagana, userIp bhi
  private baseInfo() {
    return {
      userIp: '115.247.76.82',
      memberId: this.memberId(),
      platform: 'NEW',
      viewType: 'LOCAL',
    };
  }

  // TODO: cookie se decrypt karke return karna
  private memberId(): string {
    return 'q4kvSpcHhvH7Ldy5EfUsZA||';
  }

  /* ---------- mapping ---------- */
  private toCard(a: WebinarApiItem): WebinarCard {
    const h = this.hash(a.url);
    const ts = new Date(a.posted).getTime();
    const postedTs = Number.isNaN(ts) ? 0 : ts;
    return {
      id: a.url,
      slug: a.url.split('/').filter(Boolean).pop() ?? a.url,
      url: a.url,
      title: this.cleanTitle(a.title),
      summary: (a.intro ?? '').trim(),
      coverImg: a.image,
      posted: a.posted,
      postedTs,
      status: this.statusFor(postedTs),
      variant: h % 3,
      theme: this.themes[h % this.themes.length] ?? this.themes[0],
    };
  }

  // API ka posted date future me ho to Upcoming, warna Recorded
  // (API me alag se webinar ka date / status nahi aata, isliye yahin badalna)
  private statusFor(ts: number): WebinarStatus {
    return ts > this.todayTs ? 'upcoming' : 'recorded';
  }

  // 'Webinar on "Title"' => 'Title'
  private cleanTitle(raw: string): string {
    const t = (raw ?? '').trim();
    const m = t.match(/^webinar\s+on(?:\s+topic)?\s*:?\s*["“](.+?)["”]\s*$/i);
    return (m ? m[1] : t).trim();
  }

  private hash(s: string): number {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  /* ---------- helpers (template me use hote hain) ---------- */
  isBroken(id: string): boolean {
    return this.brokenImgs().includes(id);
  }

  onImgError(id: string): void {
    this.brokenImgs.update((l) => (l.includes(id) ? l : [...l, id]));
  }

  badgeOf(w: WebinarCard): string {
    return w.status === 'upcoming' ? this.text.upcomingBadge : this.text.recordedBadge;
  }

  // Card ka colour theme (CSS variables)
  vars(c: WebinarCategory): Record<string, string> {
    return { '--c': c.color, '--t': c.tint, '--g1': c.from, '--g2': c.to };
  }

  /* ---------- filter actions ---------- */
  onSearch(value: string): void {
    this.query.set(value); // input me turant dikhe
    this.search$.next(value.trim()); // API debounce ke baad
  }

  setStatus(key: WebinarStatusFilter): void {
    this.statusFilter.set(key);
  }

  onSort(value: string): void {
    this.sort.set(value as WebinarSortKey);
  }

  // shared <app-pagination> se aate hain
  goTo(p: number): void {
    this.page.set(p);
    this.load();
    this.host.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  onPageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
    this.load();
  }

  /* ---------- actions ---------- */
  open(w: WebinarCard): void {
    this.router.navigate([WEBINAR_ROUTE_DETAIL, w.slug]);
  }
}